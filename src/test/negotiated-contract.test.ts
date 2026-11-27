import { describe, expect, it } from 'vitest';
import { newAuthoringDraft, saveDraftVersion, sendDraftToLegal, validateDraftByLegal, sendAuthoringDraft, newNegotiation, handoffNegotiation, newApprovalRecord, approvalDecision, prepareApprovalSignature, newSignaturePacket, sendSignaturePacket, simulateSignatureAction, repositoryRows, signaturePacketText, signatureApprovalValid, type MaterialPrice } from '@/data/contracts';
import { supplierResponse } from '@/lib/negotiation-collaboration';
import { contractRecords } from '@/lib/contract-records';

function flow() {
  const draft = sendAuthoringDraft(validateDraftByLegal(sendDraftToLegal(saveDraftVersion({
    ...newAuthoringDraft('D-FLOW'), title: 'Negotiated packaging agreement', supplier: 'Wayne Packaging', currency: 'EUR',
    scope: 'Supply returnable packaging', clauses: [{id:'OWN',name:'Delivery',text:'Deliver all materials within fourteen days.',position:'Custom',comments:[]}],
  }, 'First copy'))));
  const price:MaterialPrice={id:'P-FLOW',agreementId:draft.id,material:'BOX-01',description:'Returnable box',uom:'EA',priceUnit:1,currency:'USD',revisions:[{price:12.5,effectiveFrom:draft.start,effectiveTo:draft.end,reason:'Negotiated schedule',actor:'Buyer'}],breaks:[{minQty:1000,price:11}]};
  const negotiation=handoffNegotiation(supplierResponse(newNegotiation(draft),{},'Supplier agrees'));
  const review=newApprovalRecord(negotiation,draft,[price]);
  const approved=review.reviewers.reduce((r,actor)=>approvalDecision(r,actor.role,'approve','Reviewed contract and schedule'),review);
  const approval=prepareApprovalSignature(approved,[{side:'Buyer',name:'Buyer signer'},{side:'Supplier',name:'Supplier signer'}]);
  const prepared=newSignaturePacket(approval);if(!prepared)throw new Error('No signature packet');
  const sent=sendSignaturePacket({...prepared,signers:prepared.signers.map(s=>({...s,email:`${s.side}@example.com`}))},approval);
  const packet=sent.signers.reduce((p,s)=>simulateSignatureAction(simulateSignatureAction(p,s.side,'view','',approval),s.side,'sign','',approval),sent);
  return {draft,price,negotiation,review,approval,packet};
}
describe('complete contract from negotiation',()=>{
  it('carries its own clauses, material schedule and both signatures to the repository',()=>{
    const {draft,price,negotiation,approval,packet}=flow();
    expect(packet.status).toBe('Executed');
    expect(packet.document[0]?.text).toBe('Deliver all materials within fourteen days.');
    expect(packet.content?.prices[0]?.revisions[0]?.price).toBe(12.5);
    expect(packet.signers.map(s=>s.status)).toEqual(['Signed','Signed']);
    const model=contractRecords({drafts:[draft],approvals:[approval],signaturePackets:[packet],negotiations:[negotiation],repositoryRecords:[],requests:[],prices:[price]});
    expect(model.contracts.find(c=>c.id===draft.id)?.recordKind).toBe('Contract');
    expect(model.contracts.find(c=>c.id===draft.id)?.stage).toBe('Active');
    expect(model.priceSheets.find(s=>s.contractId===draft.id)?.lines[0]?.material).toBe('BOX-01');
    expect(signaturePacketText(packet,'document')).toContain('12.5 USD');
    expect(signaturePacketText(packet,'document')).toContain('Supply returnable packaging');
  });
  it('locks commercial terms and prices independently of later working edits',()=>{
    const {draft,price,review,approval,packet}=flow();
    const revision=price.revisions[0];if(!revision)throw new Error('Missing price');revision.price=99;
    draft.scope='Changed scope';draft.end='2030-01-01';
    expect(review.content?.prices[0]?.revisions[0]?.price).toBe(12.5);
    expect(packet.content?.prices[0]?.revisions[0]?.price).toBe(12.5);
    expect(packet.content?.scope).toBe('Supply returnable packaging');
    expect(repositoryRows([draft],[approval],[packet]).find(r=>r.id===draft.id)?.end).toBe('2027-11-30');
    expect(signatureApprovalValid({...packet,content:{...packet.content,prices:[]} as NonNullable<typeof packet.content>},approval)).toBe(false);
  });
});