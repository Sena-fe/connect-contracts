import { DEMO_AS_OF, isCommercial, type RepositoryRow } from '@/data/contracts';
import { oasForContract, released, type OutlineAgreement } from '@/lib/outline-agreements';

export type ConsumptionStatus = 'On track' | 'Running fast' | 'Near limit' | 'Over committed';
export interface ConsumptionRow {
  id: string; title: string; supplier: string; value: number; invoiced: number; pct: number; termPct: number; daysLeft: number;
  oaCount: number; oaTarget: number; oaReleased: number; status: ConsumptionStatus;
}
const day = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** Near limit at 90%, over above 100%, running fast when >20 points ahead of elapsed term. */
export function consumptionStatus(pct: number, termPct: number): ConsumptionStatus {
  if (pct > 100) return 'Over committed';
  if (pct >= 90) return 'Near limit';
  if (pct - termPct > 20) return 'Running fast';
  return 'On track';
}

export function consumptionRows(rows: RepositoryRow[], oas: OutlineAgreement[], asOf = DEMO_AS_OF): ConsumptionRow[] {
  return rows.filter(r => ['Active', 'Renewal'].includes(r.stage) && isCommercial(r.type) && r.value > 0).map(r => {
    const invoiced = r.contract?.invoiced ?? 0;
    const pct = Math.round(invoiced / r.value * 100);
    const s = day(r.start), e = day(r.end), now = day(asOf);
    const termPct = e > s ? Math.max(0, Math.min(100, Math.round((now - s) / (e - s) * 100))) : 100;
    const linked = oasForContract(r.id, oas);
    return { id: r.id, title: r.title, supplier: r.supplier, value: r.value, invoiced, pct, termPct, daysLeft: Math.round((e - now) / 864e5),
      oaCount: linked.length, oaTarget: linked.reduce((t, a) => t + a.targetValue, 0), oaReleased: linked.reduce((t, a) => t + released(a), 0), status: consumptionStatus(pct, termPct) };
  });
}
