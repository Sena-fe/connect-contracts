import { describe, expect, it } from 'vitest';
import { DEMO_OUTLINE_AGREEMENTS, linkOa, oaErrors, oasForContract, recordRelease, released, unlinkOa, type OutlineAgreement } from '@/lib/outline-agreements';

const base: OutlineAgreement = { id: '4600009999', supplier: 'Acme', contractId: null, type: 'Value', description: 'x', start: '2026-01-01', end: '2026-12-31', targetValue: 1000, currency: 'USD', lines: [], releases: [], history: [] };
const contract = { id: 'C-1', supplier: 'Acme', start: '2026-01-01', end: '2027-12-31', value: 5000 };

describe('outline agreements', () => {
  it('a contract can hold many outline agreements', () => {
    const a = linkOa(base, contract, 'Buyer') as OutlineAgreement;
    const b = linkOa({ ...base, id: '2' }, contract, 'Buyer') as OutlineAgreement;
    expect(oasForContract('C-1', [a, b])).toHaveLength(2);
  });
  it('an outline agreement can exist without a contract', () => {
    expect(oaErrors(base, null)).toEqual([]);
    expect(DEMO_OUTLINE_AGREEMENTS.some(a => a.contractId === null)).toBe(true);
  });
  it('belongs to at most one contract', () => {
    const a = linkOa(base, contract, 'Buyer') as OutlineAgreement;
    expect(typeof linkOa(a, { ...contract, id: 'C-2' }, 'Buyer')).toBe('string');
  });
  it('rejects linking to another supplier', () => {
    expect(typeof linkOa(base, { ...contract, supplier: 'Other' }, 'Buyer')).toBe('string');
  });
  it('rejects a release above the target value', () => {
    expect(typeof recordRelease(base, 1001, 'PO-1', 'Ops')).toBe('string');
    expect(released(recordRelease(base, 1000, 'PO-1', 'Ops') as OutlineAgreement)).toBe(1000);
  });
  it('unlinking keeps the agreement as standalone with history', () => {
    const u = unlinkOa(linkOa(base, contract, 'Buyer') as OutlineAgreement, 'Buyer');
    expect(u.contractId).toBeNull();
    expect(u.history).toHaveLength(2);
  });
});

import { oaNotifications } from '@/lib/outline-agreements';
describe('outline agreement bell alerts', () => {
  it('flags a standalone agreement above 1.5M', () => {
    const n = oaNotifications([{ ...base, targetValue: 2_000_000 }]);
    expect(n.some(x => x.title.includes('without contract'))).toBe(true);
  });
  it('flags 90% consumption and lists recorded purchase orders', () => {
    const r = recordRelease(base, 950, 'PO-9', 'Ops') as OutlineAgreement;
    const n = oaNotifications([r]);
    expect(n.some(x => x.title.includes('nearly consumed'))).toBe(true);
    expect(n.some(x => x.title.includes('PO-9'))).toBe(true);
  });
  it('does not alert on an expired agreement or ERP-synced orders', () => {
    expect(oaNotifications([{ ...base, end: '2020-01-01', targetValue: 2_000_000, releases: [{ id: 'x', date: '2020', reference: 'PO', amount: 1, by: 'ERP sync' }] }])).toHaveLength(0);
  });
});

import { navForPersona, rowsForPersona, canAct, canSee, SUPPLIER_ORG } from '@/lib/personas';
describe('supplier view of outline agreements', () => {
  it('appears in the Supplier menu and is reachable', () => {
    expect(navForPersona('Supplier').map(g => g.label)).toContain('Outline agreements');
    expect(canSee('Supplier', '/outline-agreements/4600000108')).toBe(true);
  });
  it('shows only the supplier organisation agreements, read-only', () => {
    const mine = rowsForPersona('Supplier', DEMO_OUTLINE_AGREEMENTS);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every(a => a.supplier === SUPPLIER_ORG)).toBe(true);
    expect(canAct('Supplier', 'oa.manage')).toBe(false);
    expect(canAct('Supplier', 'oa.release')).toBe(false);
  });
});

import { proposeLine, proposeClause, decideOaItem, pendingItems } from '@/lib/outline-agreements';
describe('outline agreement material and clause approval', () => {
  const base = () => ({ ...DEMO_OUTLINE_AGREEMENTS.find(a => a.contractId)!, end: '2099-12-31', releases: [], clauses: [] });
  it('a proposed material blocks purchase orders until approved', () => {
    const p = proposeLine(base(), { material: 'New bottle cap', unit: 'EA', targetQty: 10, unitPrice: 1 }, 'Ops') as any;
    expect(pendingItems(p)).toBe(1);
    expect(typeof recordRelease(p, 5, 'PO-1', 'Ops')).toBe('string');
    const ok = decideOaItem(p, { line: p.lines.length - 1 }, true, 'Buyer') as any;
    expect(pendingItems(ok)).toBe(0);
    expect(typeof recordRelease(ok, 5, 'PO-1', 'Ops')).toBe('object');
  });
  it('rejecting a clause needs a reason and releases the hold', () => {
    const p = proposeClause(base(), 'Penalty', 'Late delivery 1%/day', 'Ops') as any;
    expect(typeof decideOaItem(p, { clause: p.clauses[0].id }, false, 'Buyer')).toBe('string');
    const r = decideOaItem(p, { clause: p.clauses[0].id }, false, 'Buyer', 'Too low') as any;
    expect(r.clauses[0].approval).toBe('Rejected');
    expect(pendingItems(r)).toBe(0);
  });
});
