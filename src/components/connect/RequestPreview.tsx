import type { RequestForm } from '@/data/contracts';
import { fmtMoney, requestRecommendation } from '@/data/contracts';
import { DocumentPreview } from './workspaces/DocumentPreview';

export function RequestPreview({ form, className }: { form: RequestForm; className?: string }) {
  const recommendation = requestRecommendation(form);
  const facts = [['Supplier', form.supplier], ['Requester', form.requester], ['Buying legal entity', form.entity], ['Business unit', form.unit], ['Category', form.category], ['Cost center', form.costCenter], ['Required signature', form.neededBy], ['Committed value · USD', fmtMoney(['NDA', 'DPA'].includes(form.type) ? 0 : Number(form.value))]];
  return <DocumentPreview title="Request brief" status="Working copy" className={className ?? ''}>
    <p className="text-center text-xs text-muted-foreground">{form.kind} · {form.type}</p><h2 className="mt-2 break-words text-center font-serif text-xl font-semibold">{form.title || 'Untitled request'}</h2>
    <section className="mt-6 border-y py-4"><h3 className="text-xs font-semibold text-muted-foreground">Business need</h3><p className="mt-2 whitespace-pre-wrap break-words">{form.purpose || '—'}</p></section>
    <dl className="mt-5 grid grid-cols-2 gap-4">{facts.map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words font-medium">{value || '—'}</dd></div>)}</dl>
    {(form.parentId || form.sourcingEvent) && <dl className="mt-5 space-y-3 border-t pt-4">{[['Parent agreement', form.parentId], ['Sourcing reference', form.sourcingEvent]].filter(([, value]) => value).map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd></div>)}</dl>}
    <section className="mt-6 border-t pt-4"><h3 className="text-xs font-semibold text-muted-foreground">Review route</h3><p className="mt-2 font-medium">{recommendation.template}</p><p className="mt-1 text-xs">{recommendation.roles.join(' → ')}</p><p className="mt-2 text-xs text-muted-foreground">{recommendation.path}</p></section>
    {(form.supplierPaper || form.data || form.critical) && <p className="mt-4 text-xs text-muted-foreground">{[form.supplierPaper && 'Supplier paper', form.data && 'Personal data', form.critical && 'Business critical'].filter(Boolean).join(' · ')}</p>}
    {!!form.attachments.length && <section className="mt-5 border-t pt-4"><h3 className="text-xs font-semibold text-muted-foreground">Supporting documents · {form.attachments.length}</h3>{form.attachments.map((file, i) => <p key={`${file.name}-${i}`} className="mt-2 break-words text-xs">{file.name}</p>)}</section>}
  </DocumentPreview>;
}