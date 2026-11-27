import { describe, expect, it } from 'vitest';
import { DEMO_REQUESTS, emptyRequest, makeRequest, requestErrors, transitionRequest, approveRequestReview } from '@/data/contracts';
const form = () => ({ ...emptyRequest(), title: 'Warehouse subscription', purpose: 'Replace warehouse software', costCenter: 'CC-4100', value: '1500000', data: true });
describe('Request demo workflow', () => {
  it('adds submitted requests as New with pending reviews', () => {
    const r = makeRequest(form(), 'R-310');
    expect(r.status).toBe('New');
    expect(r.reviews.some(s => s.role === 'Finance' && s.status === 'pending')).toBe(true);
    expect(requestErrors(r)).toEqual([]);
  });
  it('cannot draft until every routed intake review is approved', () => {
    let r = { ...makeRequest(form(), 'R-310'), owner: 'L. Coelho' };
    expect(transitionRequest(r, 'author')).toBe(r);
    r = transitionRequest(transitionRequest(r, 'triage'), 'review');
    r = approveRequestReview(r, 'Legal');
    expect(r.status).toBe('In review');
    for (const review of r.reviews) r = approveRequestReview(r, review.role);
    expect(r.status).toBe('Approved');
    expect(transitionRequest(r, 'author').status).toBe('In authoring');
  });
  it('requires assignment before intake review', () => {
    const r = transitionRequest(makeRequest(form(), 'R-310'), 'triage');
    expect(transitionRequest(r, 'review')).toBe(r);
  });
  it('requires clarification and rejection reasons', () => {
    const r = transitionRequest(makeRequest(form(), 'R-310'), 'triage');
    expect(transitionRequest(r, 'clarify')).toBe(r);
    const clarified = transitionRequest(r, 'clarify', 'Confirm scope');
    expect(clarified.status).toBe('Needs information');
    expect(transitionRequest(clarified, 'resubmit')).toBe(clarified);
    expect(transitionRequest(clarified, 'resubmit', 'Scope confirmed').status).toBe('Triage');
    expect(transitionRequest(r, 'reject')).toBe(r);
    expect(transitionRequest(r, 'reject', 'Duplicate request').status).toBe('Rejected');
  });
  it('normalizes NDA and DPA to zero value', () => {
    expect(makeRequest({ ...form(), type: 'NDA' }, 'R-310').value).toBe('0');
    expect(makeRequest({ ...form(), type: 'DPA' }, 'R-311').value).toBe('0');
  });
  it('requires a valid parent agreement for SOW and renewals', () => {
    expect(requestErrors({ ...form(), type: 'SOW' })).toContain('Select an active agreement for this supplier; SOW and DPA require a parent MSA.');
    expect(requestErrors({ ...form(), kind: 'Renewal' })).toContain('Select an active agreement for this supplier; SOW and DPA require a parent MSA.');
  });
  it('seeds valid intake fields for each sample request', () => {
    for (const r of DEMO_REQUESTS) expect(requestErrors(r), r.id).toEqual([]);
  });
});