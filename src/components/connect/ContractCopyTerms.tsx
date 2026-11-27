import { paymentTiersText } from '@/lib/contract-extras';
import type { ContractCopy } from '@/lib/contract-copy';

export function ContractCopyTerms({ copy }: { copy?: ContractCopy | undefined }) {
  if (!copy) return null;
  return <section aria-label="Locked commercial terms" className="mb-6 space-y-4 border-y py-4">
    <h3 className="font-semibold">Commercial terms · reviewed copy</h3>
    <dl className="grid gap-3 text-sm sm:grid-cols-2">{[
      ['Term', `${copy.start} → ${copy.end}`], ['Currency', copy.currency],
      ['Payment terms', copy.paymentTiers ? paymentTiersText(copy.paymentTiers) : `${copy.paymentDays} days`],
      ['Governing law', copy.law], ['Scope', copy.scope || 'Not recorded'],
    ].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd></div>)}</dl>
    {copy.prices.length > 0 && <div className="overflow-x-auto"><h4 className="mb-2 text-sm font-semibold">Schedule 1 · Prices</h4><table className="w-full text-sm"><thead><tr className="border-b text-left"><th>Material</th><th>Price</th><th>Validity</th></tr></thead><tbody>{copy.prices.flatMap(p => p.revisions.map((r, i) => <tr key={`${p.id}-${i}`} className="border-b"><td className="py-2 pr-3">{p.material}<div className="text-xs text-muted-foreground">{p.description}</div></td><td className="pr-3">{r.price.toFixed(2)} {p.currency} / {p.priceUnit} {p.uom}</td><td>{r.effectiveFrom} → {r.effectiveTo}</td></tr>))}</tbody></table></div>}
  </section>;
}