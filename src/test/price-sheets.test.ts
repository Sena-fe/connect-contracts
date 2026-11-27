import { describe, expect, it } from 'vitest';
import { DEMO_PRICE_SHEETS, priceSheetErrors } from '@/lib/price-sheets';
import { MATERIAL_PRICES, CONTRACTS } from '@/data/contracts';
it('groups multiple materials under one contract-linked sheet', () => {
  expect(DEMO_PRICE_SHEETS.length).toBeGreaterThan(0);
  for (const sheet of DEMO_PRICE_SHEETS) {
    expect(CONTRACTS.some(c => c.id === sheet.contractId)).toBe(true);
    expect(MATERIAL_PRICES.filter(p => p.agreementId === sheet.contractId).length).toBe(3);
  }
});
it('requires applicability', () => {
  const sheet = DEMO_PRICE_SHEETS[0]; if (!sheet) throw new Error('Missing sheet');
  expect(priceSheetErrors({...sheet, applicability: ''})).toContain('Enter where this sheet applies.');
});
it('requires a valid sheet due date independently of line validity', () => {
  const sheet = DEMO_PRICE_SHEETS[0]; if (!sheet) throw new Error('Missing sheet');
  expect(priceSheetErrors({...sheet, dueDate: ''})).toContain('Enter a valid due date.');
  expect(priceSheetErrors({...sheet, dueDate: '2027-05-01'})).toEqual([]);
});
import { newEdition, editionErrors, submitEdition, decideEdition, editionChanges, staleLines } from '@/lib/price-sheets';
import { DEMO_PRICE_SHEETS as SHEETS } from '@/lib/price-sheets';
describe('price sheet editions', () => {
  const sheet = SHEETS[0]!; const c = CONTRACTS.find(x => x.id === sheet.contractId)!;
  const base = newEdition(sheet, MATERIAL_PRICES, [], 'Ops team', c);
  const from = c.start < '2026-10-20' && c.end > '2026-10-20' ? '2026-10-20' : c.start;
  const edited = { ...base, lines: base.lines.map((l, i) => i === 0 ? { ...l, price: +(l.price * 1.05).toFixed(2), effectiveFrom: from, reason: 'Index' } : l) };
  it('needs at least one change and flags big changes without reason', () => {
    expect(editionErrors(base, MATERIAL_PRICES)[0]).toMatch(/Change at least one/);
    const big = { ...base, lines: base.lines.map((l, i) => i === 0 ? { ...l, price: l.price * 1.5, effectiveFrom: from } : l) };
    expect(editionErrors(big, MATERIAL_PRICES).some(e => e.includes('over 10%'))).toBe(true);
    expect(editionChanges(edited).changed).toBe(1);
  });
  it('submit locks a copy; reject needs a reason', () => {
    const s = submitEdition(edited, MATERIAL_PRICES, '2026-10-20');
    expect(s.status).toBe('Submitted'); expect(s.locked).toHaveLength(edited.lines.length);
    expect(decideEdition(s, 'reject', '', 'Buyer', MATERIAL_PRICES).edition).toBe(s);
    expect(decideEdition(s, 'reject', 'Too high', 'Buyer', MATERIAL_PRICES).edition.status).toBe('Rejected');
  });
  it('approval applies all changed lines and keeps earlier revisions', () => {
    const s = submitEdition(edited, MATERIAL_PRICES, '2026-10-20');
    const r = decideEdition(s, 'approve', '', 'Buyer', MATERIAL_PRICES);
    expect(r.edition.status).toBe('Approved');
    const item = r.prices!.find(p => p.id === edited.lines[0]!.priceId)!;
    expect(item.revisions.at(-1)!.price).toBe(edited.lines[0]!.price);
    expect(item.revisions.at(-1)!.reason).toMatch(/edition v1/);
  });
  it('a stale edition cannot be approved', () => {
    const s = submitEdition(edited, MATERIAL_PRICES, '2026-10-20');
    const moved = MATERIAL_PRICES.map(p => p.id === edited.lines[0]!.priceId ? { ...p, revisions: [...p.revisions.slice(0, -1), { ...p.revisions.at(-1)!, price: 1 }] } : p);
    expect(staleLines(s, moved)).toHaveLength(1);
    expect(decideEdition(s, 'approve', '', 'Buyer', moved).prices).toBeNull();
  });
});
