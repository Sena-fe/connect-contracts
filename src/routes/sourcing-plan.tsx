import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageHeader, Pill, SummaryStrip, td, th } from "@/components/connect/primitives";
import { Button } from "@/components/ui/button";
import { useRequests } from "@/components/connect/RequestContext";
import { repositoryRows, fmtMoney } from "@/data/contracts";
import { sourcingNeeds, requestForNeed, SOURCING_HORIZON_DAYS } from "@/lib/lifecycle-gaps";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/sourcing-plan")({
  head: pageHead("Sourcing plan", "Recurring buyer needs: contracts ending soon that must be re-sourced to keep supply running."),
  component: SourcingPlan,
});

function SourcingPlan() {
  const ctx = useRequests();
  const navigate = useNavigate();
  const rows = repositoryRows(ctx.drafts, ctx.approvals, ctx.signaturePackets, ctx.negotiations, ctx.repositoryRecords);
  const needs = sourcingNeeds(rows, ctx.requests);
  const start = (id: string) => {
    const need = needs.find(n => n.id === id); if (!need) return;
    const request = requestForNeed(need, ctx.requests, "L. Coelho");
    ctx.saveRequest(request);
    navigate({ to: "/requests", search: { requestId: request.id } });
  };
  return <div>
    <PageHeader eyebrow="Work" title="Sourcing plan" description={`Contracts ending in the next ${SOURCING_HORIZON_DAYS} days. Start a request to keep supply running.`} />
    <SummaryStrip label="Sourcing plan summary" items={[
      { label: "Needs", value: needs.length }, { label: "Under 60 days", value: needs.filter(n => n.daysLeft < 60).length, tone: "unfavorable" },
      { label: "Request started", value: needs.filter(n => n.requestId).length, tone: "favorable" },
      { label: "Value at stake", value: fmtMoney(needs.reduce((s, n) => s + n.value, 0)) },
    ]} />
    <div className="overflow-x-auto rounded-lg border bg-card"><table className="w-full">
      <thead><tr>{["Supplier", "Category", "Current contract", "Ends", "Value", ""].map(h => <th key={h} className={th}>{h}</th>)}</tr></thead>
      <tbody>
        {needs.map(n => <tr key={n.id}>
          <td className={td}><span className="font-medium">{n.supplier}</span></td>
          <td className={td}>{n.category} · {n.type}</td>
          <td className={td}><Link to="/repository/$id" params={{ id: n.contractId }} className="underline-offset-2 hover:underline">{n.contractId}</Link></td>
          <td className={td}><span className={n.daysLeft < 60 ? "font-semibold text-unfavorable" : ""}>{n.end}</span> <span className="text-xs text-muted-foreground">· {n.daysLeft} days</span></td>
          <td className={`${td} tabular-nums`}>{fmtMoney(n.value)}</td>
          <td className={`${td} text-right`}>{n.requestId
            ? <Button asChild size="sm" variant="outline"><Link to="/requests" search={{ requestId: n.requestId }}><Pill tone="favorable">{n.requestId}</Pill>Open request</Link></Button>
            : <Button size="sm" onClick={() => start(n.id)}>Start request</Button>}</td>
        </tr>)}
        {!needs.length && <tr><td className={td} colSpan={6}>Nothing ends in the next {SOURCING_HORIZON_DAYS} days.</td></tr>}
      </tbody>
    </table></div>
  </div>;
}
