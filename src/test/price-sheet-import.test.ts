import { expect, it } from 'vitest';
import Papa from 'papaparse';
import { MATERIAL_PRICES } from '@/data/contracts';
import { reviewPriceSheetCSV } from '@/lib/price-sheet-import';

const item = MATERIAL_PRICES[0];
if (!item) throw new Error('Missing material seed');
const revision = item.revisions[0];
if (!revision) throw new Error('Missing price revision');
const row = { Agreement: item.agreementId, Material: item.material, UOM: item.uom, 'Price unit': item.priceUnit, Currency: item.currency, 'Current price': 42.5, 'Valid from': revision.effectiveFrom, 'Valid to': revision.effectiveTo };
it('Ops CSV uploads create a retained material revision without mutating the old prices', () => {
  const result = reviewPriceSheetCSV(Papa.unparse([row]), item.agreementId, MATERIAL_PRICES, 'Ops', 'prices.csv');
  expect(result.errors).toEqual([]);
  expect(result.updates[0]?.revisions.at(-1)?.price).toBe(42.5);
  expect(result.updates[0]?.revisions.at(-1)?.actor).toBe('Ops');
  expect(result.updates[0]?.revisions).toHaveLength(2);
  expect(item.revisions).toHaveLength(1);
});
it('rejects the whole upload when a material belongs to another agreement', () => {
  const result = reviewPriceSheetCSV(Papa.unparse([row, { ...row, Agreement: 'other-contract' }]), item.agreementId, MATERIAL_PRICES, 'Ops', 'prices.csv');
  expect(result.errors.length).toBeGreaterThan(0);
  expect(result.updates).toEqual([]);
});
it('rejects duplicate material rows without applying a partial upload', () => {
  const result = reviewPriceSheetCSV(Papa.unparse([row, row]), item.agreementId, MATERIAL_PRICES, 'Ops', 'prices.csv');
  expect(result.errors.length).toBeGreaterThan(0);
  expect(result.updates).toEqual([]);
});