import { usePersona } from "@/components/connect/PersonaContext";
import { rowsForPersona, supplierSharedContracts, SUPPLIER_ORG } from "@/lib/personas";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, CalendarDays, CalendarRange, ChevronDown, ChevronLeft, ChevronRight, Download, FileText, Kanban, LayoutGrid, Search, RotateCcw, Table2 } from "lucide-react";
import { PageHeader, Pill } from "@/components/connect/primitives";
import { DataTable, type TableViewMode } from "@/components/connect/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  fmtMoney,
  repositoryRows,
  newRepositoryState,
  daysUntil,
  CATEGORIES,
  SUBCATEGORIES,
  type ApprovalRecord,
  type AuthoringDraft,
  type RepositoryRow,
  type SignaturePacket,
} from "@/data/contracts";
import { canAct } from "@/lib/personas";
import { useRequests } from "@/components/connect/RequestContext";
import { waitingForRow } from "@/components/connect/WaitingOn";
import { RepositoryPreview } from "@/components/connect/workspaces/RepositoryPreview";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TreeMultiSelect, type TreeSelectGroup } from "@/components/connect/TreeMultiSelect";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
const columns = [
  "type",
  "start",
  "end",
  "actualPaymentTerm",
  "value",
  "owner",
  "legalEntity",
  "businessUnit",
  "version",
  "tags",
  "auctioned",
  "savings",
  "savingsBU",
  "savingsLBB",
  "inConterms",
  "termType",
  "paymentTermImprovement",
  "paymentRun",
  "volumeCommitment",
  "awardJustification",
  "comments",
] as const;
type Column = (typeof columns)[number];
const labels: Record<Column, string> = {
  type: "Contract Type",
  start: "Start Date",
  end: "End Date",
  actualPaymentTerm: "Actual Payment Term",
  value: "Committed USD",
  owner: "Owner",
  legalEntity: "Contract Entity",
  businessUnit: "Business unit",
  version: "Version",
  tags: "Tags",
  auctioned: "Auctioned",
  savings: "Savings",
  savingsBU: "Savings vs. BU",
  savingsLBB: "Savings vs. LBB",
  inConterms: "In Conterms",
  termType: "Term Type",
  paymentTermImprovement: "Payment Term Improvement",
  paymentRun: "Payment Run",
  volumeCommitment: "Volume Commitment",
  awardJustification: "Award Justification",
  comments: "Comments",
};
const defaults: Column[] = ["start", "end", "actualPaymentTerm", "value"];
const VIEWED_KEY = "connect-contracts:repository:last-viewed:v1";
type Ordering = "viewed" | "changed" | "expiring" | "value" | "supplier";
type RepositoryView = "table" | "board" | "timeline" | "calendar" | "gallery";
type BoardGrouping = "progress" | "owner" | "supplier" | "type";
type DateScale = "months" | "weeks";
type DateProperty = "end" | "start";
type WorkflowStatus = "On Draft" | "On DAG" | "On Signature" | "Active" | "Expired";
const BOARD_STATUSES: WorkflowStatus[] = ["On Draft", "On DAG", "On Signature", "Active", "Expired"];
function workflowStatusFor(row: Pick<RepositoryRow, "stage" | "end">): WorkflowStatus {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const end = row.end ? new Date(`${row.end}T00:00:00`) : null;
  if (row.stage === "Expired" || row.stage === "Terminated" || row.stage === "Closed" || Boolean(end && end < today)) return "Expired";
  if (row.stage === "Approval") return "On DAG";
  if (row.stage === "Signature") return "On Signature";
  if (row.stage === "Active" || row.stage === "Renewal") return "Active";
  return "On Draft";
}

function RepositoryProgressCell({ row, draft, approval, packet, canRenew, supplierReviewComplete }: {
  row: RepositoryRow;
  draft: AuthoringDraft | undefined;
  approval: ApprovalRecord | undefined;
  packet: SignaturePacket | undefined;
  canRenew: boolean;
  supplierReviewComplete: boolean;
}) {
  const Dot = ({ tone, label }: { tone: "done" | "current" | "future" | "returned"; label: string }) => <Tooltip>
    <TooltipTrigger asChild><button type="button" aria-label={label} className="grid size-5 shrink-0 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><span aria-hidden className={`size-2.5 rounded-full ${tone === "done" ? "bg-favorable" : tone === "current" ? "bg-primary" : tone === "returned" ? "bg-destructive" : "bg-muted-foreground/35"}`} /></button></TooltipTrigger>
    <TooltipContent className="max-w-64"><p>{label}</p></TooltipContent>
  </Tooltip>;
  const actualStatus = workflowStatusFor(row);
  const pillTone = actualStatus === "Active" ? "favorable" : actualStatus === "Expired" ? "unfavorable" : actualStatus === "On DAG" ? "primary" : "neutral";
  if (actualStatus === "Active") return <Pill tone="favorable">Active</Pill>;
  if (actualStatus === "Expired") return <div className="min-w-28"><Pill tone="unfavorable">Expired</Pill>{canRenew && <div className="mt-1 flex gap-2 text-[11px]"><Link to="/renewals" search={{ contractId: row.id }} className="text-primary hover:underline">Renew</Link><Link to="/close-out/$id" params={{ id: row.id }} className="text-muted-foreground hover:text-foreground hover:underline">Terminate</Link></div>}</div>;
  let steps: { name: string; detail: string; complete: boolean; returned?: boolean }[] = [];
  if (actualStatus === "On Draft") {
    const terms = draft ?? row.contract;
    const basicsComplete = Boolean((draft?.title ?? row.title).trim() && (draft?.supplier ?? row.supplier).trim() && (draft?.entity ?? row.legalEntity).trim() && (draft?.templateId ?? row.type).trim());
    const commercialComplete = Boolean(terms?.start && terms.end && (draft ? Number(draft.value) >= 0 : row.value >= 0) && (draft ? draft.law.trim() && draft.paymentDays.trim() : row.contract?.law && row.contract.paymentTerms));
    const clausesComplete = draft ? Boolean(draft.scope.trim() && draft.clauses.length && draft.clauses.every((clause) => clause.text.trim())) : Boolean(row.contract);
    const supplierReviewInProgress = draft?.status === "Negotiation";
    const preReviewComplete = Boolean(draft?.legal?.status === "Validated" && draft.legal.version === draft.versions.length || supplierReviewComplete);
    const preReviewDetail = draft?.legal?.status === "Changes proposed" ? `Legal requested changes: ${draft.legal.note || "review the comments before DAG."}` : draft?.legal?.status === "In review" ? "Legal is reviewing this draft." : supplierReviewInProgress && !supplierReviewComplete ? "Supplier pre-review is in progress." : preReviewComplete ? "A Legal or supplier pre-review is recorded." : "Optional: request a Legal or supplier pre-review before DAG.";
    steps = [
      { name: "Basic information", detail: basicsComplete ? "Contract, supplier and entity are set." : "Add the contract name, supplier and legal entity.", complete: basicsComplete },
      { name: "Commercial terms", detail: commercialComplete ? "Value, dates and payment terms are set." : "Complete the value, term dates and payment terms.", complete: commercialComplete },
      { name: "Clauses & scope", detail: clausesComplete ? "Scope and contract clauses are ready." : "Add the scope and complete the clauses.", complete: clausesComplete },
      { name: "Pre-review", detail: preReviewDetail, complete: preReviewComplete },
    ];
  } else if (actualStatus === "On DAG") {
    const reviewers = approval?.reviewers ?? [];
    if (reviewers.length) {
      steps = reviewers.map((reviewer) => {
        const returnedEvent = approval?.status === "Changes requested" ? approval.events.find((event) => event.action === "Changes requested" && event.who === reviewer.who) : undefined;
        const state = reviewer.status === "Approved" ? "Approved" : returnedEvent ? "Changes requested" : "Pending";
        return { name: `${reviewer.role} · ${reviewer.who}`, detail: returnedEvent ? `Changes requested · ${returnedEvent.note}` : reviewer.note || state, complete: state === "Approved", returned: state === "Changes requested" };
      });
    }
  } else if (actualStatus === "On Signature") {
    const signers = packet?.signers ?? approval?.signers.map((signer) => ({ ...signer, status: "Pending" as const, signedAt: null })) ?? [];
    steps = signers.map((signer) => ({ name: `${signer.side} signer · ${signer.name}`, detail: signer.status === "Signed" ? `Signed${signer.signedAt ? ` on ${signer.signedAt}` : ""}` : signer.status === "Declined" ? "Signature declined." : signer.status === "Viewed" ? "Document viewed; signature pending." : "Signature pending.", complete: signer.status === "Signed", returned: signer.status === "Declined" }));
  }
  const firstIncomplete = steps.findIndex((step) => !step.complete && !step.returned);
  return <TooltipProvider delayDuration={180}><div className="flex min-w-28 flex-col items-start gap-1">
    <Pill tone={pillTone}>{actualStatus}</Pill>
    {steps.length > 0 && <div className="flex -ml-1 items-center" aria-label={`${steps.filter((step) => step.complete).length} of ${steps.length} steps complete`}>
      {steps.map((step, index) => <Dot key={`${step.name}-${index}`} tone={step.complete ? "done" : step.returned ? "returned" : firstIncomplete === index ? "current" : "future"} label={`${step.name}: ${step.detail}`} />)}
    </div>}
  </div></TooltipProvider>;
}
const CATEGORY_GROUPS: TreeSelectGroup[] = CATEGORIES.map((category) => ({
  id: category,
  label: category,
  items: (SUBCATEGORIES[category] ?? []).map((subcategory) => ({ id: subcategory, label: subcategory })),
}));
const ZONES = ["SAZ", "NAZ", "MAZ", "APAC", "AFR", "EUR"] as const;
const ZONE_BY_COUNTRY: Record<string, (typeof ZONES)[number]> = {
  Brazil: "SAZ",
  "United States": "NAZ",
  Germany: "EUR",
};
const xml = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
function excelFile(files: { name: string; content: string }[]) {
  const encoder = new TextEncoder();
  const crc32 = (bytes: Uint8Array) => { let crc = -1; for (const byte of bytes) { crc ^= byte; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0); } return (crc ^ -1) >>> 0; };
  const chunks: Uint8Array[] = []; const central: Uint8Array[] = []; let offset = 0;
  const u16 = (n: number) => [n & 255, (n >>> 8) & 255]; const u32 = (n: number) => [...u16(n), ...u16(n >>> 16)];
  for (const file of files) {
    const name = encoder.encode(file.name), data = encoder.encode(file.content), crc = crc32(data);
    const local = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...name, ...data]);
    const directory = new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...name]);
    chunks.push(local); central.push(directory); offset += local.length;
  }
  const directorySize = central.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(directorySize), ...u32(offset), ...u16(0)]);
  return new Blob([...chunks, ...central, end], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
export function RepositoryWorkspace() {
  const ctx = useRequests(); const { drafts, approvals, signaturePackets, negotiations, repositoryRecords } = ctx;
  const [quick, setQuick] = useState<"All" | "Owned" | "Expired" | "Approval" | "Signature">("All"); const { persona } = usePersona();
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [repositoryView, setRepositoryView] = useState<RepositoryView>("table");
  const [boardGrouping, setBoardGrouping] = useState<BoardGrouping>("progress");
  const [dateScale, setDateScale] = useState<DateScale>("months");
  const [dateProperty, setDateProperty] = useState<DateProperty>("end");
  const [calendarCursor, setCalendarCursor] = useState(() => new Date());
  const [ordering, setOrdering] = useState<Ordering>("viewed");
  const [viewedIds, setViewedIds] = useState<string[]>(() => {
    try { const saved = localStorage.getItem(VIEWED_KEY); return saved ? JSON.parse(saved) as string[] : []; } catch { return []; }
  });
  const [query, setQuery] = useState("");
  const [categorySelection, setCategorySelection] = useState<string[]>([]);
  const [zoneSelection, setZoneSelection] = useState<string[]>([]);
  const allRows = repositoryRows(drafts, approvals, signaturePackets, negotiations, repositoryRecords);
  const rows = (persona === "Supplier" ? supplierSharedContracts(allRows) : rowsForPersona(persona, allRows)).map((row) => {
    const record = repositoryRecords.find((r) => r.id === row.id) ?? newRepositoryState(row);
    return {
      ...row,
      actualPaymentTerm: row.draft ? Number(row.draft.paymentDays) || null : row.contract?.paymentTerms ?? null,
      category: row.contract?.category ?? "",
      subcategory: row.contract?.subcategory ?? "",
      auctioned: "Not set",
      savings: null as number | null,
      savingsBU: null as number | null,
      savingsLBB: null as number | null,
      inConterms: "Not set",
      termType: "Not set",
      paymentTermImprovement: null as number | null,
      paymentRun: "Not set",
      volumeCommitment: "Not set",
      awardJustification: "Not set",
      comments: record.notes || "Not set",
      workflowStatus: workflowStatusFor(row),
      country: /Brasil/i.test(row.legalEntity) ? "Brazil" : /Europe/i.test(row.legalEntity) ? "Germany" : /\(US\)/i.test(row.legalEntity) ? "United States" : "",
      zone: ZONE_BY_COUNTRY[/Brasil/i.test(row.legalEntity) ? "Brazil" : /Europe/i.test(row.legalEntity) ? "Germany" : /\(US\)/i.test(row.legalEntity) ? "United States" : ""] ?? "",
      owner: record.owner,
      businessUnit: record.businessUnit,
      tags: record.tags,
      archived: record.archived,
      notes: record.notes,
      waiting: waitingForRow(row, ctx),
      fileNames: record.files.flatMap((f) => f.revisions.map((v) => v.name)).join(" "),
    };
  });
  const geographyGroups: TreeSelectGroup[] = ZONES.map((zoneId) => ({
    id: zoneId,
    label: zoneId,
    items: [...new Set(rows.filter((row) => row.zone === zoneId && row.country).map((row) => row.country))]
      .sort((a, b) => a.localeCompare(b))
      .map((countryName) => ({ id: countryName, label: countryName })),
  }));
  const filtered = rows
    .filter(
      (c) =>
        (quick === "All" || (quick === "Approval" ? c.workflowStatus === "On DAG" : quick === "Signature" ? c.workflowStatus === "On Signature" : quick === "Owned" ? c.owner === "L. Coelho" : quick === "Expired" ? c.workflowStatus === "Expired" : true)) &&
        (!categorySelection.length || categorySelection.includes(`group:${c.category}`) || categorySelection.includes(`item:${c.category}:${c.subcategory}`)) &&
        (!zoneSelection.length || zoneSelection.includes(`group:${c.zone}`) || zoneSelection.includes(`item:${c.zone}:${c.country}`)) &&
        `${c.id} ${c.title} ${c.supplier} ${c.legalEntity} ${c.contract?.purchaseOrder ?? ""} ${c.contract?.sourcingEvent ?? ""} ${c.tags} ${c.notes} ${c.fileNames} ${c.draft?.clauses.map((v) => v.text).join(" ") ?? ""} ${c.contract?.law ?? ""} ${c.contract?.liabilityCap ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
  const orderedFiltered = [...filtered].sort((a, b) => {
    if (ordering === "viewed") {
      const aIndex = viewedIds.indexOf(a.id); const bIndex = viewedIds.indexOf(b.id);
      return aIndex >= 0 && bIndex >= 0 ? aIndex - bIndex : aIndex >= 0 ? -1 : bIndex >= 0 ? 1 : 0;
    }
    if (ordering === "changed") return b.version - a.version;
    if (ordering === "expiring") return (a.end || "9999").localeCompare(b.end || "9999");
    if (ordering === "value") return b.value - a.value;
    return a.supplier.localeCompare(b.supplier, undefined, { numeric: true });
  });
  const openPreview = (id: string) => {
    setPreviewId(id);
    setViewedIds(previous => {
      const next = [id, ...previous.filter(value => value !== id)].slice(0, 100);
      try { localStorage.setItem(VIEWED_KEY, JSON.stringify(next)); } catch { /* Keep this visit in memory if browser storage is unavailable. */ }
      return next;
    });
  };
  type Row = (typeof rows)[number];
  const viewModes: TableViewMode[] = [
    { id: "table", label: "Table", icon: <Table2 /> },
    { id: "board", label: "Board", icon: <Kanban /> },
    { id: "timeline", label: "Timeline", icon: <CalendarRange /> },
    { id: "calendar", label: "Calendar", icon: <CalendarDays /> },
    { id: "gallery", label: "Gallery", icon: <LayoutGrid /> },
  ];
  const viewSettings = repositoryView === "board" ? <div>
    <p className="mb-2 text-sm font-semibold">Board settings</p>
    <label className="mb-1 block text-xs text-muted-foreground" htmlFor="board-grouping">Group cards by</label>
    <select id="board-grouping" className="h-9 w-full rounded-sm border bg-background px-2 text-sm" value={boardGrouping} onChange={(event) => setBoardGrouping(event.target.value as BoardGrouping)}>
      <option value="progress">Progress</option><option value="owner">Owner</option><option value="supplier">Supplier</option><option value="type">Contract type</option>
    </select>
  </div> : repositoryView === "timeline" || repositoryView === "calendar" ? <div className="space-y-3">
    <p className="text-sm font-semibold">{repositoryView === "calendar" ? "Calendar settings" : "Timeline settings"}</p>
    <label className="block text-xs text-muted-foreground" htmlFor="view-date-property">Date property</label>
    <select id="view-date-property" className="-mt-2 h-9 w-full rounded-sm border bg-background px-2 text-sm" value={dateProperty} onChange={(event) => setDateProperty(event.target.value as DateProperty)}>
      <option value="end">Expiring date</option><option value="start">Start date</option>
    </select>
    <label className="block text-xs text-muted-foreground" htmlFor="view-date-scale">Time scale</label>
    <select id="view-date-scale" className="-mt-2 h-9 w-full rounded-sm border bg-background px-2 text-sm" value={dateScale} onChange={(event) => setDateScale(event.target.value as DateScale)}>
      <option value="months">Months</option><option value="weeks">Weeks</option>
    </select>
  </div> : undefined;
  const getDate = (row: Row) => {
    const value = row[dateProperty];
    return value ? new Date(`${value}T00:00:00`) : null;
  };
  const formatShortDate = (value: string) => value ? new Date(`${value}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "No date set";
  const openRecord = (row: Row) => openPreview(row.id);
  const recordCard = (row: Row) => <button key={row.id} type="button" onClick={() => openRecord(row)} className="w-full rounded-sm border bg-card p-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <span className="block text-[10px] font-semibold tracking-wide text-muted-foreground">{row.id}</span>
    <span className="block truncate text-sm font-medium">{row.title}</span>
    <span className="mt-1 block truncate text-xs text-muted-foreground">{row.supplier}</span>
    <span className="mt-3 flex items-center justify-between gap-2"><Pill tone={row.workflowStatus === "Active" ? "favorable" : row.workflowStatus === "Expired" ? "unfavorable" : row.workflowStatus === "On DAG" ? "primary" : "neutral"}>{row.workflowStatus}</Pill><span className="text-xs tabular-nums text-muted-foreground">{fmtMoney(row.value)}</span></span>
    <span className="mt-2 block text-xs text-muted-foreground">Expires {formatShortDate(row.end)}</span>
  </button>;
  const boardKey = (row: Row) => ({ progress: row.workflowStatus, owner: row.owner || "Unassigned", supplier: row.supplier || "Unknown supplier", type: row.type || "Other" })[boardGrouping];
  const boardColor = (group: string) => group === "Active" ? "border-favorable/30 bg-favorable-soft/40" : group === "Expired" ? "border-destructive/25 bg-destructive/5" : group === "On Signature" ? "border-accent-foreground/15 bg-accent/60" : group === "On DAG" ? "border-primary/35 bg-primary-soft/45" : group === "On Draft" ? "border-primary/20 bg-primary-soft/25" : "border-border bg-muted/40";
  const customBody = repositoryView === "table" ? undefined : repositoryView === "board" ? <div className="overflow-x-auto pb-2">
    {orderedFiltered.length ? <div className="grid min-w-max auto-cols-[minmax(15rem,18rem)] grid-flow-col gap-3">
      {[...new Set(orderedFiltered.map(boardKey))].sort((a, b) => boardGrouping === "progress" ? BOARD_STATUSES.indexOf(a as WorkflowStatus) - BOARD_STATUSES.indexOf(b as WorkflowStatus) : a.localeCompare(b)).map((group) => {
        const items = orderedFiltered.filter((row) => boardKey(row) === group);
        return <section key={group} className={`min-w-0 rounded-sm border p-2.5 ${boardColor(group)}`}>
          <div className="mb-2 flex items-center justify-between gap-2 px-1"><h3 className="truncate text-sm font-semibold">{group}</h3><span className="rounded-full bg-background/80 px-2 py-0.5 text-xs tabular-nums text-foreground">{items.length}</span></div>
          <div className="space-y-2">{items.map(recordCard)}</div>
        </section>;
      })}
    </div> : <p className="rounded-sm border bg-card p-10 text-center text-sm text-muted-foreground">No contracts match this view.</p>}
  </div> : repositoryView === "timeline" ? (() => {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const start = new Date(now);
    if (dateScale === "months") start.setDate(1); else start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const buckets = Array.from({ length: 12 }, (_, index) => {
      const from = new Date(start);
      if (dateScale === "months") from.setMonth(from.getMonth() + index); else from.setDate(from.getDate() + index * 7);
      const to = new Date(from);
      if (dateScale === "months") to.setMonth(to.getMonth() + 1); else to.setDate(to.getDate() + 7);
      return { from, to, label: dateScale === "months" ? from.toLocaleDateString("en-US", { month: "short", year: "numeric" }) : `${from.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${new Date(to.getTime() - 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` };
    });
    const groups = [
      { label: "Earlier", items: orderedFiltered.filter((row) => { const date = getDate(row); return date && date < buckets[0]!.from; }) },
      ...buckets.map((bucket) => ({ label: bucket.label, items: orderedFiltered.filter((row) => { const date = getDate(row); return date && date >= bucket.from && date < bucket.to; }) })),
      { label: "Later", items: orderedFiltered.filter((row) => { const date = getDate(row); return date && date >= buckets[buckets.length - 1]!.to; }) },
      { label: "No date", items: orderedFiltered.filter((row) => !getDate(row)) },
    ].filter((group) => group.items.length > 0);
    return <div className="overflow-x-auto pb-2"><div className="grid min-w-max auto-cols-[minmax(13rem,16rem)] grid-flow-col gap-3">
      {groups.map((group) => <section key={group.label} className="min-w-0 rounded-sm border bg-card p-2.5"><h3 className="mb-2 px-1 text-sm font-semibold">{group.label}</h3><div className="space-y-2">{group.items.map(recordCard)}</div></section>)}
      {!groups.length && <p className="rounded-sm border bg-card p-10 text-center text-sm text-muted-foreground">No contracts match this view.</p>}
    </div></div>;
  })() : repositoryView === "calendar" ? (() => {
    const weekStart = (date: Date) => { const value = new Date(date); value.setDate(value.getDate() - ((value.getDay() + 6) % 7)); value.setHours(0, 0, 0, 0); return value; };
    const firstDay = dateScale === "weeks" ? weekStart(calendarCursor) : weekStart(new Date(calendarCursor.getFullYear(), calendarCursor.getMonth(), 1));
    const days = dateScale === "weeks" ? 7 : 42;
    const cells = Array.from({ length: days }, (_, index) => { const date = new Date(firstDay); date.setDate(date.getDate() + index); return date; });
    const title = dateScale === "months" ? calendarCursor.toLocaleDateString("en-US", { month: "long", year: "numeric" }) : `${cells[0]!.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${cells[6]!.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
    return <div className="overflow-x-auto rounded-sm border bg-card p-3">
      <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{title}</h3><div className="flex gap-1"><Button type="button" variant="outline" size="icon" aria-label="Previous period" onClick={() => setCalendarCursor((previous) => { const next = new Date(previous); if (dateScale === "months") { next.setDate(1); next.setMonth(next.getMonth() - 1); } else next.setDate(next.getDate() - 7); return next; })}><ChevronLeft className="size-4" /></Button><Button type="button" variant="outline" size="icon" aria-label="Next period" onClick={() => setCalendarCursor((previous) => { const next = new Date(previous); if (dateScale === "months") { next.setDate(1); next.setMonth(next.getMonth() + 1); } else next.setDate(next.getDate() + 7); return next; })}><ChevronRight className="size-4" /></Button></div></div>
      <div className="grid min-w-[42rem] grid-cols-7 border-l border-t">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <div key={day} className="border-b border-r bg-muted/40 px-2 py-1.5 text-xs font-medium text-muted-foreground">{day}</div>)}
        {cells.map((date) => { const isCurrentMonth = date.getMonth() === calendarCursor.getMonth(); const items = orderedFiltered.filter((row) => { const value = getDate(row); return value && value.toDateString() === date.toDateString(); }); return <div key={date.toISOString()} className={`min-h-24 border-b border-r p-1.5 ${dateScale === "months" && !isCurrentMonth ? "bg-muted/20 text-muted-foreground" : ""}`}><span className="text-xs tabular-nums">{date.getDate()}</span><div className="mt-1 space-y-1">{items.map((row) => <button key={row.id} type="button" onClick={() => openRecord(row)} className={`block w-full truncate rounded-sm px-1.5 py-1 text-left text-[11px] text-foreground hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring ${row.workflowStatus === "Active" ? "bg-favorable-soft" : row.workflowStatus === "Expired" ? "bg-destructive/10" : "bg-primary-soft"}`} title={`${row.id} · ${row.title} · ${row.workflowStatus}`}>{row.title}</button>)}</div></div>; })}
      </div>
    </div>;
  })() : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{orderedFiltered.length ? orderedFiltered.map((row) => <button key={row.id} type="button" onClick={() => openRecord(row)} className="group overflow-hidden rounded-md border bg-card text-left transition-colors hover:border-primary/30 hover:bg-primary-soft/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <div className="flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5"><span className="grid size-9 shrink-0 place-items-center rounded-sm bg-primary-soft text-primary"><FileText className="size-4" /></span><span className="truncate text-xs font-medium text-muted-foreground">{row.category || row.type} <span className="px-1 text-border">/</span> {row.subcategory || row.type}</span></div>
      <Pill tone={row.workflowStatus === "Active" ? "favorable" : row.workflowStatus === "Expired" ? "unfavorable" : row.workflowStatus === "On DAG" ? "primary" : "neutral"}>{row.workflowStatus}</Pill>
    </div>
    <div className="p-4">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><span className="text-[11px] font-semibold tracking-wide text-muted-foreground">CW NUMBER · {row.id}</span><h3 className="mt-1 line-clamp-2 min-h-10 text-base font-semibold leading-5 group-hover:text-primary">{row.title}</h3></div><span className="mt-1 shrink-0 text-xs font-semibold tabular-nums">{fmtMoney(row.value)}</span></div>
      <div className="mt-4 flex min-w-0 items-center gap-2 border-t pt-3"><Building2 className="size-4 shrink-0 text-muted-foreground" /><span className="truncate text-sm">{row.supplier}</span></div>
      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>{row.owner || "Unassigned"}</span><span className="tabular-nums">Expires {formatShortDate(row.end)}</span></div>
    </div>
  </button>) : <p className="rounded-sm border bg-card p-10 text-center text-sm text-muted-foreground sm:col-span-2 xl:col-span-3">No contracts match this view.</p>}</div>;
  const selected = defaults;
  function exportExcel() {
    const data = [["CW Number", "Contract Name", "Supplier", ...selected.map((c) => labels[c])], ...filtered.map((r) => [r.id, r.title, r.supplier, ...selected.map((c) => r[c] ?? "")])];
    const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${data.map((row, ri) => `<row r="${ri + 1}">${row.map((value, ci) => { const ref = `${String.fromCharCode(65 + ci)}${ri + 1}`; return typeof value === "number" ? `<c r="${ref}"><v>${value}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`; }).join("")}</row>`).join("")}</sheetData></worksheet>`;
    const file = excelFile([
      { name: "[Content_Types].xml", content: `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>` },
      { name: "_rels/.rels", content: `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
      { name: "xl/workbook.xml", content: `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Contracts" sheetId="1" r:id="rId1"/></sheets></workbook>` },
      { name: "xl/_rels/workbook.xml.rels", content: `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>` },
      { name: "xl/worksheets/sheet1.xml", content: sheet },
    ]);
    const url = URL.createObjectURL(file); const a = document.createElement("a"); a.href = url; a.download = "connect-contracts.xlsx"; a.click(); URL.revokeObjectURL(url);
  }
  return (
    <>
      <PageHeader
        eyebrow={persona === "Supplier" ? `Contracts · ${SUPPLIER_ORG}` : undefined}
        title={persona === "Supplier" ? "My contracts" : "Contracts"}
        description="All your contracts, together in one place."
        right={
          <div className="flex flex-wrap gap-2">
            {canAct(persona, "draft.edit") && <Button asChild><Link to="/contract-creation">Create contract</Link></Button>}
            <Button variant="outline" onClick={exportExcel}>
              <Download className="size-4" />
              Export Excel
            </Button>
          </div>
        }
      />
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Quick filters">
        {([["All", "All"], ["Owned", "Owned by me"], ["Approval", "On DAG"], ["Signature", "On Signature"], ["Expired", "Expired"]] as const).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={quick === k} onClick={() => setQuick(k)} className={`rounded-full border px-3 py-1 text-xs font-medium ${quick === k ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}>{l}</button>
        ))}
        {(quick === "Approval" || quick === "Signature") && persona !== "Supplier" && <Link to="/approvals-signature" className="ml-auto text-xs font-medium text-primary hover:underline">Open approve & sign workspace →</Link>}
        <Popover><PopoverTrigger asChild><Button type="button" variant="ghost" size="sm" className="ml-auto"><span className="text-muted-foreground">Order:</span> {({ viewed: "Recently viewed", changed: "Recently changed", expiring: "Expiring soon", value: "Highest value", supplier: "Supplier A–Z" } as const)[ordering]}<ChevronDown className="size-3.5" /></Button></PopoverTrigger>
          <PopoverContent align="end" className="w-56 p-1"><p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Order contracts by</p>{([
            ["viewed", "Recently viewed"], ["changed", "Recently changed · version"], ["expiring", "Expiring soon"], ["value", "Highest value"], ["supplier", "Supplier A–Z"],
          ] as const).map(([key, label]) => <button key={key} type="button" aria-pressed={ordering === key} onClick={() => setOrdering(key)} className={`block w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted ${ordering === key ? "bg-muted font-medium" : ""}`}>{label}</button>)}</PopoverContent>
        </Popover>
      </div>
      <div className={previewId ? "grid min-w-0 items-start gap-3 grid-cols-[minmax(0,1fr)_minmax(320px,43%)] max-[680px]:grid-cols-1" : "min-w-0"}>
      <DataTable tableId="repository-procurement-columns-v1" rows={orderedFiltered} rowKey={(c) => c.id} pageSize={15} enableHeaderFilters hideTableMeta viewModes={viewModes} activeViewMode={repositoryView} onViewModeChange={(mode) => setRepositoryView(mode as RepositoryView)} viewSettings={viewSettings} customBody={customBody} toolbar={(columnCustomizer) => <div className="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(15rem,1.4fr)_auto]">
        <TreeMultiSelect label="Category & subcategory" emptyLabel="All categories" groups={CATEGORY_GROUPS} value={categorySelection} onApply={setCategorySelection} />
        <TreeMultiSelect label="Zone & country" emptyLabel="All zones" groups={geographyGroups} value={zoneSelection} onApply={setZoneSelection} emptyGroupText="No countries in current contracts" />
        <div className="relative min-w-0 sm:col-span-2 xl:col-span-1">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input aria-label="Search repository" placeholder="Search contracts, terms, tags or files" className="h-11 pl-9" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className="flex items-center justify-end gap-1 sm:col-span-2 xl:col-span-1">
          {(query || categorySelection.length > 0 || zoneSelection.length > 0) && <Button type="button" variant="ghost" size="icon" aria-label="Reset filters" title="Reset filters" onClick={() => { setQuery(""); setCategorySelection([]); setZoneSelection([]); }}><RotateCcw className="size-4" /></Button>}
          {columnCustomizer}
        </div>
      </div>} sortResetKey={ordering} onRowClick={(c) => openPreview(c.id)} onRowOpen={(c) => openPreview(c.id)} rowClassName={(c) => previewId === c.id ? "bg-accent/40" : "hover:bg-muted/40"} columns={[
        { id: "cwNumber", header: "CW Number", locked: true, className: "whitespace-nowrap font-medium tabular-nums", sort: (c) => c.id, filterKind: "text", filterValue: (c) => c.id, cell: (c) => <span>{c.id}</span> },
        { id: "title", header: "Contract Name", locked: true, sort: (c) => c.title, filterKind: "text", filterValue: (c) => c.title, cell: (c) => <><Button variant="link" className="h-auto min-w-40 justify-start whitespace-normal p-0 text-left font-medium" aria-label={`Preview ${c.title}`} aria-pressed={previewId===c.id} onClick={()=>openPreview(c.id)}>{c.title}</Button><div className="text-xs text-muted-foreground">{c.archived ? "Archived" : c.draft ? "Authored draft" : `v${c.version}`}</div></> },
        { id: "supplier", header: "Supplier", locked: true, sort: (c) => c.supplier, filterKind: "text", filterValue: (c) => c.supplier, cell: (c) => <span className="whitespace-nowrap">{c.supplier}</span> },
        { id: "progress", header: "Progress", sort: (c: Row) => BOARD_STATUSES.indexOf(c.workflowStatus), filterKind: "text", filterValue: (c: Row) => c.workflowStatus, cell: (c: Row) => <RepositoryProgressCell row={c} draft={drafts.find((draft) => draft.id === c.id)} approval={approvals.find((approval) => approval.id === c.id)} packet={signaturePackets.filter((packet) => packet.contractId === c.id && packet.status !== "Voided").at(-1)} canRenew={canAct(persona, "draft.edit")} supplierReviewComplete={negotiations.find((negotiation) => negotiation.id === c.id)?.status === "Agreed"} /> },
        { id: "waiting", header: "Waiting on", hidden: true, className: "whitespace-nowrap", sort: (c: Row) => c.waiting.party, filterKind: "text", filterValue: (c: Row) => c.waiting.party, cell: (c: Row) => c.waiting.party === "Nobody" ? <span className="text-xs text-muted-foreground">On track</span> : <><span className="text-sm font-medium">{c.waiting.party}</span><div className="text-xs text-muted-foreground">{c.waiting.reason}</div></> },
        ...columns.map((key) => ({
          id: key,
          header: labels[key],
          hidden: !defaults.includes(key),
          className: "whitespace-nowrap",
          filterKind: (["value", "actualPaymentTerm", "savings", "savingsBU", "savingsLBB", "paymentTermImprovement"].includes(key) ? "number" : key === "start" || key === "end" ? "date" : "text") as "number" | "date" | "text",
          filterValue: (c: Row) => c[key] as string | number,
          sort: (c: Row) => c[key] as string | number,
          cell: (c: Row) => {
            const value = c[key];
            if (key === "value" || key === "savings" || key === "savingsBU" || key === "savingsLBB") return value == null ? "Not set" : fmtMoney(Number(value));
            if (key === "actualPaymentTerm" || key === "paymentTermImprovement") return value == null ? "Not set" : `${value} days`;
            if (key === "start" || key === "end") return value ? <>{formatShortDate(String(value))}{key === "end" && <div className="text-xs text-muted-foreground">{daysUntil(String(value))} days</div>}</> : "Not set";
            return String(value ?? "Not set");
          },
        })),
      ]} />
      {previewId && (()=>{const row=rows.find(r=>r.id===previewId);return row ? <RepositoryPreview key={row.id} row={row} onClose={()=>setPreviewId(null)}/> : null;})()}
      </div>
    </>
  );
}
