import { describe,it,expect } from 'vitest';
import { CONTRACTS, DEMO_OBLIGATIONS, repositoryRows, newRepositoryState, newRenewal, saveRenewalAssessment, submitRenewal, reviewRenewal, type RenewalRecord } from '@/data/contracts';
import { activateRenewal, renewalTerms, renewalWorkspaceErrors, signRenewal, extendTerm } from '@/lib/renewal-workspace';
import { contractAuditTimeline } from '@/lib/contract-audit';
const seed=CONTRACTS.find(c=>c.stage==='Renewal');if(!seed)throw new Error('Renewal fixture missing');
const c=seed;const row={...c,contract:c,draft:null};const state=newRepositoryState(row);
function proposal(decision='Renew') {let r=newRenewal(c);const terms={...renewalTerms(c,r),end:'2029-12-31',value:1500000,paymentTerms:75};r=saveRenewalAssessment({...r,baseVersion:c.version},{...r.assessment,decision,terms,proposedValue:'1500000',termMonths:String(terms.renewalTermMonths),rationale:'Continuing supply',performance:'Targets achieved',continuity:'Supply secured',lateNoticeException:'Legal to agree notice exception'});return r;}
function approved(r=proposal()){const submitted=submitRenewal(r,c);return submitted.reviews.reduce((a,v)=>reviewRenewal(a,v.role,'approve','Business case approved'),submitted);}
describe('Renewal workspace activation',()=>{
 it('requires every review and current-copy buyer and supplier signatures',()=>{
  expect(activateRenewal(proposal(),row,state,DEMO_OBLIGATIONS)).toBeNull();
  expect(signRenewal(submitRenewal(proposal(),c),c).signature).toBeUndefined();
  expect(activateRenewal(approved(),row,state,DEMO_OBLIGATIONS)).toBeNull();
  expect(activateRenewal(signRenewal(approved(),c),row,state,DEMO_OBLIGATIONS)).not.toBeNull();
 });
 it('applies the renewed end date, payment terms and value and returns lifecycle to Active',()=>{
  const result=activateRenewal(signRenewal(approved(),c),row,state,DEMO_OBLIGATIONS);if(!result)throw new Error('Activation missing');
  const updated=repositoryRows([],[],[],[],[result.state]).find(r=>r.id===c.id);
  expect(updated?.stage).toBe('Active');expect(updated?.end).toBe('2029-12-31');expect(updated?.value).toBe(1500000);expect(updated?.contract?.paymentTerms).toBe(75);expect(updated?.version).toBe(c.version+1);
  expect(result.state.renewalActivations?.[0]?.before.end).toBe(c.end);expect(result.renewal.status).toBe('Closed');expect(c.stage).toBe('Renewal');
  expect(contractAuditTimeline(row,result.state,[],[],[]).some(e=>e.title==='Renewal activated · simulated')).toBe(true);
 });
 it('preserves surviving obligation owners, due dates, evidence and completion',()=>{
  const result=activateRenewal(signRenewal(approved(),c),row,state,DEMO_OBLIGATIONS);if(!result)throw new Error('Activation missing');
  const scoped=DEMO_OBLIGATIONS.filter(o=>o.contract.id===c.id);expect(scoped.length).toBeGreaterThan(0);
  for(const old of scoped){const next=result.obligations.find(o=>o.id===old.id);expect(next?.due).toBe(old.due);expect(next?.owner).toBe(old.owner);expect(next?.completed).toBe(old.completed);expect(next?.revisions).toEqual(old.revisions);expect(next?.contract.end).toBe('2029-12-31');expect(next?.contract.stage).toBe('Active');}
 });
 it('exit never renews or terminates through renewal activation',()=>{
  const r=approved(proposal('Exit'));expect(signRenewal(r,c)).toBe(r);expect(activateRenewal(r,row,state,DEMO_OBLIGATIONS)).toBeNull();
 });
 it('requires an extended valid date and non-negative commercial terms',()=>{
  const r=proposal();const terms=r.assessment.terms;if(!terms)throw new Error('Terms missing');terms.end=c.end;
  expect(renewalWorkspaceErrors(r,c).length).toBeGreaterThan(0);terms.end='2029-02-30';expect(renewalWorkspaceErrors(r,c).length).toBeGreaterThan(0);terms.end='2029-12-31';terms.paymentTerms=-1;expect(renewalWorkspaceErrors(r,c).length).toBeGreaterThan(0);
 });
 it('rejects stale contract versions, edited locked copies and duplicate activation',()=>{
  const signed=signRenewal(approved(),c);expect(activateRenewal(signed,{...row,version:row.version+1},state,DEMO_OBLIGATIONS)).toBeNull();
  const edited={...signed,assessment:{...signed.assessment,rationale:'Unreviewed rationale'}};expect(activateRenewal(edited,row,state,DEMO_OBLIGATIONS)).toBeNull();
  const result=activateRenewal(signed,row,state,DEMO_OBLIGATIONS);if(!result)throw new Error('Activation missing');expect(activateRenewal(result.renewal,row,result.state,result.obligations)).toBeNull();
 });
 it('locks nested term copies and clears signature when revisions are saved',()=>{
  const r=proposal();const submitted=submitRenewal(r,c);const terms=r.assessment.terms;if(!terms)throw new Error('Terms missing');terms.paymentTerms=99;
  expect(submitted.snapshots[0]?.assessment.terms?.paymentTerms).toBe(75);
  const signed=signRenewal(approved(),c);const edited=saveRenewalAssessment({...signed,status:'Changes requested'},signed.assessment);expect(edited.signature).toBeUndefined();
 });
 it('clamps calendar extensions to month ends',()=>{expect(extendTerm('2027-01-31',1)).toBe('2027-02-28');expect(extendTerm('2027-12-31',2)).toBe('2028-02-29');});
 it('rejects renewal periods outside the supported calendar range',()=>{const r=proposal();const terms=r.assessment.terms;if(!terms)throw new Error('Terms missing');terms.renewalTermMonths=1201;r.assessment.termMonths='1201';expect(renewalWorkspaceErrors(r,c).length).toBeGreaterThan(0);expect(extendTerm(c.end,1201)).toBe(c.end);});
});