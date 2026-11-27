import { describe,it,expect } from 'vitest';
import { CONTRACTS, DEMO_AS_OF, newRenewal, saveRenewalAssessment, submitRenewal, reviewRenewal, renewalRequest, handoffRenewal, recordRenewalNotice, renewalFollowup, toggleRenewalExitTask, renewalAssessmentErrors, type RenewalRecord } from '../data/contracts';
const seed=CONTRACTS.find(c=>c.stage==='Active'&&c.type!=='SOW'&&c.type!=='DPA');
if(!seed)throw new Error('Missing active agreement');
const c={...seed,end:'2027-10-19',autoRenew:true,noticeDays:90};
function assessment(decision='Renew') {return saveRenewalAssessment(newRenewal(c),{...newRenewal(c).assessment,decision,rationale:'Continuing operating requirement',performance:'All SLA targets met',continuity:'Secure ongoing supply via Sourcing Plan',proposedValue:'1500000',termMonths:'12'});}
function approve(r:RenewalRecord) {return r.reviews.reduce((a,v)=>reviewRenewal(a,v.role,'approve','Reviewed business case'),r);}
describe('renewals demo',()=>{
  it('requires performance, continuity, ownership and valid commercial terms',()=>{
    expect(renewalAssessmentErrors(c,assessment().assessment)).toEqual([]);
    expect(submitRenewal({...assessment(),assessment:{...assessment().assessment,continuity:''}},c).status).toBe('Assessment');
    expect(renewalAssessmentErrors(c,{...assessment().assessment,termMonths:'0'}).length).toBeGreaterThan(0);
    expect(renewalAssessmentErrors(c,{...assessment().assessment,proposedValue:'-1'}).length).toBeGreaterThan(0);
  });
  it('locks submitted copies and resets all review decisions on resubmission',()=>{
    const submitted=submitRenewal(assessment(),c);
    expect(submitted.reviews.some(v=>v.role==='Finance')).toBe(true);
    const partial=reviewRenewal(submitted,'Procurement','approve','OK');
    const changes=reviewRenewal(partial,'Business','changes','Improve continuity');
    const edited=saveRenewalAssessment(changes,{...changes.assessment,rationale:'Updated business case'});
    const resubmitted=submitRenewal(edited,c);
    expect(resubmitted.version).toBe(2);
    expect(resubmitted.reviews.every(v=>v.status==='Pending')).toBe(true);
    expect(resubmitted.snapshots[0]?.assessment.rationale).toBe('Continuing operating requirement');
    expect(saveRenewalAssessment(submitted,edited.assessment)).toBe(submitted);
  });
  it('creates recurring buyer intake only after every review and prevents duplicate handoff',()=>{
    const submitted=submitRenewal(assessment(),c);expect(renewalRequest(submitted,c,'R-900')).toBeNull();
    const approved=approve(submitted);const request=renewalRequest(approved,c,'R-900');
    expect(request?.kind).toBe('Renewal');expect(request?.parentId).toBe(c.id);expect(request?.sourcingEvent).toBe(approved.assessment.sourcingPlan);expect(request?.value).toBe('1500000');expect(request?.status).toBe('New');
    if(!request)throw new Error('No handoff request');
    const next=handoffRenewal(approved,request);expect(next.status).toBe('Renewal initiated');expect(renewalRequest(next,c,'R-901')).toBeNull();expect(c.end).toBe('2027-10-19');
  });
  it('requires a Legal exception when automatic non-renewal notice is late',()=>{
    const late={...c,end:'2026-11-01'};const r=assessment('Exit');expect(submitRenewal(r,late).status).toBe('Assessment');
    const withException={...r,assessment:{...r.assessment,lateNoticeException:'Legal to obtain supplier waiver'}};const submitted=submitRenewal(withException,late);expect(submitted.reviews.some(v=>v.role==='Legal')).toBe(true);expect(submitted.status).toBe('In review');
  });
  it('gates exit on approval, immutable notice, acknowledgement and every exit task',()=>{
    const approved=approve(submitRenewal(assessment('Exit'),c));
    expect(recordRenewalNotice(assessment('Exit'),c,'Supplier','REF')).toEqual(assessment('Exit'));
    let exit=recordRenewalNotice(approved,c,'Supplier legal','NOTICE-01');expect(exit.notice?.sentOn).toBe(DEMO_AS_OF);expect(exit.status).toBe('Exit in progress');
    expect(renewalFollowup(exit,'close','Done',c)).toBe(exit);
    expect(recordRenewalNotice(exit,c,'Other','REPLACE')).toBe(exit);
    exit=exit.exitTasks.reduce((r,t)=>toggleRenewalExitTask(r,t.id),exit);expect(renewalFollowup(exit,'close','Done',c)).toBe(exit);
    exit=renewalFollowup(exit,'acknowledge','Received',c);const closed=renewalFollowup(exit,'close','All transitions verified',c);expect(closed.status).toBe('Closed');expect(c.stage).toBe(seed.stage);expect(c.end).toBe('2027-10-19');
  });
  it('allows reviewed manual expiry tracking without an automatic-renewal notice',()=>{
    const manual={...c,autoRenew:false};const approved=approve(submitRenewal(assessment('Exit'),manual));let exit=renewalFollowup(approved,'start-exit','Expiry transition',manual);
    exit=exit.exitTasks.reduce((r,t)=>toggleRenewalExitTask(r,t.id),exit);expect(renewalFollowup(exit,'close','Complete',manual).status).toBe('Closed');expect(exit.notice).toBeNull();
  });
});