import {
  BUYER_POLICY,
  CONTRACTS,
  DEMO_APPROVAL_RECORDS,
  DEMO_AS_OF,
  DEMO_OBLIGATIONS,
  DEMO_REQUESTS,
  DEMO_SIGNATURE_PACKETS,
  daysUntil,
  isExecuted,
  renewalNotice,
} from "@/data/contracts";
import { DEMO_PRICE_SHEETS } from "@/lib/price-sheets";

/* ---------- Vocabulary ---------- */
export const NOTIFICATION_KINDS = ["Approval", "Signature", "Obligation", "Renewal", "Request", "Price sheet", "Outline agreement", "System"] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export const NOTIFICATION_TARGETS = ["contract", "repository", "requests", "creation", "execution", "manage", "obligations", "renewals", "prices", "suppliers", "governance", "clauses", "outline", "notifications", "help"] as const;
export type RouteTarget = (typeof NOTIFICATION_TARGETS)[number];

export interface NotificationRecord {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  at: string;
  read: boolean;
  target: RouteTarget;
  contractId?: string;
  requestId?: string | undefined;
  taskId?: string;
  tone: "unfavorable" | "primary" | "favorable" | "neutral";
}

/* Illustrative buyer identity for this in-memory demo — there is no real account. */
export const DEMO_USER = {
  name: "L. Coelho",
  role: "Category manager",
  entity: "Connect Corporation (US)",
  email: "l.coelho@connect.example",
};

/* Fixed demo clock so the server render and the browser render always agree. */
export const NOTIFICATION_NOW = Date.parse(`${DEMO_AS_OF}T09:00:00Z`);
const hoursAgo = (h: number) => new Date(NOTIFICATION_NOW - h * 3_600_000).toISOString();

export function notificationTime(at: string, now = NOTIFICATION_NOW): string {
  const mins = Math.max(0, Math.round((now - Date.parse(at)) / 60_000));
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

/* ---------- Seed: derived from the same session records the modules show ---------- */
function seedNotifications(): NotificationRecord[] {
  const out: NotificationRecord[] = [];
  const push = (rec: Omit<NotificationRecord, "id" | "at" | "read"> & { at?: string; read?: boolean }) => {
    const seq = out.length + 1;
    out.push({ id: `NTF-${String(seq).padStart(3, "0")}`, at: hoursAgo(seq * 3), read: false, ...rec });
  };

  DEMO_APPROVAL_RECORDS.filter((a) => a.status === "In review")
    .slice(0, 2)
    .forEach((a) => {
      const waiting = a.reviewers.filter((r) => r.status === "Pending").map((r) => r.role);
      push({
        kind: "Approval",
        title: `Approval waiting · ${a.title}`,
        body: `${waiting.length ? waiting.join(" · ") : "All steps"} pending · version ${a.version} · ${a.supplier}`,
        target: "execution",
        contractId: a.id,
        tone: "primary",
      });
    });

  DEMO_OBLIGATIONS.filter((o) => o.status === "Overdue")
    .slice(0, 2)
    .forEach((o) =>
      push({
        kind: "Obligation",
        title: `Obligation overdue · ${o.detail}`,
        body: `${o.contract.title} · owner ${o.owner} · due ${o.due} · evidence ${o.evidence}`,
        target: "contract",
        contractId: o.contract.id,
        tone: "unfavorable",
      }),
    );

  DEMO_OBLIGATIONS.filter((o) => o.status === "Due soon")
    .slice(0, 1)
    .forEach((o) =>
      push({
        kind: "Obligation",
        title: `Evidence due soon · ${o.detail}`,
        body: `${o.contract.title} · due ${o.due} · ${o.clauseRef}`,
        target: "contract",
        contractId: o.contract.id,
        tone: "primary",
      }),
    );

  CONTRACTS.filter((c) => c.autoRenew && isExecuted(c) && renewalNotice(c).days >= 0 && renewalNotice(c).days <= BUYER_POLICY.renewalAlertDays)
    .slice(0, 2)
    .forEach((c) =>
      push({
        kind: "Renewal",
        title: `Notice deadline · ${c.title}`,
        body: `${renewalNotice(c).days} days left to act · notice by ${renewalNotice(c).date} · auto-renewal on`,
        target: "renewals",
        contractId: c.id,
        tone: "unfavorable",
      }),
    );

  DEMO_SIGNATURE_PACKETS.filter((p) => p.status === "Awaiting signatures")
    .slice(0, 2)
    .forEach((p) => {
      const pending = p.signers.filter((s) => s.status !== "Signed").map((s) => `${s.name} (${s.side})`);
      push({
        kind: "Signature",
        title: `Signature pending · ${p.title}`,
        body: `${pending.length ? pending.join(" · ") : "Signers"} still to sign · sent ${p.sentAt ?? "—"}`,
        target: "execution",
        contractId: p.contractId,
        tone: "primary",
      });
    });

  DEMO_REQUESTS.filter((r) => r.status === "New" || r.status === "Triage")
    .slice(0, 2)
    .forEach((r) =>
      push({
        kind: "Request",
        title: `Intake to triage · ${r.title}`,
        body: `${r.requester} · ${r.supplier} · USD ${r.value || "0"} · owner ${r.owner}`,
        target: "requests",
        tone: "primary",
      }),
    );

  DEMO_PRICE_SHEETS.filter((s) => daysUntil(s.dueDate) >= 0 && daysUntil(s.dueDate) <= 60)
    .slice(0, 1)
    .forEach((s) =>
      push({
        kind: "Price sheet",
        title: `Price Sheet validity ending · ${s.title}`,
        body: `Materials under ${s.contractId} priced only until ${s.dueDate}`,
        target: "prices",
        contractId: s.contractId,
        tone: "primary",
      }),
    );

  push({
    kind: "System",
    title: "Repository indexed",
    body: "40 seeded agreements plus drafts, approvals and signature copies are searchable.",
    target: "repository",
    at: hoursAgo(26),
    read: true,
    tone: "neutral",
  });
  push({
    kind: "System",
    title: "Demo session started",
    body: "This prototype keeps every change in memory only; nothing is written to a database.",
    target: "help",
    at: hoursAgo(30),
    read: true,
    tone: "neutral",
  });

  return out.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export const DEMO_NOTIFICATIONS: NotificationRecord[] = seedNotifications();

/* ---------- Transitions and read models ---------- */
export const markNotificationRead = (list: NotificationRecord[], id: string, read = true): NotificationRecord[] =>
  list.map((n) => (n.id === id ? { ...n, read } : n));

export const markAllNotificationsRead = (list: NotificationRecord[]): NotificationRecord[] =>
  list.map((n) => (n.read ? n : { ...n, read: true }));

export const unreadCount = (list: NotificationRecord[]) => list.filter((n) => !n.read).length;

export const bellNotifications = (list: NotificationRecord[], prefs: NotificationKind[]) =>
  list.filter((n) => prefs.includes(n.kind));

export interface NotificationFilter {
  kind: NotificationKind | "All";
  unreadOnly: boolean;
  query: string;
}

export function filterNotifications(list: NotificationRecord[], filter: NotificationFilter): NotificationRecord[] {
  const q = filter.query.trim().toLowerCase();
  return list.filter(
    (n) =>
      (filter.kind === "All" || n.kind === filter.kind) &&
      (!filter.unreadOnly || !n.read) &&
      (!q || `${n.title} ${n.body} ${n.contractId ?? ""}`.toLowerCase().includes(q)),
  );
}

export function notificationSummary(list: NotificationRecord[]) {
  const week = NOTIFICATION_NOW - 7 * 86_400_000;
  return {
    total: list.length,
    unread: unreadCount(list),
    needsAction: list.filter((n) => !n.read && n.tone === "unfavorable").length,
    thisWeek: list.filter((n) => Date.parse(n.at) >= week).length,
  };
}

export const NOTIFICATION_PREFERENCES: { kind: NotificationKind; label: string; note: string }[] = [
  { kind: "Approval", label: "Approval waiting", note: "A reviewer step is pending on a document you own." },
  { kind: "Signature", label: "Signature pending", note: "A signer has not returned an approved packet." },
  { kind: "Obligation", label: "Obligations", note: "Evidence is due, due soon or overdue." },
  { kind: "Renewal", label: "Renewal notices", note: `Auto-renewal notice inside ${BUYER_POLICY.renewalAlertDays} days.` },
  { kind: "Request", label: "Intake requests", note: "A requester demand or recurring need needs triage." },
  { kind: "Price sheet", label: "Price Sheets", note: "A sheet's material prices are close to their validity end." },
  { kind: "Outline agreement", label: "Outline agreements", note: "No contract above 1.5M, 90% consumed, or a new purchase order." },
  { kind: "System", label: "System", note: "Indexing and demo session notices." },
];
