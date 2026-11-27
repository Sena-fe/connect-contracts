import { isClosedContract } from '@/lib/close-out';
import { Link } from "@tanstack/react-router";
import { Timer } from "lucide-react";
import { useRequests } from "@/components/connect/RequestContext";
import { DEMO_AS_OF, repositoryRows } from "@/data/contracts";
import { contractSlaItems } from '@/lib/contract-journey';
import { slaItems, type SlaState } from "@/lib/contract-extras";

const tone: Record<SlaState, string> = { "On track": "border-favorable/40 text-favorable", "At risk": "border-primary/50 text-foreground", Breached: "border-destructive/50 bg-destructive/10 text-destructive" };

export function useSla() {
  const ctx = useRequests();
  const rows = repositoryRows(ctx.drafts, ctx.approvals, ctx.signaturePackets, ctx.negotiations, ctx.repositoryRecords);
  return [...slaItems(ctx.requests, [], ctx.slaTargets, DEMO_AS_OF), ...contractSlaItems(rows, { requests: ctx.requests, drafts: ctx.drafts, negotiations: ctx.negotiations, approvals: ctx.approvals, packets: ctx.signaturePackets, obligations: ctx.obligations, slaTargets: ctx.slaTargets, asOf: DEMO_AS_OF })].filter(i => !i.contractId || !isClosedContract(i.contractId, ctx.repositoryRecords)).sort((a, b) => (b.days - b.target) - (a.days - a.target));
}

export function SlaPill({ state, days, target }: { state: SlaState; days: number; target: number }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${tone[state]}`} title={`${days} of ${target} days`}><Timer className="size-3" />{state} · {days}/{target}d</span>;
}

/** Home summary: count of SLA breaches and risks; opens the SLA settings tab. */
export function SlaSummary() {
  const items = useSla(); const breached = items.filter(i => i.state === "Breached").length; const risk = items.filter(i => i.state === "At risk").length;
  return <Link to="/workflow-config" className={`rounded-full border px-2.5 py-0.5 hover:bg-muted ${breached ? "border-destructive/50 text-destructive" : "bg-card"}`}>SLA <span className="font-semibold">{breached} breached</span>{risk ? ` · ${risk} at risk` : ""}</Link>;
}

/** SLA for one contract's signature step or one request; nothing when no start date is recorded. */
export function SlaFor({ id }: { id: string }) {
  const item = useSla().find(i => i.id === id || i.contractId === id);
  return item ? <SlaPill state={item.state} days={item.days} target={item.target} /> : null;
}
