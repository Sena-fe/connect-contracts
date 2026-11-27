import { describe, expect, it } from 'vitest';
import { newAuthoringDraft, newNegotiation, saveDraftVersion, sendDraftToLegal, validateDraftByLegal, sendAuthoringDraft, decideNegotiation, sendNegotiation } from '@/data/contracts';
import { supplierResponse, sendRoundToLegal, returnRoundToBuyer, legalCleared, reviewTurn } from '@/lib/negotiation-collaboration';

const baseline = () => newNegotiation(sendAuthoringDraft(validateDraftByLegal(sendDraftToLegal(saveDraftVersion(newAuthoringDraft('D-LOOP'), 'Buyer copy')))));
describe('interactive contract handoffs', () => {
  it('supplier changes return to Buyer and Legal without replacing the shared version', () => {
    const shared = baseline(); const clause = shared.clauses[0]; if (!clause) throw Error('Missing clause');
    const response = supplierResponse(shared, { [clause.id]: 'Supplier proposed liability limit' }, 'Please review liability');
    expect(response.status).toBe('Buyer review'); expect(response.collaboration?.state).toBe('With Legal');
    expect(response.clauses[0]?.proposed).toBe('Supplier proposed liability limit');
    expect(shared.snapshots[0]?.clauses[0]?.resolved).toBe(clause.resolved);
  });
  it('Buyer sends to Legal, Legal proposes changes and returns to Buyer', () => {
    const received = supplierResponse(baseline(), {}, 'Accepted');
    const review = sendRoundToLegal({ ...received, status: 'Buyer review' }, 'Check the proposal');
    expect(reviewTurn(review, 'Buyer')).toBe(false); expect(reviewTurn(review, 'Legal')).toBe(true);
    const c = review.clauses[0]; if (!c) throw Error('Missing clause');
    const changed = decideNegotiation(review, c.id, 'Countered', 'Legal proposed protections');
    const returned = returnRoundToBuyer(changed, 'Use these protections', false);
    expect(returned.collaboration?.state).toBe('Returned to Buyer'); expect(returned.clauses[0]?.resolved).toBe('Legal proposed protections');
    expect(reviewTurn(returned, 'Buyer')).toBe(true); expect(reviewTurn(returned, 'Legal')).toBe(false);
  });
  it('repeat rounds need Legal clearance before Buyer can send again', () => {
    let s = baseline(); const id = s.clauses[0]?.id; if (!id) throw Error('Missing clause');
    for (let round = 1; round <= 2; round++) {
      s = supplierResponse(s, { [id]: `Supplier change ${round}` }, `Supplier round ${round}`);
      expect(sendNegotiation(s, 'Send without Legal')).toBe(s);
      s = sendRoundToLegal(s, 'Review response'); s = decideNegotiation(s, id, 'Rejected');
      s = returnRoundToBuyer(s, 'Baseline protections validated', true);
      expect(legalCleared(s)).toBe(true); s = sendNegotiation(s, 'Please accept our protections');
      expect(s.status).toBe('Awaiting supplier');
    }
    expect(supplierResponse(s, {}, 'Agreed').status).toBe('Agreed');
  });
  it('editing a cleared round invalidates Legal clearance', () => {
    const seed = { ...baseline(), status: 'Buyer review' as const }; const id = seed.clauses[0]?.id; if (!id) throw Error('Missing clause');
    const changed = decideNegotiation(seed, id, 'Countered', 'New wording');
    expect(legalCleared(changed)).toBe(false); expect(sendNegotiation(changed, 'Bypass')).toBe(changed);
  });
});
import { turnOwner } from '@/lib/negotiation-collaboration';
import { waitingOn } from '@/lib/waiting-on';
describe('negotiate polish', () => {
  const shared = () => newNegotiation(sendAuthoringDraft(validateDraftByLegal(sendDraftToLegal(saveDraftVersion(newAuthoringDraft('D-POL'), 'Buyer copy')))));
  it('supplier wording changes go straight to Legal', () => {
    const s = shared(); const c = s.clauses[0]!;
    const r = supplierResponse(s, { [c.id]: 'New wording' }, 'see clause');
    expect(turnOwner(r)).toBe('Legal'); expect(reviewTurn(r, 'Legal')).toBe(true); expect(reviewTurn(r, 'Buyer')).toBe(false);
  });
  it('refuses an empty supplier response', () => {
    const s = shared(); expect(supplierResponse(s, {}, '  ')).toBe(s);
  });
  it('shows the real turn owner at each stage', () => {
    const s = shared();
    expect(turnOwner(s)).toBe('Supplier');
    expect(turnOwner({ status: 'Buyer review' })).toBe('Buyer');
    expect(turnOwner({ ...s, status: 'In approval' })).toBe('Approvers');
  });
  it('waits on Approvers after submission', () => {
    expect(waitingOn({ stage: 'Negotiation', negotiation: { ...shared(), status: 'In approval' } }).party).toBe('Approvers');
  });
});
