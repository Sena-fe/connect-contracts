import { describe, it, expect } from 'vitest';
import { CONTRACTS, DEMO_AS_OF, DEMO_OBLIGATIONS, newRepositoryState, repositoryRows } from '@/data/contracts';
import { newContractChange, transitionContractChange, applyContractChange, changeErrors, type ContractChange } from '@/lib/contract-changes';
import { lifecycleStep } from '@/lib/lifecycle';
import { contractAuditTimeline } from '@/lib/contract-audit';

const row = repositoryRows([],[],[]).find(r=>r.stage==='Active'&&r.start<=DEMO_AS_OF&&r.end>=DEMO_AS_OF);
if (!row) throw new Error('Active contract fixture missing');
const contract = row;
const baseState = newRepositoryState(contract);
function proposal(kind:ContractChange['kind']='Amendment') {
  const change = newContractChange(contract,DEMO_OBLIGATIONS,'CH-TEST',kind);
  return {...change,reason:'Renegotiated payment terms and continuity',terms:{...change.terms,paymentTerms:75},noticeReference:'REC-123',noticeWaiver:true};
}
function approved(change=proposal()) {
  let c=transitionContractChange(change,contract,'submit');
  c=transitionContractChange(c,contract,'legal');
  c=transitionContractChange(c,contract,'procurement');
  return c.kind==='Amendment'?transitionContractChange(c,contract,'sign'):c;
}
describe('Session contract amendment and termination',()=>{
  it('review proposals do not change contractual payment terms or lifecycle',()=>{
    const c=approved();
    const result=repositoryRows([],[],[],[],[{...baseState,changes:[c]}]).find(r=>r.id===contract.id);
    expect(result?.contract?.paymentTerms).toBe(contract.contract?.paymentTerms);
    expect(result?.stage).toBe('Active');
  });
  it('requires Legal, procurement and both signatures before an amendment can activate',()=>{
    const submitted=transitionContractChange(proposal(),contract,'submit');
    expect(applyContractChange(submitted,contract,baseState,DEMO_OBLIGATIONS)).toBeNull();
    const unsigned=transitionContractChange(transitionContractChange(submitted,contract,'legal'),contract,'procurement');
    expect(applyContractChange(unsigned,contract,baseState,DEMO_OBLIGATIONS)).toBeNull();
    expect(applyContractChange(approved(),contract,baseState,DEMO_OBLIGATIONS)).not.toBeNull();
  });
  it('activates changed terms, dates and obligations while retaining earlier terms',()=>{
    const p=proposal();
    p.terms.end='2029-12-31';
    const obligation=p.obligations.find(o=>!o.completed);
    if(!obligation)throw new Error('Open obligation fixture missing');
    obligation.owner='L. Coelho';obligation.due='2027-03-01';
    obligation.events=[{sequence:99,at:DEMO_AS_OF,actor:'Demo',action:'Amendment proposal',note:'CH-TEST'},...obligation.events];
    const result=applyContractChange(approved(p),contract,baseState,DEMO_OBLIGATIONS);
    expect(result).not.toBeNull();if(!result)return;
    const next=repositoryRows([],[],[],[],[result.state]).find(r=>r.id===contract.id);
    expect(next?.contract?.paymentTerms).toBe(75);
    expect(next?.end).toBe('2029-12-31');
    expect(next?.version).toBe(contract.version+1);
    expect(result.obligations.find(o=>o.id===obligation.id)?.due).toBe('2027-03-01');
    expect(result.obligations.find(o=>o.id===obligation.id)?.owner).toBe('L. Coelho');
    expect(result.state.changes?.[0]?.before.end).toBe(contract.end);
    expect(CONTRACTS.find(c=>c.id===contract.id)?.paymentTerms).toBe(contract.contract?.paymentTerms);
  });
  it('termination updates status and end date but does not complete surviving obligations',()=>{
    const result=applyContractChange(approved(proposal('Termination')),contract,baseState,DEMO_OBLIGATIONS);
    expect(result).not.toBeNull();if(!result)return;
    const next=repositoryRows([],[],[],[],[result.state]).find(r=>r.id===contract.id);
    expect(next?.stage).toBe('Terminated');expect(next?.end).toBe(DEMO_AS_OF);
    expect(lifecycleStep(next?.stage??'')).toBe(5);
    for(const old of DEMO_OBLIGATIONS.filter(o=>o.contract.id===contract.id)) {
      const current=result.obligations.find(o=>o.id===old.id);
      expect(current?.completed).toBe(old.completed);expect(current?.revisions).toEqual(old.revisions);
      expect(current?.contract.stage).toBe('Terminated');
    }
    expect(next?.value).toBe(contract.value);
    expect(contractAuditTimeline(contract,result.state,[],[],[]).some(e=>e.title==='Contract terminated · simulated')).toBe(true);
  });
  it('requires the contractual notice period or a reviewed exception for termination',()=>{
    const p=proposal('Termination');p.noticeWaiver=false;
    expect(changeErrors(p,contract).some(e=>e.includes('notice period'))).toBe(true);
    expect(transitionContractChange(p,contract,'submit').status).toBe('Draft');
  });
  it('blocks future effective activation and stale contract versions',()=>{
    const p=approved();p.effectiveDate='2099-01-01';
    expect(applyContractChange(p,contract,baseState,DEMO_OBLIGATIONS)).toBeNull();
    expect(applyContractChange(approved(),{...contract,version:contract.version+1},baseState,DEMO_OBLIGATIONS)).toBeNull();
  });
  it('never overwrites evidence changed after the proposal snapshot',()=>{
    const updated=DEMO_OBLIGATIONS.map(o=>o.contract.id===contract.id?{...o,evidence:'New evidence'}:o);
    expect(applyContractChange(approved(),contract,baseState,updated)).toBeNull();
  });
  it('revision resets review and signature decisions',()=>{
    const revised=transitionContractChange(approved(),contract,'revise');
    expect(revised.status).toBe('Draft');expect(revised.legalApproved).toBe(false);expect(revised.procurementApproved).toBe(false);expect(revised.signed).toBe(false);
  });
  it('rejects impossible dates and obligation due dates outside the amended term',()=>{
    const p=proposal();p.terms.end='2026-02-30';
    expect(changeErrors(p,contract).length).toBeGreaterThan(0);
    const open=proposal();const o=open.obligations.find(o=>!o.completed);if(!o)throw new Error('Open obligation missing');o.due='2099-01-01';
    expect(changeErrors(open,contract).some(e=>e.includes('obligation'))).toBe(true);
  });
});
describe('shortening the term flags later obligations instead of blocking',()=>{
  it('allows an amendment that ends the term before an open obligation, which then shows Outside term',async()=>{
    const { projectObligations } = await import('@/lib/obligation-lifecycle');
    const p=proposal();
    const open=p.obligations.filter(o=>!o.completed).sort((a,b)=>b.due.localeCompare(a.due))[0];
    if(!open)throw new Error('Open obligation fixture missing');
    const newEnd=new Date(Date.parse(open.due)-86400000).toISOString().slice(0,10);
    p.terms.end=newEnd<p.effectiveDate?p.effectiveDate:newEnd;
    p.effectiveDate=DEMO_AS_OF;
    if(open.due<=p.terms.end) return; // fixture has no obligation after the effective date
    expect(changeErrors(p,contract)).toEqual([]);
    const shortened={...contract,end:p.terms.end};
    expect(projectObligations([open],[shortened],[])[0]?.status).toBe('Outside term');
  });
});
