import type { AuthoringDraft, NegotiationSession, ApprovalRecord, SignaturePacket, ObligationRecord, DemoRequest, Stage } from "@/data/contracts";
import { DEFAULT_SLA, daysBetween, slaState, type SlaStep, type SlaState, type SlaItem } from '@/lib/contract-extras';

export type JourneyKey = "request" | "draft" | "legal" | "negotiation" | "approval" | "signature" | "obligations" | "closed";
export type JourneyState = "done" | "current" | "todo" | "skipped";
export interface JourneyTiming { startedAt: string; dueAt: string; completedAt?: string; days: number; target: number; state: SlaState }
export interface JourneyStep { key: JourneyKey; label: string; state: JourneyState; detail: string; timing?: JourneyTiming }

export interface JourneyInput {
  id: string; stage: Stage;
  requests: DemoRequest[]; drafts: AuthoringDraft[]; negotiations: NegotiationSession[];
  approvals: ApprovalRecord[]; packets: SignaturePacket[]; obligations: ObligationRecord[]; closed?: boolean;
  slaTargets?: Record<SlaStep, number>; asOf?: string;
}

/** UTC calendar dates; absent, invalid and future starts are never measured. */
export function journeyTiming(start: string | undefined | null, end: string | undefined | null, target: number, asOf: string): JourneyTiming | undefined {
  const valid = (s: string | undefined | null) => !!s && /^\d{4}-\d{2}-\d{2}/.test(s) && Number.isFinite(Date.parse(s.slice(0, 10))) && new Date(`${s.slice(0, 10)}T00:00:00Z`).toISOString().slice(0, 10) === s.slice(0, 10);
  if (!valid(start) || !start || !valid(asOf) || start.slice(0, 10) > asOf.slice(0, 10) || !Number.isInteger(target) || target < 1 || target > 90) return undefined;
  if (end && (!valid(end) || end.slice(0, 10) < start.slice(0, 10) || end.slice(0, 10) > asOf.slice(0, 10))) return undefined;
  const startedAt = start.slice(0, 10), completedAt = end?.slice(0, 10);
  const due = new Date(`${startedAt}T00:00:00Z`); due.setUTCDate(due.getUTCDate() + target);
  const days = daysBetween(startedAt, completedAt ?? asOf);
  return { startedAt, dueAt: due.toISOString().slice(0, 10), ...(completedAt ? { completedAt } : {}), days, target, state: slaState(days, target) };
}

const ORDER: [JourneyKey, string][] = [
  ["request", "Request"], ["draft", "Draft"], ["legal", "Legal review"], ["negotiation", "Supplier negotiation"],
  ["approval", "Approval"], ["signature", "Signature"], ["obligations", "Obligations"], ["closed", "Close-out"],
];

/** Follows one contract ID through every lifecycle step using session state only. Earlier steps with no record are "skipped" (not invented). */
export function contractJourney(i: JourneyInput): JourneyStep[] {
  if (i.stage === 'Closed') i = { ...i, closed: true };
  const found = i.drafts.find(d => d.id === i.id);
  // Imported contracts were signed outside Connect: earlier steps are shown as skipped.
  const draft = found?.activity.at(-1)?.startsWith("Imported") ? undefined : found;
  const request = draft?.requestId ? i.requests.find(r => r.id === draft.requestId) : undefined;
  const neg = i.negotiations.find(n => n.id === i.id);
  const approval = i.approvals.find(a => a.id === i.id);
  const packets = i.packets.filter(p => p.contractId === i.id && p.status !== "Voided");
  const executed = packets.some(p => p.status === "Executed") || ["Active", "Renewal", "Expired", "Terminated", "Closed"].includes(i.stage) && !packets.length && !draft;
  const obls = i.obligations.filter(o => o.contract.id === i.id);
  const openObls = obls.filter(o => !o.completed);
  const latestPacket = packets.at(-1);
  const dates: Partial<Record<JourneyKey, [string | null | undefined, string | null | undefined]>> = {
    request: [request?.submitted, draft?.createdAt],
    draft: [draft?.createdAt, draft?.legal?.startedAt ?? draft?.sharedAt],
    legal: neg?.collaboration?.startedAt
      ? [neg.collaboration.startedAt, neg.collaboration.completedAt]
      : [draft?.legal?.startedAt, draft?.legal?.completedAt],
    negotiation: [neg?.startedAt, neg?.completedAt ?? approval?.startedAt],
    approval: [approval?.startedAt, approval?.completedAt],
    signature: [latestPacket?.sentAt, latestPacket?.executionDate],
  };

  const facts: Record<JourneyKey, { done: boolean; started: boolean; detail: string; none?: string }> = {
    request: { done: !!request, started: !!request, detail: request ? `${request.id} · ${request.status}` : "", none: draft ? "Started directly as a draft" : "No request recorded" },
    draft: { done: !!draft && (!!draft.legal || draft.status === "Negotiation" || !!neg || !!approval), started: !!draft, detail: draft ? `v${draft.versions.length} · ${draft.status}` : "", none: "No draft recorded in Connect" },
    legal: { done: neg?.collaboration?.state === 'With Legal' ? false : draft?.legal?.status === "Validated" || !!neg?.collaboration && neg.collaboration.state === "Validated" || (!!approval && !!draft), started: !!draft?.legal || !!neg?.collaboration?.startedAt, detail: neg?.collaboration?.startedAt ? neg.collaboration.state : draft?.legal ? `${draft.legal.status} · v${draft.legal.version}` : draft ? "Not sent to Legal yet" : "", none: "No Legal review recorded" },
    negotiation: { done: !!neg && ["Agreed", "In approval", "Approved"].includes(neg.status), started: !!neg, detail: neg ? `Round ${neg.round} · ${neg.status}` : draft ? "Not sent to supplier yet" : "", none: "No negotiation recorded" },
    approval: { done: !!approval && ["Approved", "Ready for signature"].includes(approval.status) || packets.length > 0, started: !!approval || packets.length > 0, detail: approval ? `${approval.status} · v${approval.version}` : packets.length ? "Approved before signing" : "", none: "No approval recorded" },
    signature: { done: executed, started: packets.length > 0, detail: packets[0] ? packets[0].status : "", none: "" },
    closed: { done: !!i.closed, started: !!i.closed, detail: i.closed ? "Closed · payments settled" : "", none: "" },
    obligations: { done: obls.length > 0 && openObls.length === 0 || !!i.closed, started: obls.length > 0, detail: obls.length ? `${openObls.length} open of ${obls.length}` : executed ? "None registered yet" : "", none: "" },
  };

  // Steps before the furthest started step that have no record are "skipped" (handled outside Connect).
  const keys = ORDER.map(([k]) => k);
  const furthest = Math.max(-1, ...keys.map((k, n) => (facts[k].started || facts[k].done ? n : -1)), executed ? keys.indexOf("signature") : -1);
  let currentSet = false;
  return ORDER.map(([key, label], n) => {
    const f = facts[key];
    let state: JourneyState;
    if (f.done) state = "done";
    else if (!f.started && n < furthest) state = "skipped";
    else if (!currentSet) { state = "current"; currentSet = true; }
    else state = "todo";
    if (key === "obligations" && executed && !f.done && state === "todo") state = "current";
    const range = dates[key];
    const timing = range && i.asOf && state !== 'skipped' && (state !== 'todo' || f.started)
      ? journeyTiming(range[0], range[1], (i.slaTargets ?? DEFAULT_SLA)[key as SlaStep], i.asOf) : undefined;
    // Completed legacy steps without a completion date must not keep ageing.
    const measured = timing && (state !== 'done' || timing.completedAt) ? timing : undefined;
    return { key, label, state, detail: f.detail || (state === "skipped" ? f.none ?? "" : state === "todo" ? "Not started" : "Waiting to start"), ...(measured ? { timing: measured } : {}) };
  });
}

/** Ring colour represents active SLA health; its percentage remains earned completion. */
export function journeyTimingState(steps: JourneyStep[]): SlaState | undefined {
  const states = steps.filter(s => s.state !== 'done' && s.state !== 'skipped' && s.timing && !s.timing.completedAt).map(s => s.timing?.state);
  return states.includes('Breached') ? 'Breached' : states.includes('At risk') ? 'At risk' : states.includes('On track') ? 'On track' : undefined;
}

/** Shared contract SLA read model for Settings and journey chips. */
export function contractSlaItems(rows: { id: string; stage: Stage; title: string }[], input: Omit<JourneyInput, 'id' | 'stage'>): SlaItem[] {
  return rows.filter(r => r.stage !== 'Closed').flatMap(row => contractJourney({ ...input, id: row.id, stage: row.stage }).flatMap(s => {
    const t = s.timing;
    return !t || t.completedAt || s.state === 'done' || s.state === 'skipped' || s.key === 'request' ? [] : [{ id: `${row.id}-${s.key}`, contractId: row.id, step: s.key as SlaStep, label: s.label, title: row.title, since: t.startedAt, days: t.days, target: t.target, state: t.state }];
  }));
}

/** Share of journey steps finished; skipped steps count as done so imported contracts aren't penalised. */
export function journeyProgress(steps: JourneyStep[]): { done: number; total: number; pct: number } {
  const done = steps.filter(s => s.state === "done" || s.state === "skipped").length;
  return { done, total: steps.length, pct: steps.length ? Math.round((done / steps.length) * 100) : 0 };
}

const STATUS_WORD: Record<JourneyKey, string> = { request: "Requested", draft: "Drafting", legal: "In Legal", negotiation: "With supplier", approval: "In approval", signature: "Signing", obligations: "Live", closed: "Live" };
/** One status word per contract, taken from its current journey step. */
export function journeyStatus(steps: JourneyStep[]): string {
  if (steps.find(s => s.key === "closed")?.state === "done") return "Closed";
  const cur = steps.find(s => s.state === "current");
  return cur ? STATUS_WORD[cur.key] : "Live";
}

/** Earned marks derived only from real journey state. */
export function journeyBadges(steps: JourneyStep[], overdueObligations: number): string[] {
  const done = (k: JourneyKey) => steps.find(s => s.key === k)?.state === "done";
  const started = steps.find(s => s.key === "obligations")?.state !== "todo" && steps.find(s => s.key === "obligations")?.detail.includes("open of");
  return [
    done("legal") && "Legal cleared",
    done("negotiation") && "Supplier agreed",
    done("signature") && "Fully signed",
    started && overdueObligations === 0 && "Obligations on track",
    done("closed") && "Closed out cleanly",
  ].filter((b): b is string => !!b);
}
