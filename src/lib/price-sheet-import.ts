import Papa from 'papaparse';
import { priceUpdateErrors, reviseMaterialPrice, type MaterialPrice } from '@/data/contracts';

/** Validate the entire upload before any session revisions are committed. */
export function reviewPriceSheetCSV(text: string, contractId: string, prices: MaterialPrice[], actor: string, fileName: string) {
  const parsed = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: 'greedy', transformHeader: h => h.trim().replace(/^\uFEFF/, '') });
  const errors = parsed.errors.map(e => e.message);
  const updates: MaterialPrice[] = [];
  const seen = new Set<string>();
  if (!parsed.data.length) errors.push('The file contains no material lines.');
  for (const [index, row] of parsed.data.entries()) {
    const label = `Row ${index + 2}`;
    const material = row['Material']?.trim();
    const item = prices.find(p => p.agreementId === contractId && p.material === material);
    if (!item || row['Agreement']?.trim() !== contractId) { errors.push(`${label}: material must belong to ${contractId}.`); continue; }
    if (seen.has(item.id)) { errors.push(`${label}: duplicate material ${material}.`); continue; }
    seen.add(item.id);
    if (row['Currency']?.trim() !== item.currency || row['UOM']?.trim() !== item.uom || Number(row['Price unit']) !== item.priceUnit) { errors.push(`${label}: currency, UOM and price unit must match the material.`); continue; }
    const revision = { price: Number(row['Current price']), effectiveFrom: row['Valid from']?.trim() ?? '', effectiveTo: row['Valid to']?.trim() ?? '', reason: `Price sheet upload: ${fileName}`, actor };
    const issues = priceUpdateErrors(item, revision);
    if (issues.length) errors.push(...issues.map(e => `${label}: ${e}`));
    else updates.push(reviseMaterialPrice(item, revision));
  }
  return { errors, updates: errors.length ? [] : updates };
}