import { describe, expect, it } from 'vitest';
import { SUPPLIER_PROFILES } from '@/data/contracts';
import { nextSupplierId, supplierInputErrors } from '@/lib/suppliers-db';

const base = { name: 'Northwind Traders', category: 'Logistics', headquarters: '', owner: '', contact: '', contactRole: '', email: '' };
describe('saved suppliers', () => {
  it('rejects a duplicate supplier name regardless of case', () => {
    expect(supplierInputErrors({ ...base, name: 'acme logistics' }, SUPPLIER_PROFILES)).toContain('A supplier with this name already exists.');
  });
  it('lets a supplier keep its own name when editing', () => {
    expect(supplierInputErrors({ ...base, name: 'Acme Logistics' }, SUPPLIER_PROFILES, 'S-201')).toEqual([]);
  });
  it('gives the next supplier ID after the highest one', () => {
    expect(nextSupplierId(SUPPLIER_PROFILES)).toBe('S-213');
  });
});
