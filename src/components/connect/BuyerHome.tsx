import { Link } from '@tanstack/react-router';
import { ArrowRight, CheckCheck, FilePlus2, PenLine, RefreshCw, Send } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRequests } from '@/components/connect/RequestContext';
import { repositoryRows, consoleReport } from '@/data/contracts';

type WorkItem = {
  id: string; title: string; supplier: string; detail: string; href: string; label: string; tone?: 'warning' | 'neutral';
  approvalProgress?: { status: 'In review' | 'Changes requested'; reviewers: { role: string; who: string; status: 'Pending' | 'Approved' }[] };
};

function ApprovalProgress({ status, reviewers }: NonNullable<WorkItem['approvalProgress']>) {
  const approved = reviewers.filter(reviewer => reviewer.status === 'Approved').length;
  const statusTone = status === 'Changes requested'
    ? 'bg-primary-soft text-primary'
    : 'bg-muted text-muted-foreground';

  return <span className="mt-1 inline-flex flex-wrap items-center gap-2 text-[11px]" role="group" aria-label={`DAG: ${approved} of ${reviewers.length} approved · ${status}`}>
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {reviewers.map(reviewer => <span key={reviewer.role} title={`${reviewer.role} · ${reviewer.who} · ${reviewer.status}`} className={`size-2 rounded-full ${reviewer.status === 'Approved' ? 'bg-favorable' : 'bg-muted-foreground/40'}`} />)}
    </span>
    <span className="tabular-nums text-muted-foreground">{approved} of {reviewers.length} approved</span>
    <span className={`rounded-full px-1.5 py-0.5 font-medium ${statusTone}`}>{status === 'Changes requested' ? 'Changes requested' : 'In DAG'}</span>
  </span>;
}

function WorkSection({ title, description, icon: Icon, items, empty, href, linkLabel }: {
  title: string; description: string; icon: LucideIcon; items: WorkItem[]; empty: string; href?: string; linkLabel?: string;
}) {
  return <section className="min-w-0 rounded-lg border bg-card" aria-label={title}>
    <header className="flex items-start gap-3 border-b px-4 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted text-foreground"><Icon className="size-4" /></span>
      <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h2 className="font-semibold">{title}</h2><span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums text-muted-foreground">{items.length}</span></div><p className="mt-0.5 text-xs text-muted-foreground">{description}</p></div>
      {href && linkLabel && <Button asChild variant="ghost" size="sm" className="-mr-2 shrink-0"><Link to={href as never}>{linkLabel}<ArrowRight /></Link></Button>}
    </header>
    {items.length ? <ul className="divide-y">{items.slice(0, href ? 4 : items.length).map(item => <li key={item.id}>
      <Link to={item.href as never} className="flex min-w-0 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className={`size-2 shrink-0 rounded-full ${item.tone === 'warning' ? 'bg-primary' : 'bg-muted-foreground/40'}`} aria-hidden="true" />
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{item.title}</span><span className="mt-0.5 block truncate text-xs text-muted-foreground">{item.supplier} · {item.detail}</span>{item.approvalProgress && <ApprovalProgress {...item.approvalProgress} />}</span>
        <span className="shrink-0 text-xs font-medium text-muted-foreground">{item.label}</span>
        <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    </li>)}</ul> : <p className="px-4 py-5 text-sm text-muted-foreground">{empty}</p>}
    {href && linkLabel && items.length > 4 && <div className="border-t px-4 py-2 text-xs text-muted-foreground">Showing 4 of {items.length}. <Link to={href as never} className="font-medium text-foreground underline-offset-4 hover:underline">{linkLabel}</Link></div>}
  </section>;
}

export function BuyerHome() {
  const ctx = useRequests();
  const rows = repositoryRows(ctx.drafts, ctx.approvals, ctx.signaturePackets, ctx.negotiations, ctx.repositoryRecords);
  const report = consoleReport(ctx);
  const getRow = (id: string) => rows.find(row => row.id === id);
  const draftItems: WorkItem[] = rows.filter(row => row.stage === 'Authoring' && row.draft).map(row => ({
    id: row.id, title: row.title || 'Untitled contract', supplier: row.supplier || 'Supplier not selected',
    detail: row.draft?.legal?.status === 'Changes proposed' ? 'Legal requested changes' : row.draft?.legal?.status === 'In review' ? 'Legal pre-review in progress' : 'Draft in progress',
    href: `/contract-creation?contractId=${encodeURIComponent(row.id)}&step=authoring`, label: 'Continue',
    tone: row.draft?.legal?.status === 'Changes proposed' ? 'warning' : 'neutral',
  }));

  const reviewItems: WorkItem[] = [
    ...ctx.drafts.filter(d => !ctx.repositoryRecords.some(r => r.id === d.id && (r.archived || r.closeOut?.status === 'Closed')) && ['In review', 'Changes proposed'].includes(d.legal?.status ?? '')).map(d => ({
      id: `legal-${d.id}`, title: d.title || 'Untitled contract', supplier: d.supplier || 'Supplier not selected', detail: d.legal?.status === 'Changes proposed' ? 'Legal returned comments · pre-review' : 'Awaiting Legal pre-review',
      href: `/contract-creation?contractId=${encodeURIComponent(d.id)}&step=authoring`, label: d.legal?.status === 'Changes proposed' ? 'Review changes' : 'Open review', tone: d.legal?.status === 'Changes proposed' ? 'warning' as const : 'neutral' as const,
    })),
    ...ctx.approvals.filter(a => ['In review', 'Changes requested'].includes(a.status)).map(a => {
      const waiting = a.reviewers.filter(r => r.status === 'Pending').map(r => r.role);
      return { id: `dag-${a.id}`, title: a.title, supplier: a.supplier, detail: a.status === 'Changes requested' ? `DAG · ${a.events[0]?.note || 'Changes requested'}` : `DAG · waiting on ${waiting.slice(0, 2).join(', ') || 'reviewers'}${waiting.length > 2 ? ` +${waiting.length - 2}` : ''}`, href: `/approvals-signature?contractId=${encodeURIComponent(a.id)}&step=approvals`, label: a.status === 'Changes requested' ? 'Review changes' : 'Track DAG', tone: a.status === 'Changes requested' ? 'warning' as const : 'neutral' as const, approvalProgress: { status: a.status, reviewers: a.reviewers } };
    }),
  ].sort((a, b) => (a.tone === 'warning' ? 0 : 1) - (b.tone === 'warning' ? 0 : 1));

  const signatureItems: WorkItem[] = ctx.signaturePackets.filter(p => ['Ready to send', 'Awaiting signatures'].includes(p.status)).map(p => {
    const pending = p.signers.filter(s => s.status !== 'Signed').map(s => s.name || s.side);
    return { id: p.id, title: p.title, supplier: p.supplier, detail: p.status === 'Ready to send' ? 'Approved · packet ready to send' : `Awaiting ${pending.join(' and ') || 'signatures'}`, href: `/approvals-signature?contractId=${encodeURIComponent(p.contractId)}&step=signature`, label: p.status === 'Ready to send' ? 'Prepare' : `${p.signers.filter(s => s.status === 'Signed').length}/${p.signers.length} signed`, tone: 'neutral' };
  });

  const renewalItems: WorkItem[] = report.deadlines.filter(d => d.kind === 'Renewal' && d.days <= 90).filter(d => {
    const renewal = ctx.renewals.find(r => r.contractId === d.contractId);
    return renewal?.status !== 'Closed' && renewal?.status !== 'Renewal initiated' && !(renewal?.assessment.decision === 'Exit' && renewal.notice);
  }).sort((a, b) => a.days - b.days).map(d => {
    const renewal = ctx.renewals.find(r => r.contractId === d.contractId);
    const due = d.days < 0 ? `${Math.abs(d.days)} days overdue` : d.days === 0 ? 'Due today' : `Due in ${d.days} days`;
    return { id: d.id, title: d.title, supplier: getRow(d.contractId)?.supplier ?? 'Supplier', detail: `${d.days < 0 ? 'Notice deadline' : 'Renewal review'} · ${d.date}`, href: `/renewals?contractId=${encodeURIComponent(d.contractId)}`, label: renewal?.status === 'Not started' || !renewal ? due : renewal.status, tone: d.days <= 30 ? 'warning' : 'neutral' };
  });

  return <div className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Procurement workspace</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">My Work</h1><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Pick up contract work where it needs you: drafts, reviews, signatures and renewals.</p></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" asChild><Link to="/repository">View all contracts<ArrowRight /></Link></Button><Button asChild><Link to="/contract-creation"><FilePlus2 />Create contract</Link></Button></div>
    </header>

    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <WorkSection title="Continue drafting" description="Your unfinished contract drafts" icon={PenLine} items={draftItems} empty="No unfinished drafts. Start a contract when you're ready." />
      <WorkSection title="Reviews & approvals" description="Legal pre-review and DAG decisions" icon={CheckCheck} items={reviewItems} empty="No pre-reviews or DAG decisions are waiting." href="/approvals-signature" linkLabel="Open approvals" />
      <WorkSection title="Signatures" description="Approved contracts still moving toward execution" icon={Send} items={signatureItems} empty="No signature packets need attention." href="/signature" linkLabel="Open signatures" />
      <WorkSection title="Renewals to plan" description="Notice deadlines and reviews due in the next 90 days" icon={RefreshCw} items={renewalItems} empty="No renewal deadlines in the next 90 days." href="/renewals" linkLabel="All renewals" />
    </div>
  </div>;
}
