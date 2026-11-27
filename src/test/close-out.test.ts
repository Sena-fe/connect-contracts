import { describe, it, expect } from 'vitest';
import { repositoryRows, newRepositoryState, consoleReport, DEMO_OBLIGATIONS, DEMO_RENEWALS, MATERIAL_PRICES, type IntelligenceInput } from '@/data/contracts';
import { newCloseOut, recordCloseOutPayment, settlementBalance, closeContractRecord, closureErrors, isClosedContract } from '@/lib/close-out';
import { waitingOn } from '@/lib/waiting-on';
import { contractJourney, journeyProgress } from '@/lib/contract-journey';

const seed = repositoryRows([], [], [])[0];
if (!seed) throw new Error('Missing fixture');
const row = { ...seed, stage: 'Expired' as const, end: '2026-01-01' };
const settled = { ...newCloseOut(row), finalInvoice: 1000, previouslyPaid: 600, credits: 100, reconciled: true, reference: 'FINAL-001', deliveryConfirmed: true, invoicingConfirmed: true };
describe('contract close-out', () => {
  it('requires delivery acceptance before closure even with a zero balance', () => {
    const record = { ...settled, previouslyPaid: 900, deliveryConfirmed: false };
    expect(closureErrors(row, [], record)).toContain('Confirm all goods and services have been delivered and accepted.');
    expect(closeContractRecord(row, { ...newRepositoryState(row), closeOut: record }, [], 'Buyer')).toBeNull();
  });
  it('requires final invoicing confirmation before closure even with a zero balance', () => {
    const record = { ...settled, previouslyPaid: 900, invoicingConfirmed: false };
    expect(closureErrors(row, [], record)).toContain('Confirm all final invoices and credit notes have been received.');
    expect(closeContractRecord(row, { ...newRepositoryState(row), closeOut: record }, [], 'Buyer')).toBeNull();
  });
  it('records partial settlements and reaches a zero balance without sending money', () => {
    expect(settlementBalance(settled)).toBe(300);
    const partial = recordCloseOutPayment(settled, 100, 'PAY-001', 'Ops');
    expect(partial && settlementBalance(partial)).toBe(200);
    const paid = partial && recordCloseOutPayment(partial, 200, 'PAY-002', 'Buyer');
    expect(paid && settlementBalance(paid)).toBe(0);
    expect(paid?.payments.map(p => p.reference)).toEqual(['PAY-001', 'PAY-002']);
    expect(paid?.reconciled).toBe(false);
  });
  it('blocks closing until payments are settled', () => {
    expect(closeContractRecord(row, { ...newRepositoryState(row), closeOut: settled }, [], 'Buyer')).toBeNull();
    expect(closureErrors(row, [], settled)).toContain('Settle the outstanding payment balance before closing.');
  });
  it('marks the contract Closed and retains documents and settlement history', () => {
    const payment = recordCloseOutPayment(settled, 300, 'BANK-001', 'Buyer');
    if (!payment) throw new Error('Settlement failed');
    const state = { ...newRepositoryState(row), closeOut: { ...payment, reconciled: true } };
    const closed = closeContractRecord(row, state, [], 'Buyer');
    expect(closed?.closeOut?.status).toBe('Closed');
    expect(closed?.closeOut?.deliveryConfirmed).toBe(true);
    expect(closed?.closeOut?.invoicingConfirmed).toBe(true);
    expect(closed?.files).toEqual(state.files);
    expect(closed?.closeOut?.payments[0]?.reference).toBe('BANK-001');
    expect(repositoryRows([], [], [], [], closed ? [closed] : []).find(r => r.id === row.id)?.stage).toBe('Closed');
    expect(closed && isClosedContract(row.id, [closed])).toBe(true);
    expect(closed && closeContractRecord(row, closed, [], 'Buyer')).toBeNull();
  });
  it('removes closed contract alerts and deadlines from My work without deleting the record', () => {
    const closeOut = { ...settled, previouslyPaid: 900, status: 'Closed' as const };
    const input: IntelligenceInput & { requests: []; intelligenceActions: [] } = { drafts: [], approvals: [], signaturePackets: [], negotiations: [], repositoryRecords: [{ ...newRepositoryState(row), closeOut }], obligations: DEMO_OBLIGATIONS, renewals: DEMO_RENEWALS, prices: MATERIAL_PRICES, requests: [], intelligenceActions: [] };
    const report = consoleReport(input);
    expect(report.portfolio.rows.find(r => r.id === row.id)?.stage).toBe('Closed');
    expect(report.alerts.filter(a => a.contractId === row.id)).toEqual([]);
    expect(report.deadlines.filter(d => d.contractId === row.id)).toEqual([]);
    expect(waitingOn({ stage: 'Closed', signature: { status: 'Executed', buyerSigned: true, supplierSigned: true }, overdueObligations: 2 })).toEqual({ party: 'Nobody', reason: 'Contract closed · payments settled', next: '' });
    expect(journeyProgress(contractJourney({ id: row.id, stage: 'Closed', drafts: [], requests: [], negotiations: [], approvals: [], packets: [], obligations: [] })).pct).toBe(100);
  });
  it('cannot close an active contract or hide unfinished obligations', () => {
    const state = { ...newRepositoryState(row), closeOut: { ...settled, previouslyPaid: 900 } };
    expect(closeContractRecord({ ...row, stage: 'Active', end: '2099-01-01' }, state, [], 'Buyer')).toBeNull();
    const obligation = DEMO_OBLIGATIONS[0];
    if (!obligation) throw new Error('Missing obligation');
    expect(closeContractRecord(row, state, [{ ...obligation, contract: { ...obligation.contract, id: row.id }, completed: null }], 'Buyer')).toBeNull();
  });
  it('obligations stopped by termination (Not required) do not block close-out', () => {
    const state = { ...newRepositoryState(row), closeOut: { ...settled, previouslyPaid: 900 } };
    const obligation = DEMO_OBLIGATIONS[0];
    if (!obligation) throw new Error('Missing obligation');
    const stopped = { ...obligation, contract: { ...obligation.contract, id: row.id }, completed: null, status: 'Not required' as const };
    expect(closeContractRecord(row, state, [stopped], 'Buyer')?.closeOut?.status).toBe('Closed');
  });
  it('Buyer closes while Buyer and Ops may record settlements; overpayment is rejected', () => {
    const state = { ...newRepositoryState(row), closeOut: { ...settled, previouslyPaid: 900 } };
    expect(closeContractRecord(row, state, [], 'Ops')).toBeNull();
    expect(recordCloseOutPayment(settled, 300, 'P-1', 'Legal')).toBeNull();
    expect(recordCloseOutPayment(settled, 301, 'P-2', 'Buyer')).toBeNull();
    expect(recordCloseOutPayment(settled, 100, '', 'Ops')).toBeNull();
  });
});