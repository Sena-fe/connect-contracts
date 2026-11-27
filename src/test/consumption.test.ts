import { describe, expect, it } from 'vitest';
import { consumptionRows, consumptionStatus } from '@/lib/consumption';
import type { RepositoryRow } from '@/data/contracts';

const row = (stage: string, invoiced: number): RepositoryRow => ({ id: 'C-X', title: 't', supplier: 's', type: 'Supply', stage, value: 1000, start: '2026-01-01', end: '2027-01-01', owner: 'o', legalEntity: '', businessUnit: '', currency: 'USD', risk: null, version: 1, contract: { invoiced } as never, draft: null } as RepositoryRow);

describe('consumption rules', () => {
  it('near limit from 90%', () => { expect(consumptionStatus(90, 95)).toBe('Near limit'); expect(consumptionStatus(89, 95)).toBe('On track'); });
  it('over committed above 100%', () => expect(consumptionStatus(101, 100)).toBe('Over committed'));
  it('running fast more than 20 points ahead of the term', () => { expect(consumptionStatus(71, 50)).toBe('Running fast'); expect(consumptionStatus(70, 50)).toBe('On track'); });
  it('leaves closed contracts out', () => {
    expect(consumptionRows([row('Closed', 500)], [])).toHaveLength(0);
    expect(consumptionRows([row('Active', 500)], [])[0]?.pct).toBe(50);
  });
});
