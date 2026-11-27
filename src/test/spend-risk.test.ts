import { describe, expect, it } from 'vitest';
import { DEMO_AS_OF, repositoryRows, DEMO_APPROVAL_RECORDS, DEMO_SIGNATURE_PACKETS, DEMO_NEGOTIATIONS } from '@/data/contracts';
import { hasCommercialCoverage, uncoveredSpend, initialSpendTasks, requestForSpendTask, spendTasksForSession, spendNotification, type SupplierSpend } from '@/lib/spend-risk';
import { notificationsForPersona } from '@/lib/personas';
const spend: SupplierSpend = { supplier: 'Acme Logistics', amount: 1_500_000, currency: 'USD', from: '2025-10-20', to: DEMO_AS_OF };
const contract = { supplier: spend.supplier, type: 'MSA', stage: 'Active' as const, start: '2026-01-01', end: '2027-01-01' };
describe('Uncovered spend tasks', () => {
  it('requires spend strictly above 1.5M', () => {
    expect(uncoveredSpend([spend], [])).toHaveLength(0);
    expect(uncoveredSpend([{ ...spend, amount: 1_500_001 }], [])).toHaveLength(1);
  });
  it('NDA and DPA never count as commercial coverage', () => {
    expect(hasCommercialCoverage(spend.supplier, [{ ...contract, type: 'NDA' }, { ...contract, type: 'DPA' }])).toBe(false);
  });
  it('requires executed current coverage, not expired, future or pipeline records', () => {
    expect(hasCommercialCoverage(spend.supplier, [contract])).toBe(true);
    for (const c of [{ ...contract, end: '2026-01-02' }, { ...contract, start: '2027-01-01' }, { ...contract, stage: 'Signature' as const }, { ...contract, stage: 'Terminated' as const }]) expect(hasCommercialCoverage(spend.supplier, [c])).toBe(false);
  });
  it('creates one task and linked notification per qualifying supplier', () => {
    const tasks = initialSpendTasks(repositoryRows([], DEMO_APPROVAL_RECORDS, DEMO_SIGNATURE_PACKETS, DEMO_NEGOTIATIONS));
    expect(tasks.map(t => t.supplier)).toEqual(['Acme Logistics', 'Initech Services']);
    expect(new Set(tasks.map(t => spendNotification(t).id)).size).toBe(2);
  });
  it('reuses a linked request and does not treat a request as commercial coverage', () => {
    const task = initialSpendTasks([])[0];
    if (!task) throw new Error('Missing demo task');
    const request = requestForSpendTask(task, []);
    expect(requestForSpendTask(task, [request])).toBe(request);
    expect(request.value).toBe('');
    const next = spendTasksForSession([task], [], [request])[0];
    expect(next?.status).toBe('Request created');
    expect(next && spendNotification(next).requestId).toBe(request.id);
    expect(spendTasksForSession([task], [contract], [request])[0]?.status).toBe('Covered');
  });
  it('shows internal coverage notifications only to Buyer', () => {
    const task = initialSpendTasks([])[0];
    if (!task) throw new Error('Missing demo task');
    const notices = [spendNotification(task)];
    expect(notificationsForPersona('Buyer', notices)).toHaveLength(1);
    for (const p of ['Legal', 'Ops', 'Supplier'] as const) expect(notificationsForPersona(p, notices)).toHaveLength(0);
  });
});