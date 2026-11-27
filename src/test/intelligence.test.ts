import { describe, it, expect } from 'vitest';
import { CONTRACTS, DEMO_APPROVAL_RECORDS, DEMO_SIGNATURE_PACKETS, DEMO_NEGOTIATIONS, DEMO_OBLIGATIONS, DEMO_RENEWALS, MATERIAL_PRICES, intelligenceReport, emptyIntelligenceFilter, updateIntelligenceAction, saveIntelligenceSnapshot, submitObligationEvidence, reviewObligationEvidence, newRepositoryState, type IntelligenceInput } from '@/data/contracts';
const input: IntelligenceInput={drafts:[],approvals:DEMO_APPROVAL_RECORDS,signaturePackets:DEMO_SIGNATURE_PACKETS,negotiations:DEMO_NEGOTIATIONS,repositoryRecords:[],obligations:DEMO_OBLIGATIONS,renewals:DEMO_RENEWALS,prices:MATERIAL_PRICES};
describe('Intelligence derived portfolio',()=>{
  it('uses executed commercial commitments, not non-commercial or pipeline values',()=>{
    const report=intelligenceReport(input);
    expect(report.committed).toBe(report.rows.filter(r=>['Active','Renewal','Expired'].includes(r.stage)&&!['NDA','DPA'].includes(r.type)&&r.value>0).reduce((s,r)=>s+r.value,0));
    expect(report.commercial.some(r=>r.type==='NDA'||r.type==='DPA')).toBe(false);
    expect(report.rows.length).toBe(40);
  });
  it('computes invoice-to-budget variance from approved budget rather than committed value',()=>{
    const seed=CONTRACTS.find(c=>['Active','Renewal'].includes(c.stage)&&c.value>0);
    if(!seed)throw new Error('Missing commercial fixture');
    const original=seed.approvedBudget;
    try{seed.approvedBudget=seed.invoiced-1234;
      const report=intelligenceReport(input,{...emptyIntelligenceFilter(),query:seed.id});
      expect(report.variance).toBe(1234);
      expect(report.findings.find(f=>f.kind==='Budget variance')?.amount).toBe(1234);
    }finally{seed.approvedBudget=original;}
  });
  it('applies portfolio scope to findings and material lines',()=>{
    const seed=CONTRACTS[0];if(!seed)throw new Error('Missing fixture');
    const report=intelligenceReport(input,{...emptyIntelligenceFilter(),query:seed.id});
    expect(report.rows.map(r=>r.id)).toEqual([seed.id]);
    expect(report.findings.every(f=>f.contractId===seed.id)).toBe(true);
    expect(report.prices.every(p=>p.agreementId===seed.id)).toBe(true);
    const empty=intelligenceReport(input,{...emptyIntelligenceFilter(),query:'not-a-real-contract'});
    expect([empty.rows.length,empty.findings.length,empty.committed,empty.variance]).toEqual([0,0,0,0]);
    expect(empty.averagePayment).toBeNull();
  });
  it('reads repository owner changes without changing committed terms',()=>{
    const row=intelligenceReport(input).rows[0];if(!row)throw new Error('Missing row');
    const state={...newRepositoryState(row),owner:'Intelligence owner'};
    const report=intelligenceReport({...input,repositoryRecords:[state]},{...emptyIntelligenceFilter(),owner:'Intelligence owner'});
    expect(report.rows.map(r=>r.id)).toEqual([row.id]);
    expect(report.rows[0]?.value).toBe(row.value);
  });
  it('removes obligation exceptions only after accepted source evidence',()=>{
    const o=DEMO_OBLIGATIONS.find(o=>!o.completed&&o.due<'2026-10-19');
    if(!o)throw new Error('Missing overdue obligation');
    const before=intelligenceReport(input).findings.find(f=>f.sourceId===o.id);expect(before?.kind).toBe('Obligation');
    const submitted=submitObligationEvidence(o,{summary:'Delivered',name:'',size:0,dataUrl:''});
    const accepted=reviewObligationEvidence(submitted,'accept','Evidence verified');
    const after=intelligenceReport({...input,obligations:input.obligations.map(r=>r.id===o.id?accepted:r)});
    expect(after.findings.some(f=>f.sourceId===o.id)).toBe(false);
    expect(o.completed).toBeNull();
  });
  it('requires owner and rationale for assignment and keeps immutable decision history',()=>{
    expect(updateIntelligenceAction('finding','Assigned','','note')).toBeNull();
    expect(updateIntelligenceAction('finding','Dismissed','Owner','')).toBeNull();
    const first=updateIntelligenceAction('finding','Assigned','Buyer','Investigate');if(!first)throw new Error('Missing action');
    const second=updateIntelligenceAction('finding','Dismissed','Buyer','Accepted exception',first);
    expect(second?.history.map(h=>h.status)).toEqual(['Dismissed','Assigned']);
    expect(first.history.length).toBe(1);
    expect(intelligenceReport(input).findings.length).toBeGreaterThan(0);
  });
  it('copies report filters and findings into immutable saved snapshots',()=>{
    const filter=emptyIntelligenceFilter();const report=intelligenceReport(input);
    const snapshot=saveIntelligenceSnapshot(report,filter,'Review','INT-1','brief');if(!snapshot)throw new Error('Missing snapshot');
    const first=report.findings[0];if(!first)throw new Error('Missing finding');const evidence=first.evidence;
    filter.query='Changed';first.evidence='Changed';
    expect(snapshot.filter.query).toBe('');expect(snapshot.findings[0]?.evidence).toBe(evidence);
    expect(saveIntelligenceSnapshot(report,filter,'','INT-2')).toBeNull();
  });
  it('includes awaiting signature source findings using real packet statuses',()=>{
    const packet=input.signaturePackets.find(p=>p.status==='Awaiting signatures');if(!packet)throw new Error('Missing packet');
    const finding=intelligenceReport(input).findings.find(f=>f.kind==='Signature'&&f.contractId===packet.contractId);
    expect(finding?.destination).toBe('execution');
  });
});
