// Connect Contracts process cards shared by the bell and /notifications.
import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/connect/primitives";
import { RouteLink } from "@/components/connect/NotificationLink";
import { useRequests } from "@/components/connect/RequestContext";
import { usePersona } from "@/components/connect/PersonaContext";
import { DEMO_AS_OF, approvalDecision, signatureEvent, transitionRequest } from "@/data/contracts";
import { decideProposal } from "@/lib/contract-extras";
import { DEMO_USER, notificationTime } from "@/lib/notifications";
import { approvalRoleFor, contractProcessItems, groupOf, type ProcessAction, type ProcessItem } from "@/lib/process-center";
import { cn } from "@/lib/utils";

/** Contract lifecycle items for the active demo persona, with their in-session actions. */
export function useProcessCenter() {
  const ctx = useRequests();
  const { persona } = usePersona();
  const items = useMemo(() => contractProcessItems(ctx, persona, DEMO_AS_OF), [ctx, persona]);

  const run = async (item: ProcessItem, action: ProcessAction, reason: string): Promise<string> => {
    const key = item.id.split("-").slice(2).join("-");
    const kind = item.id.split("-").slice(0, 2).join("-");
    if (action.id === "snooze") return "Snoozed for 7 days · the commitment stays open";
    if (action.id === "dismiss") return "Dismissed";
    switch (kind) {
      case "C-APR": {
        const rec = ctx.approvals.find((a) => a.id === key);
        const role = rec && approvalRoleFor(persona, rec);
        if (!rec || !role) throw new Error("This approval is no longer waiting for you.");
        const next = approvalDecision(rec, role, action.id === "approve" ? "approve" : "changes", reason);
        if (next === rec) throw new Error("This decision could not be recorded.");
        ctx.saveApproval(next);
        return action.id === "approve" ? `Approved as ${role}` : "Sent back for changes";
      }
      case "C-SIG": {
        const packet = ctx.signaturePackets.find((x) => x.id === key);
        if (!packet) throw new Error("Packet not found.");
        ctx.saveSignaturePacket(signatureEvent(packet, DEMO_USER.name, "Reminder sent", "In-app reminder · no email sent"));
        return "Reminder recorded";
      }
      case "C-REQ": {
        const request = ctx.requests.find((x) => x.id === key);
        if (!request) throw new Error("Request not found.");
        const next = transitionRequest(request, action.id === "triage" ? "triage" : "reject", reason);
        if (next === request) throw new Error("This request cannot move from its current status.");
        ctx.saveRequest(next);
        return action.id === "triage" ? "Triage started" : "Request rejected";
      }
      case "C-CLA": {
        const clause = ctx.library.find((x) => x.id === key);
        if (!clause) throw new Error("Clause not found.");
        const next = decideProposal(clause, action.id === "approve" ? "approve" : "reject", reason, "Legal");
        if (next === clause) throw new Error("This proposal is no longer open.");
        ctx.saveClause(next);
        return action.id === "approve" ? "Approved into the shared library" : "Proposal rejected";
      }
      case "C-PSE": {
        if (!ctx.decidePriceEdition(key, action.id === "approve" ? "approve" : "reject", reason, DEMO_USER.name))
          throw new Error(action.id === "approve" ? "This edition can no longer be applied. Open it to review." : "Enter a reason to reject.");
        return action.id === "approve" ? "Approved and applied" : "Edition rejected";
      }
      case "C-SPD": {
        const id = ctx.startSpendRequest(key);
        if (!id) throw new Error("A request already exists for this supplier.");
        return `Contract request ${id} created`;
      }
    }
    throw new Error("This action is not available.");
  };

  return { items, run, log: ctx.processLog, record: ctx.recordProcess, signedIn: false };
}

const moduleTone = { Contracts: "primary" } as const;

export function ProcessCard({ item, run, log, record, compact, onOpen }: { item: ProcessItem; run: ReturnType<typeof useProcessCenter>["run"]; log: ReturnType<typeof useProcessCenter>["log"]; record: (id: string, label: string) => void; compact?: boolean; onOpen?: () => void }) {
  const [pending, setPending] = useState<ProcessAction | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const done = log[item.id];
  const group = groupOf(item, log);

  const go = async (action: ProcessAction) => {
    if (action.needsReason && !reason.trim()) { setPending(action); return; }
    setBusy(true);
    try {
      const label = await run(item, action, reason.trim());
      record(item.id, label);
      toast.success(label);
      setPending(null); setReason("");
    } catch (e) { toast.error((e as Error).message); }
    setBusy(false);
  };

  const open = () => { onOpen?.(); if ("to" in item.link) navigate({ to: item.link.to as never }); };

  return (
    <article className={cn("border-b px-3 py-3 last:border-b-0", group === "Needs action" && !done && "bg-primary-soft/40")}>
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={moduleTone[item.module]}>{item.module}</Pill>
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{item.kind} · {notificationTime(item.at)}</span>
      </div>
      <h3 className={cn("mt-1 font-medium", compact ? "text-sm" : "text-sm sm:text-base")}>{item.title}</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">{item.body}</p>

      {done ? (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-favorable"><CheckCircle2 className="size-3.5" /> {done.label} · by you, {notificationTime(done.at, Date.now())}</p>
      ) : (
        <>
          {pending && (
            <div className="mt-2 flex gap-2">
              <Input autoFocus aria-label="Reason" placeholder={`Reason to ${pending.label.toLowerCase()}`} value={reason} onChange={(e) => setReason(e.target.value)} className="h-8 text-xs" />
              <Button size="sm" className="h-8" disabled={!reason.trim() || busy} onClick={() => go(pending)}>Confirm</Button>
              <Button size="sm" variant="ghost" className="h-8" onClick={() => { setPending(null); setReason(""); }}>Cancel</Button>
            </div>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {!pending && item.actions.map((a) => (
              <Button key={a.id} size="sm" className="h-7 px-2.5 text-xs" disabled={busy}
                variant={a.variant === "primary" ? "default" : a.variant === "destructive" ? "destructive" : "outline"} onClick={() => go(a)}>{a.label}</Button>
            ))}
            {!item.actions.length && item.waitingOn && <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3.5" /> Waiting on {item.waitingOn}</span>}
            {"target" in item.link
              ? <RouteLink target={item.link.target} contractId={item.link.contractId} onClick={onOpen} className="text-xs font-medium text-primary hover:underline">Open</RouteLink>
              : <button type="button" onClick={open} className="text-xs font-medium text-primary hover:underline">Open</button>}
          </div>
        </>
      )}
    </article>
  );
}
