import { isClosedContract } from '@/lib/close-out';
import { SlaSummary } from '@/components/connect/SlaChip';
import { journeyFor, ProgressRing } from "@/components/connect/ContractJourney";
import { journeyProgress } from "@/lib/contract-journey";
import { repositoryRows } from "@/data/contracts";
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Sparkles, FilePlus2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useRequests } from '@/components/connect/RequestContext';
import { consoleReport, type ConsoleAlert, type ConsoleDeadline } from '@/data/contracts';
import { spendTaskAlert } from '@/lib/spend-risk';
import { homeForPersona } from '@/lib/personas';
import { LifecycleReviewWorkspace } from '@/components/connect/workspaces/LifecycleReviewWorkspace';
import { BuyerInsights } from '@/components/connect/BuyerInsights';

function AlertAction({ alert }: { alert: ConsoleAlert }) {
  const p = { asChild: true, variant: 'outline' as const, size: 'sm' as const };
  if (alert.kind === 'Spend coverage' && alert.sourceId === alert.id) return <Button {...p}><Link to="/my-tasks" search={{ taskId: alert.id }}>Open<ArrowRight /></Link></Button>;
  if (alert.destination === 'requests') return <Button {...p}><Link to="/requests" search={{ requestId: alert.sourceId }}>Open<ArrowRight /></Link></Button>;
  if (alert.destination === 'obligations') return <Button {...p}><Link to="/obligations" search={{ obligationId: alert.sourceId }}>Open<ArrowRight /></Link></Button>;
  if (alert.destination === 'renewals') return <Button {...p}><Link to="/renewals" search={{ contractId: alert.contractId }}>Open<ArrowRight /></Link></Button>;
  if (alert.destination === 'negotiation') return <Button {...p}><Link to="/contract-creation" search={{ contractId: alert.contractId, step: 'negotiation' }}>Open<ArrowRight /></Link></Button>;
  if (alert.destination === 'execution') return <Button {...p}><Link to="/approvals-signature">Open<ArrowRight /></Link></Button>;
  if (alert.destination === 'prices') return <Button {...p}><Link to="/price-sheet">Open<ArrowRight /></Link></Button>;
  return <Button {...p}><Link to="/repository/$id" params={{ id: alert.contractId }}>Open<ArrowRight /></Link></Button>;
}

function DeadlineAction({ d }: { d: ConsoleDeadline }) {
  const p = { asChild: true, variant: 'ghost' as const, size: 'sm' as const };
  if (d.kind === 'Obligation') return <Button {...p}><Link to="/obligations" search={{ obligationId: d.sourceId }}>Open</Link></Button>;
  if (d.kind === 'Request') return <Button {...p}><Link to="/requests" search={{ requestId: d.sourceId }}>Open</Link></Button>;
  return <Button {...p}><Link to="/renewals" search={{ contractId: d.contractId }}>Open</Link></Button>;
}

export function BuyerHome() {
  const ctx = useRequests();
  const [insights, setInsights] = useState(false);
  const [all, setAll] = useState(false);
  const raw = consoleReport(ctx);
  const spend = ctx.spendTasks.filter(t => t.status !== 'Covered').map(spendTaskAlert);
  const scoped = homeForPersona('Buyer', [...spend, ...raw.alerts], raw.deadlines, id => raw.portfolio.rows.find(r => r.id === id)?.supplier);
  const work = scoped.alerts.filter(a => a.status !== 'Dismissed').sort((a, b) => (a.severity === 'High' ? 0 : 1) - (b.severity === 'High' ? 0 : 1));
  const overdue = scoped.deadlines.filter(d => d.days < 0).length;
  const upcoming = scoped.deadlines.filter(d => d.days >= 0 && d.days <= 30);
  const stage = (s: string) => raw.portfolio.rows.filter(r => r.stage === s).length;
  const legal = ctx.drafts.filter(d => !isClosedContract(d.id, ctx.repositoryRecords) && d.legal?.status === 'In review').length;
  const flight = [
    { label: 'Open requests', value: raw.requests.filter(r => !['Rejected', 'Withdrawn', 'In authoring'].includes(r.status)).length, to: '/requests' as const },
    { label: 'Drafts', value: ctx.drafts.filter(d => !isClosedContract(d.id, ctx.repositoryRecords)).length, to: '/contract-creation' as const },
    { label: 'With Legal', value: legal, to: '/contract-creation' as const },
    { label: 'Negotiating', value: stage('Negotiation'), to: '/contract-creation' as const },
    { label: 'Approval & signing', value: stage('Approval') + stage('Signature'), to: '/approvals-signature' as const },
    { label: 'Price sheets to approve', value: ctx.editions.filter(e => e.status === 'Submitted' && !isClosedContract(e.contractId, ctx.repositoryRecords)).length, to: '/price-sheet' as const },
  ];
  const shown = all ? work : work.slice(0, 5);
  const journeys = repositoryRows(ctx.drafts, ctx.approvals, ctx.signaturePackets, ctx.negotiations, ctx.repositoryRecords).filter(r => r.stage !== 'Closed').map(r => journeyProgress(journeyFor(r, ctx)).pct);
  const inFlight = journeys.filter(p => p < 75);
  const avg = inFlight.length ? Math.round(inFlight.reduce((a, b) => a + b, 0) / inFlight.length) : 100;
  const live = journeys.length - inFlight.length;

  return <>
    <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold">Good morning, Luca</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{work.length} waiting on you</span> · <span className={overdue ? 'text-unfavorable' : ''}>{overdue} overdue</span> · {upcoming.length} deadlines in 30 days
        </p>
        <nav aria-label="In flight" className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-1 text-xs text-muted-foreground"><ProgressRing pct={avg} size={18} /><span className="mr-2"><span className="font-medium text-foreground">{inFlight.length} in flight · {avg}% avg</span> · {live} live</span>
          {flight.map(f => <Link key={f.label} to={f.to} className="rounded-full border bg-card px-2.5 py-0.5 hover:bg-muted">{f.label} <span className="font-semibold text-foreground">{f.value}</span></Link>)}<SlaSummary />
        </nav>
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={() => setInsights(true)}><Sparkles />Insights</Button>
        <Button variant="outline" asChild><Link to="/repository">View all contracts<ArrowRight /></Link></Button>
        <Button asChild><Link to="/contract-creation"><FilePlus2 />Create contract</Link></Button>
      </div>
    </header>

    <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <section className="min-w-0 rounded-md border bg-card" aria-label="Waiting on you">
        <header className="flex items-center justify-between border-b px-4 py-2.5"><h2 className="font-semibold">Waiting on you</h2>{work.length > 5 ? <Button variant="link" size="sm" className="h-auto px-0" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `See all ${work.length}`}</Button> : <span className="text-xs text-muted-foreground">{work.length} items</span>}</header>
        {work.length === 0 ? <p className="p-6 text-sm text-muted-foreground">You're all caught up.</p> :
          <ul className="max-h-[340px] divide-y overflow-auto">{shown.map(a => <li key={a.id} className="flex items-center gap-3 px-4 py-2">
            <span aria-hidden className={`size-2 shrink-0 rounded-full ${a.severity === 'High' ? 'bg-destructive' : 'bg-primary'}`} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{a.title}</p><p className="truncate text-xs text-muted-foreground">{a.supplier} · {a.recommendation}</p></div>
            <AlertAction alert={a} />
          </li>)}</ul>}
      </section>

      <section className="min-w-0 rounded-md border bg-card" aria-label="Coming up">
        <header className="flex items-center justify-between border-b px-4 py-2.5"><h2 className="font-semibold">Coming up · 30 days</h2></header>
        {upcoming.length === 0 ? <p className="p-6 text-sm text-muted-foreground">Nothing due in the next 30 days.</p> :
          <ul className="divide-y">{upcoming.slice(0, 5).map(d => <li key={d.id} className="flex items-center gap-3 px-4 py-2">
            <div className="w-14 shrink-0 text-xs"><p className="font-semibold">{d.date.slice(5)}</p><p className="text-muted-foreground">{d.days}d</p></div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm">{d.title}</p><p className="text-xs text-muted-foreground">{d.kind} · {d.contractId}</p></div>
            <DeadlineAction d={d} />
          </li>)}</ul>}
      </section>
    </div>


    <Sheet open={insights} onOpenChange={setInsights}>
      <SheetContent className="w-full overflow-auto sm:max-w-3xl">
        <SheetHeader><SheetTitle>Insights</SheetTitle><SheetDescription>Money, risk and pipeline items you can act on, plus AI review.</SheetDescription></SheetHeader>
        <div className="mt-4 space-y-8"><BuyerInsights /><LifecycleReviewWorkspace /></div>
      </SheetContent>
    </Sheet>
  </>;
}
