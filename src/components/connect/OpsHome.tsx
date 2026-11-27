import { isClosedContract } from '@/lib/close-out';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ListChecks, Sheet, Plus } from 'lucide-react';
import { useRequests } from '@/components/connect/RequestContext';
import { PageHeader, Pill } from '@/components/connect/primitives';
import { Button } from '@/components/ui/button';

export function OpsHome() {
  const { obligations, priceSheets, repositoryRecords } = useRequests();
  const open = obligations.filter(o => !o.completed && !isClosedContract(o.contract.id, repositoryRecords)).sort((a, b) => a.due.localeCompare(b.due));
  const sheets = priceSheets.filter(s => !isClosedContract(s.contractId, repositoryRecords)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return <>
    <PageHeader eyebrow="Home" title="Your Ops workspace" description="Obligations and price sheets waiting on Operations." right={<Button asChild variant="outline"><Link to="/requests"><Plus />New request</Link></Button>} />
    <div className="grid min-w-0 gap-8 lg:grid-cols-2">
      <section aria-label="Ops obligations">
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-semibold"><ListChecks className="size-4" />Open obligations<Pill>{open.length}</Pill></h2><Button asChild variant="ghost" size="sm"><Link to="/obligations">View all<ArrowRight /></Link></Button></header>
        <div className="divide-y border-y">
          {open.slice(0, 3).map(o => <article key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0 flex-1 basis-48"><h3 className="break-words text-sm font-semibold">{o.detail}</h3><p className="mt-1 text-xs text-muted-foreground">{o.contract.supplier} · {o.contract.id}</p><p className="mt-1 text-xs text-muted-foreground">Due {o.due}</p></div><Button asChild variant="outline" size="sm"><Link to="/obligations" search={{ obligationId: o.id }}>Open<ArrowRight /></Link></Button></article>)}
          {!open.length && <p className="py-6 text-sm text-muted-foreground">No open obligations.</p>}
        </div>
      </section>
      <section aria-label="Ops price sheets">
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-semibold"><Sheet className="size-4" />Price sheets<Pill>{sheets.length}</Pill></h2><Button asChild variant="ghost" size="sm"><Link to="/price-sheet">View all<ArrowRight /></Link></Button></header>
        <div className="divide-y border-y">
          {sheets.slice(0, 3).map(s => <article key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0 flex-1 basis-48"><h3 className="break-words text-sm font-semibold">{s.title}</h3><p className="mt-1 text-xs text-muted-foreground">{s.contractId} · Due {s.dueDate}</p></div><Button asChild variant="outline" size="sm"><Link to="/price-sheet" search={{ contractId: s.contractId }}>Open sheet<ArrowRight /></Link></Button></article>)}
          {!sheets.length && <p className="py-6 text-sm text-muted-foreground">No price sheets available.</p>}
        </div>
      </section>
    </div>
  </>;
}