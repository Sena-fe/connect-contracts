import { describe,it,expect } from 'vitest';
import { MATERIAL_PRICES, PRICE_SHEET_AGREEMENTS, currentMaterialPrice, reviseMaterialPrice, priceUpdateErrors } from '../data/contracts';
describe('material agreement price sheets',()=>{
  const item=MATERIAL_PRICES[0];
  if(!item)throw new Error('Demo requires material prices');
  const agreement=PRICE_SHEET_AGREEMENTS.find(a=>a.id===item.agreementId);
  if(!agreement)throw new Error('Missing agreement');
  const revision={price:50,effectiveFrom:agreement.start,effectiveTo:agreement.end,reason:'Amendment 1',actor:'Buyer'};
  it('links every material price to an agreement',()=>{expect(MATERIAL_PRICES.length).toBeGreaterThan(0);expect(MATERIAL_PRICES.every(p=>PRICE_SHEET_AGREEMENTS.some(a=>a.id===p.agreementId))).toBe(true);});
  it('updates the material price independently for its agreement',()=>{const updated=reviseMaterialPrice(item,revision);expect(currentMaterialPrice(updated,agreement.start)?.price).toBe(50);expect(updated.agreementId).toBe(item.agreementId);expect(item.revisions).toHaveLength(1);expect(updated.revisions).toHaveLength(2);});
  it('rejects nonpositive prices',()=>{expect(priceUpdateErrors(item,{...revision,price:0})).toContain('Price must be greater than zero.');});
  it('rejects dates outside the agreement term',()=>{expect(priceUpdateErrors(item,{...revision,effectiveTo:'2099-01-01'})).toContain('Price validity must fall within the agreement term.');});
  it('keeps future revisions from replacing today’s price',()=>{const from=agreement.start;const next=new Date(`${from}T00:00:00Z`);next.setUTCDate(next.getUTCDate()+1);const updated=reviseMaterialPrice(item,{...revision,effectiveFrom:next.toISOString().slice(0,10)});expect(currentMaterialPrice(updated,from)?.price).toBe(item.revisions[0]?.price);expect(currentMaterialPrice(updated,next.toISOString().slice(0,10))?.price).toBe(50);});
});