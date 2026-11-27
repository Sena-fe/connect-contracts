import { isClosedContract } from '@/lib/close-out';
import { Link } from '@tanstack/react-router';
import { ArrowRight, BookOpen, FileCheck, Scale } from 'lucide-react';
import { useRequests } from '@/components/connect/RequestContext';
import { Button } from '@/components/ui/button';
import { PageHeader, Pill, SummaryStrip } from '@/components/connect/primitives';
import { reviewTurn } from '@/lib/negotiation-collaboration';

export function LegalHome() {
  const { drafts, negotiations, approvals, library, repositoryRecords } = useRequests();
  const proposals = library.filter(c => c.status === 'Proposed');
  const reviews = [
    ...drafts.filter(d => !isClosedContract(d.id, repositoryRecords) && d.legal?.status === 'In review').map(d => ({ id: d.id, title: d.title, supplier: d.supplier, detail: 'Contract validation', step: 'authoring' as const })),
    ...negotiations.filter(n => !isClosedContract(n.id, repositoryRecords) && reviewTurn(n, 'Legal')).map(n => ({ id: n.id, title: n.title, supplier: n.supplier, detail: `Negotiation · Round ${n.round}`, step: 'negotiation' as const })),
  ];
  const decisions = approvals.filter(a => !isClosedContract(a.id, repositoryRecords) && a.status === 'In review' && a.reviewers.some(r => r.role.startsWith('Legal') && r.status === 'Pending'));
  return <>
    <PageHeader eyebrow="Home" title="Your Legal inbox" description="Reviews and approval decisions waiting on Legal." />
    <SummaryStrip label="Legal inbox summary" items={[{ label: 'Contracts to review', value: reviews.length, tone: 'primary' }, { label: 'Approval decisions', value: decisions.length, tone: 'primary' }, { label: 'Clause proposals', value: proposals.length, tone: 'primary' }]} />
    <div className="grid min-w-0 gap-8 lg:grid-cols-2">
      <section aria-label="Legal reviews">
        <header className="mb-3 flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 font-semibold"><Scale className="size-4" />Review & return to Buyer</h2><Pill>{reviews.length}</Pill></header>
        <div className="max-h-[24rem] divide-y overflow-y-auto border-y">
          {reviews.map(r => <article key={`${r.step}-${r.id}`} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0 flex-1 basis-48"><h3 className="break-words text-sm font-semibold">{r.title}</h3><p className="mt-1 text-xs text-muted-foreground">{r.supplier} · {r.id}</p><p className="mt-1 text-xs text-muted-foreground">{r.detail}</p></div><Button asChild variant="outline" size="sm"><Link to="/contract-creation" search={{ contractId: r.id, step: r.step }}>Review<ArrowRight /></Link></Button></article>)}
          {!reviews.length && <p className="py-6 text-sm text-muted-foreground">No contracts waiting on Legal.</p>}
        </div>
      </section>
      <section aria-label="Legal approval decisions">
        <header className="mb-3 flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 font-semibold"><FileCheck className="size-4" />Approval decisions</h2><Button asChild size="sm" variant="ghost"><Link to="/approvals">Open approvals<ArrowRight /></Link></Button></header>
        <div className="max-h-[24rem] divide-y overflow-y-auto border-y">
          {decisions.map(a => <article key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0 flex-1 basis-48"><h3 className="break-words text-sm font-semibold">{a.title}</h3><p className="mt-1 text-xs text-muted-foreground">{a.supplier} · {a.id} · v{a.version}</p></div><Pill tone="primary">Legal decision pending</Pill></article>)}
          {!decisions.length && <p className="py-6 text-sm text-muted-foreground">No approval decisions waiting on you.</p>}
        </div>
      </section>
    </div>
    <section aria-label="Clause proposals" className="mt-8">
      <header className="mb-3 flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 font-semibold"><BookOpen className="size-4" />Clause proposals</h2><Button asChild size="sm" variant="ghost"><Link to="/clauses">Open clause library<ArrowRight /></Link></Button></header>
      <div className="max-h-[16rem] divide-y overflow-y-auto border-y">
        {proposals.map(c => <article key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0 flex-1 basis-48"><h3 className="break-words text-sm font-semibold">{c.name}</h3><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{c.owner} · {c.standard}</p></div><Button asChild variant="outline" size="sm"><Link to="/clauses" search={{ clause: c.id }}>Review<ArrowRight /></Link></Button></article>)}
        {!proposals.length && <p className="py-6 text-sm text-muted-foreground">No clauses proposed for the shared library.</p>}
      </div>
    </section>
  </>;
}
