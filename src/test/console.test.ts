import { describe, it, expect } from 'vitest';
import { consoleReport, DEMO_REQUESTS, DEMO_APPROVAL_RECORDS, DEMO_SIGNATURE_PACKETS, DEMO_NEGOTIATIONS, DEMO_OBLIGATIONS, DEMO_RENEWALS, MATERIAL_PRICES, emptyIntelligenceFilter, updateIntelligenceAction, submitObligationEvidence, reviewObligationEvidence } from '@/data/contracts';
const input={requests:DEMO_REQUESTS, drafts:[],approvals:DEMO_APPROVAL_RECORDS,signaturePackets:DEMO_SIGNATURE_PACKETS,negotiations:DEMO_NEGOTIATIONS,repositoryRecords:[],obligations:DEMO_OBLIGATIONS,renewals:DEMO_RENEWALS,prices:MATERIAL_PRICES,intelligenceActions:[]};
describe('Console live portfolio',()=>{
  it('excludes expired and non-commercial contracts from active commitments',()=>{
    const report=consoleReport(input);
    expect(report.activeValue).toBe(report.portfolio.rows.filter(r=>['Active','Renewal'].includes(r.stage)&&!['NDA','DPA'].includes(r.type)).reduce((s,r)=>s+r.value,0));
    expect(report.activeValue).toBeGreaterThan(0);
  });
  it('shares triage decisions without clearing source exceptions',()=>{
    const before=consoleReport(input);const alert=before.alerts.find(a=>a.kind==='Obligation');if(!alert)throw new Error('Missing alert');
    const action=updateIntelligenceAction(alert.id,'Dismissed','Buyer','Exception accepted');if(!action)throw new Error('Missing decision');
    const after=consoleReport({...input,intelligenceActions:[action]});
    expect(after.actionable.some(a=>a.id===alert.id)).toBe(false);
    expect(after.portfolio.findings.some(a=>a.id===alert.id)).toBe(true);
    expect(after.alerts.find(a=>a.id===alert.id)?.status).toBe('Dismissed');
  });
  it('reads accepted evidence back into alerts and deadlines',()=>{
    const o=DEMO_OBLIGATIONS.find(o=>!o.completed&&o.due<'2026-10-19');if(!o)throw new Error('Missing overdue obligation');
    const accepted=reviewObligationEvidence(submitObligationEvidence(o,{summary:'Delivered',name:'',size:0,dataUrl:''}),'accept','Verified delivery');
    const report=consoleReport({...input,obligations:input.obligations.map(r=>r.id===o.id?accepted:r)});
    expect(report.alerts.some(a=>a.sourceId===o.id)).toBe(false);expect(report.deadlines.some(d=>d.sourceId===o.id)).toBe(false);
  });
  it('includes late intake and removes it after authoring handoff',()=>{
    const seed=DEMO_REQUESTS[0];if(!seed)throw new Error('Missing request');const request={...seed,neededBy:'2026-10-18',status:'New' as const};
    const before=consoleReport({...input,requests:[request]});expect(before.alerts.find(a=>a.sourceId===request.id&&a.kind==='Intake')?.severity).toBe('High');
    const after=consoleReport({...input,requests:[{...request,status:'In authoring'}]});expect(after.alerts.some(a=>a.kind==='Intake')).toBe(false);expect(after.deadlines.some(d=>d.kind==='Request')).toBe(false);
  });
  it('returns empty insights for an unmatched scope',()=>{
    const report=consoleReport(input,{...emptyIntelligenceFilter(),query:'no-such-record'});
    expect([report.activeValue,report.alerts.length,report.deadlines.length,report.pipeline.length]).toEqual([0,0,0,0]);expect(report.supplierConcentration).toEqual([]);
  });
});
