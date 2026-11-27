import { useState } from "react";
import { Clock, CheckCircle2, ArrowRight, BellRing } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { usePersona } from "@/components/connect/PersonaContext";
import { useRequests } from "@/components/connect/RequestContext";
import { waitingOn, isMyTurn, type Waiting } from "@/lib/waiting-on";
import type { ObligationRecord } from "@/data/contracts";

type Ctx = ReturnType<typeof useRequests>;
type Row = { id: string; stage: string; draft?: { legal?: { status: "In review" | "Validated" | "Changes proposed" } } | null };

export function waitingForRow(row: Row, ctx: Pick<Ctx, "negotiations" | "approvals" | "signaturePackets" | "obligations">): Waiting {
  const packet = [...ctx.signaturePackets].reverse().find((p) => p.contractId === row.id && p.status !== "Voided");
  const signed = (side: string) => !!packet?.signers.filter((s) => s.side === side).every((s) => s.status === "Signed");
  return waitingOn({
    stage: row.stage,
    legal: row.draft?.legal?.status,
    negotiation: ctx.negotiations.find((n) => n.id === row.id),
    approval: ctx.approvals.find((a) => a.id === row.id)?.status,
    signature: packet ? { status: packet.status, supplierSigned: signed("Supplier"), buyerSigned: signed("Buyer") } : undefined,
    overdueObligations: ctx.obligations.filter((o) => o.contract.id === row.id && o.status === "Overdue").length,
  });
}

/** Top-of-page handoff bar: who the item waits on and the one next step. */
export function WaitingOnStrip({ waiting, onAction }: { waiting: Waiting; onAction?: () => void }) {
  const { persona } = usePersona();
  const [reminded, setReminded] = useState<string | null>(null);
  const mine = isMyTurn(waiting, persona);
  if (waiting.party === "Nobody")
    return <div className="mb-4 flex items-center gap-2 rounded-md border bg-card px-4 py-2.5 text-sm text-muted-foreground"><CheckCircle2 className="size-4 text-favorable" />{waiting.reason !== "Nothing pending" ? waiting.reason : "Nothing waiting — this contract is on track."}</div>;
  return (
    <div role="status" aria-label="Waiting on" className={`mb-4 flex flex-wrap items-center gap-3 rounded-md border px-4 py-2.5 text-sm ${mine ? "border-primary bg-primary-soft" : "bg-card"}`}>
      <Clock className="size-4 shrink-0 text-muted-foreground" />
      <span><span className="text-muted-foreground">Waiting on </span><strong>{mine ? "you" : waiting.party}</strong><span className="text-muted-foreground"> · {waiting.reason}</span></span>
      <span className="ml-auto">
        {mine && waiting.next && !onAction ? (
          <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">Next: {waiting.next}</span>
        ) : mine && waiting.next ? (
          <Button size="sm" onClick={onAction}>{waiting.next}<ArrowRight className="size-4" /></Button>
        ) : (
          <Button size="sm" variant="outline" disabled={!!reminded} onClick={() => { const t = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); setReminded(t); toast.success(`Reminder logged for ${waiting.party} at ${t} · no email sent in the demo`); }}><BellRing className="size-4" />{reminded ? `Reminded ${reminded}` : "Remind"}</Button>
        )}
      </span>
    </div>
  );
}

const TONE: Record<string, string> = {
  Overdue: "bg-destructive text-destructive-foreground",
  "Due soon": "bg-unfavorable-soft text-unfavorable",
  Upcoming: "bg-primary-soft text-foreground",
  Done: "bg-muted text-muted-foreground",
};
const ORDER = ["Overdue", "Due soon", "Upcoming", "Done"];

/** Obligations shown as status bubbles inside a contract row. */
export function ObligationBubbles({ items, onOpen }: { items: ObligationRecord[]; onOpen?: (o: ObligationRecord) => void }) {
  if (!items.length) return <span className="text-xs text-muted-foreground">None</span>;
  const groups = ORDER.map((s) => ({ s, list: items.filter((o) => o.status === s).sort((a, b) => a.due.localeCompare(b.due)) })).filter((g) => g.list.length);
  return (
    <TooltipProvider delayDuration={150}><div className="flex items-center gap-1">
      {groups.map(({ s, list }) => (
        <Tooltip key={s}>
          <TooltipTrigger asChild>
            <button type="button" aria-label={`${list.length} ${s} obligations`} onClick={() => list[0] && onOpen?.(list[0])} className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-[11px] font-semibold ${TONE[s]}`}>{list.length}</button>
          </TooltipTrigger>
          <TooltipContent className="max-w-64">
            <div className="mb-1 font-semibold">{s}</div>
            {list.slice(0, 4).map((o) => <div key={o.id} className="text-xs">{o.due} · {o.detail || o.type}</div>)}
          </TooltipContent>
        </Tooltip>
      ))}
    </div></TooltipProvider>
  );
}
