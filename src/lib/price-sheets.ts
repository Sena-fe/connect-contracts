import { PRICE_SHEET_AGREEMENTS, priceUpdateErrors, reviseMaterialPrice, type MaterialPrice } from '@/data/contracts';

export interface PriceSheetRecord {
  id: string; contractId: string; title: string; applicability: string; dueDate: string;
}
export const DEMO_PRICE_SHEETS: PriceSheetRecord[] = PRICE_SHEET_AGREEMENTS.map(c => ({
  id: `PS-${c.id}`, contractId: c.id, title: `${c.title} · Price Sheet`,
  applicability: `Materials supplied under ${c.id}`, dueDate: c.end,
}));
export function priceSheetErrors(sheet: PriceSheetRecord) {
  const errors: string[] = [];
  if (!sheet.title.trim()) errors.push('Enter a sheet name.');
  if (!sheet.applicability.trim()) errors.push('Enter where this sheet applies.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sheet.dueDate) || !Number.isFinite(Date.parse(sheet.dueDate))) errors.push('Enter a valid due date.');
  return errors;
}
/* ---------- Price sheet editions: enter a whole sheet, submit, approve, then apply at once (session-only) ---------- */

export type EditionStatus = 'Draft' | 'Submitted' | 'Approved' | 'Rejected';
export interface EditionLine {
  priceId: string; material: string; description: string; uom: string; isNew: boolean; end: boolean;
  basePrice?: number | undefined; baseFrom?: string | undefined;
  price: number; effectiveFrom: string; effectiveTo: string; reason: string;
  moq?: number | undefined; incoterm?: string | undefined; leadDays?: number | undefined; breaks: { minQty: number; price: number }[];
}
export interface PriceSheetEdition {
  id: string; sheetId: string; contractId: string; version: number; status: EditionStatus; author: string;
  term?: {start:string;end:string};
  lines: EditionLine[]; submittedAt?: string; decidedBy?: string; decisionNote: string; locked?: EditionLine[]; history: string[];
}
export const BIG_CHANGE = 0.1;

export function newEdition(sheet: PriceSheetRecord, prices: MaterialPrice[], editions: PriceSheetEdition[], author: string, contract: { start: string; end: string }): PriceSheetEdition {
  const version = editions.filter(e => e.sheetId === sheet.id).reduce((m, e) => Math.max(m, e.version), 0) + 1;
  const lines = prices.filter(p => p.agreementId === sheet.contractId).map((p): EditionLine => {
    const r = p.revisions.at(-1);
    return { priceId: p.id, material: p.material, description: p.description, uom: p.uom, isNew: false, end: false, basePrice: r?.price, baseFrom: r?.effectiveFrom, price: r?.price ?? 0, effectiveFrom: r?.effectiveFrom ?? contract.start, effectiveTo: r?.effectiveTo ?? contract.end, reason: '', moq: p.moq, incoterm: p.incoterm, leadDays: p.leadDays, breaks: p.breaks ?? [] };
  });
  return { term: {start:contract.start,end:contract.end}, id: `ED-${sheet.id}-v${version}`, sheetId: sheet.id, contractId: sheet.contractId, version, status: 'Draft', author, lines, decisionNote: '', history: [`Draft started by ${author}`] };
}
export function lineChanged(l: EditionLine) {
  return l.isNew || l.end || l.price !== l.basePrice || l.effectiveFrom !== l.baseFrom;
}
export function changePct(l: EditionLine) {
  return l.basePrice ? (l.price - l.basePrice) / l.basePrice : null;
}
export function editionChanges(e: PriceSheetEdition) {
  const changed = e.lines.filter(lineChanged);
  return { changed: changed.length, added: changed.filter(l => l.isNew).length, ended: changed.filter(l => l.end).length, big: changed.filter(l => Math.abs(changePct(l) ?? 0) > BIG_CHANGE).length };
}
const asItem = (l: EditionLine, prices: MaterialPrice[], contractId: string): MaterialPrice =>
  prices.find(p => p.id === l.priceId) ?? { id: l.priceId, agreementId: contractId, material: l.material, description: l.description, uom: l.uom, priceUnit: 1, currency: 'USD', revisions: [] };

/** Every problem in the edition, labelled by material; empty means it can be submitted and applied. */
export function editionErrors(e: PriceSheetEdition, prices: MaterialPrice[]): string[] {
  const errs: string[] = [];
  const changed = e.lines.filter(lineChanged);
  if (!changed.length) errs.push('Change at least one price, add a material or end a line.');
  const mats = e.lines.map(l => l.material.trim().toUpperCase());
  mats.forEach((m, i) => { if (m && mats.indexOf(m) !== i) errs.push(`${m}: listed twice.`); });
  for (const l of changed) {
    const tag = l.material || 'New material';
    if (l.isNew && (!l.material.trim() || !l.description.trim() || !l.uom.trim())) errs.push(`${tag}: enter material, description and unit.`);
    if (l.end) continue;
    priceUpdateErrors(asItem(l, prices, e.contractId), { price: l.price, effectiveFrom: l.effectiveFrom, effectiveTo: l.effectiveTo, reason: l.reason || 'edition', actor: e.author }, e.term)
      .forEach(x => errs.push(`${tag}: ${x}`));
    if (l.moq !== undefined && (!Number.isFinite(l.moq) || l.moq < 0)) errs.push(`${tag}: minimum order cannot be negative.`);
    if (l.leadDays !== undefined && (!Number.isFinite(l.leadDays) || l.leadDays < 0)) errs.push(`${tag}: lead time cannot be negative.`);
    l.breaks.forEach((b, i) => { if (!(b.minQty > 0 && b.price > 0)) errs.push(`${tag}: volume break ${i + 1} needs a quantity and price above zero.`); const prev = l.breaks[i - 1]; if (prev && b.minQty <= prev.minQty) errs.push(`${tag}: volume breaks must go up in quantity.`); });
    if (Math.abs(changePct(l) ?? 0) > BIG_CHANGE && !l.reason.trim()) errs.push(`${tag}: changes over 10% need a reason.`);
  }
  return errs;
}
/** Lines whose current price moved since the edition was drafted. */
export function staleLines(e: PriceSheetEdition, prices: MaterialPrice[]) {
  return e.lines.filter(l => !l.isNew && (() => { const r = prices.find(p => p.id === l.priceId)?.revisions.at(-1); return r?.price !== l.basePrice || r?.effectiveFrom !== l.baseFrom; })()).map(l => l.material);
}
export function submitEdition(e: PriceSheetEdition, prices: MaterialPrice[], at: string): PriceSheetEdition {
  if ((e.status !== 'Draft' && e.status !== 'Rejected') || editionErrors(e, prices).length) return e;
  return { ...e, status: 'Submitted', submittedAt: at, locked: e.lines.map(l => ({ ...l, breaks: l.breaks.map(b => ({ ...b })) })), history: [`Submitted for approval by ${e.author} · ${at}`, ...e.history] };
}
/** Apply every changed line at once; returns null when any line would fail, so nothing is half-applied. */
export function applyEdition(prices: MaterialPrice[], e: PriceSheetEdition): MaterialPrice[] | null {
  const lines = (e.locked ?? e.lines).filter(lineChanged);
  if (staleLines({ ...e, lines }, prices).length || editionErrors({ ...e, lines }, prices).length) return null;
  let next = prices.map(p => p);
  for (const l of lines) {
    const item = asItem(l, next, e.contractId);
    let updated: MaterialPrice;
    if (l.end) {
      const d = new Date(`${l.effectiveFrom}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); const until = d.toISOString().slice(0, 10);
      updated = { ...item, revisions: item.revisions.map((r, i) => i === item.revisions.length - 1 ? { ...r, effectiveTo: until } : r) };
    } else {
      const revision = { price: l.price, effectiveFrom: l.effectiveFrom, effectiveTo: l.effectiveTo, reason: `Price sheet edition v${e.version}${l.reason ? ` · ${l.reason}` : ''}`, actor: e.author };
      const terms: MaterialPrice = { ...item, breaks: l.breaks }; if (l.moq !== undefined) terms.moq = l.moq; if (l.incoterm !== undefined) terms.incoterm = l.incoterm; if (l.leadDays !== undefined) terms.leadDays = l.leadDays;
      updated = reviseMaterialPrice(terms, revision, e.term);
      if (updated.revisions.length === item.revisions.length) return null;
    }
    next = next.some(p => p.id === updated.id) ? next.map(p => p.id === updated.id ? updated : p) : [...next, updated];
  }
  return next;
}
export function decideEdition(e: PriceSheetEdition, decision: 'approve' | 'reject', note: string, reviewer: string, prices: MaterialPrice[]): { edition: PriceSheetEdition; prices: MaterialPrice[] | null } {
  if (e.status !== 'Submitted') return { edition: e, prices: null };
  if (decision === 'reject') {
    if (!note.trim()) return { edition: e, prices: null };
    return { edition: { ...e, status: 'Rejected', decidedBy: reviewer, decisionNote: note, history: [`Rejected by ${reviewer}: ${note}`, ...e.history] }, prices: null };
  }
  const applied = applyEdition(prices, e);
  if (!applied) return { edition: e, prices: null };
  return { edition: { ...e, status: 'Approved', decidedBy: reviewer, decisionNote: note, history: [`Approved and applied by ${reviewer}${note ? `: ${note}` : ''}`, ...e.history] }, prices: applied };
}
export function parseBreaks(text: string) {
  return text.split(/[;,]/).map(s => s.trim()).filter(Boolean).map(s => { const [q, p] = s.split(/[:@=]/).map(x => Number(x?.trim())); return { minQty: q ?? NaN, price: p ?? NaN }; });
}
export const breaksText = (b: EditionLine['breaks']) => b.map(x => `${x.minQty}:${x.price}`).join('; ');
