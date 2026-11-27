import { usePersona } from "@/components/connect/PersonaContext";
import { rowsForPersona, supplierSharedContracts, SUPPLIER_ORG } from "@/lib/personas";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Search, RotateCcw, Users } from "lucide-react";
import { PageHeader, Pill, RiskPill, SummaryStrip } from "@/components/connect/primitives";
import { DataTable } from "@/components/connect/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  STAGES,
  TYPES,
  fmtMoney,
  repositoryRows,
  newRepositoryState,
  renewalNotice,
  daysUntil,
} from "@/data/contracts";
import { useRequests } from "@/components/connect/RequestContext";
import { ObligationBubbles, waitingForRow } from "@/components/connect/WaitingOn";
import { JourneyProgressCell } from "@/components/connect/ContractJourney";
import { RepositoryPreview } from "@/components/connect/workspaces/RepositoryPreview";
const columns = [
  "supplier",
  "type",
  "stage",
  "value",
  "end",
  "risk",
  "owner",
  "legalEntity",
  "businessUnit",
  "version",
  "tags",
] as const;
type Column = (typeof columns)[number];
const labels: Record<Column, string> = {
  supplier: "Supplier",
  type: "Type",
  stage: "Workflow",
  value: "Committed USD",
  end: "Term end",
  risk: "Risk",
  owner: "Owner",
  legalEntity: "Legal entity",
  businessUnit: "Business unit",
  version: "Version",
  tags: "Tags",
};
const defaults: Column[] = ["supplier", "type", "stage", "value", "end", "risk"];
const field = "rounded-sm border bg-background px-3 py-2 text-sm";
export function RepositoryWorkspace() {
  const ctx = useRequests(); const { drafts, approvals, signaturePackets, negotiations, repositoryRecords, obligations } = ctx;
  const [quick, setQuick] = useState<"All" | "Mine" | "Overdue" | "Approval" | "Signature">("All"); const { persona } = usePersona();
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [stage, setStage] = useState("All");
  const [risk, setRisk] = useState("All");
  const [scope, setScope] = useState("Current");
  const [owner, setOwner] = useState("All");
  const [page, setPage] = useState(1);
  const allRows = repositoryRows(drafts, approvals, signaturePackets, negotiations, repositoryRecords);
  const rows = (persona === "Supplier" ? supplierSharedContracts(allRows) : rowsForPersona(persona, allRows)).map((row) => {
    const record = repositoryRecords.find((r) => r.id === row.id) ?? newRepositoryState(row);
    return {
      ...row,
      owner: record.owner,
      businessUnit: record.businessUnit,
      tags: record.tags,
      archived: record.archived,
      notes: record.notes,
      obligationList: obligations.filter((o) => o.contract.id === row.id),
      waiting: waitingForRow(row, ctx),
      fileNames: record.files.flatMap((f) => f.revisions.map((v) => v.name)).join(" "),
    };
  });
  const filtered = rows
    .filter(
      (c) =>
        (quick === "All" || (quick === "Approval" || quick === "Signature" ? c.stage === quick : quick === "Mine" ? c.owner === "L. Coelho" : c.obligationList.some((o) => o.status === "Overdue"))) &&
        (scope === "All" || c.archived === (scope === "Archived")) &&
        (type === "All" || c.type === type) &&
        (stage === "All" || c.stage === stage) &&
        (risk === "All" || c.risk === risk) &&
        (owner === "All" || c.owner === owner) &&
        `${c.id} ${c.title} ${c.supplier} ${c.legalEntity} ${c.contract?.purchaseOrder ?? ""} ${c.contract?.sourcingEvent ?? ""} ${c.tags} ${c.notes} ${c.fileNames} ${c.draft?.clauses.map((v) => v.text).join(" ") ?? ""} ${c.contract?.law ?? ""} ${c.contract?.liabilityCap ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
  type Row = (typeof rows)[number];
  const selected = defaults;
  function exportCsv() {
    const data = [
      ["ID", "Title", ...selected.map((c) => labels[c])],
      ...filtered.map((r) => [r.id, r.title, ...selected.map((c) => r[c] ?? "")]),
    ];
    const url = URL.createObjectURL(
      new Blob(
        [
          data
            .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
            .join("\r\n"),
        ],
        { type: "text/csv" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "connect-repository.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <PageHeader
        eyebrow={persona === "Supplier" ? `Contracts · ${SUPPLIER_ORG}` : "Contracts"}
        title={persona === "Supplier" ? "My contracts" : "Contracts"}
        description="Every contract, draft and obligation in one list."
        right={
          <div className="flex flex-wrap gap-2">
            {persona !== "Supplier" && <><Button variant="outline" asChild><Link to="/search">AI search</Link></Button>
            <Button variant="outline" asChild><Link to="/families">Families</Link></Button>
            <Button variant="outline" asChild><Link to="/import">Import</Link></Button>
            <Button variant="outline" asChild><Link to="/outline-agreements">Outline agreements</Link></Button>
            <Button variant="outline" asChild>
              <Link to="/suppliers">
                <Users className="size-4" />
                Suppliers
              </Link>
            </Button>
            </>}
            <Button variant="outline" onClick={exportCsv}>
              <Download className="size-4" />
              Export CSV
            </Button>
          </div>
        }
      />
      <SummaryStrip label="Repository summary" items={[
        { label: "Current records", value: rows.filter(r=>!r.archived).length, tone: "primary" },
        { label: "Executed agreements", value: rows.filter(r=>['Active','Renewal'].includes(r.stage)).length, tone: "favorable" },
        { label: "Notice deadlines · 30 days", value: rows.filter(r=>r.contract&&['Active','Renewal'].includes(r.stage)&&renewalNotice(r.contract).days>=0&&renewalNotice(r.contract).days<=30).length, tone: "unfavorable" },
        { label: "Archived records", value: rows.filter(r=>r.archived).length },
      ]} />
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Quick filters">
        {([["All", "All"], ["Mine", "Mine"], ["Approval", "Needs approval"], ["Signature", "Needs signature"], ["Overdue", "Has overdue obligations"]] as const).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={quick === k} onClick={() => setQuick(k)} className={`rounded-full border px-3 py-1 text-xs font-medium ${quick === k ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}>{l}</button>
        ))}
        {(quick === "Approval" || quick === "Signature") && persona !== "Supplier" && <Link to="/approvals-signature" className="ml-auto text-xs font-medium text-primary hover:underline">Open approve & sign workspace →</Link>}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            aria-label="Search repository"
            placeholder="Search contracts, terms, tags or files"
            className="pl-9"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {[
          {
            label: "Record scope",
            value: scope,
            set: setScope,
            options: ["Current", "Archived", "All"],
          },
          { label: "Contract type", value: type, set: setType, options: ["All", ...TYPES] },
          { label: "Workflow stage", value: stage, set: setStage, options: ["All", ...STAGES] },
          {
            label: "Contract risk",
            value: risk,
            set: setRisk,
            options: ["All", "high", "medium", "low"],
          },
          {
            label: "Contract owner",
            value: owner,
            set: setOwner,
            options: ["All", ...new Set(rows.map((r) => r.owner))],
          },
        ].map((f) => (
          <select
            key={f.label}
            aria-label={f.label}
            className={field}
            value={f.value}
            onChange={(e) => {
              f.set(e.target.value);
              setPage(1);
            }}
          >
            {f.options.map((o) => (
              <option key={o} value={o}>
                {o === "All" ? f.label : o}
              </option>
            ))}
          </select>
        ))}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Reset filters"
          title="Reset filters"
          onClick={() => {
            setQuery("");
            setType("All");
            setStage("All");
            setRisk("All");
            setScope("Current");
            setOwner("All");
            setPage(1);
          }}
        >
          <RotateCcw className="size-4" />
        </Button>
      </div>
      <div className={previewId ? "grid min-w-0 items-start gap-3 grid-cols-[minmax(0,1fr)_minmax(320px,43%)] max-[680px]:grid-cols-1" : "min-w-0"}>
      <DataTable tableId="repository" rows={filtered} rowKey={(c) => c.id} pageSize={15} rowClassName={(c) => previewId === c.id ? "bg-accent/40" : "hover:bg-muted/40"} columns={[
        { id: "title", header: "Contract", locked: true, sort: (c) => c.title, cell: (c) => <><Button variant="link" className="h-auto min-w-36 justify-start whitespace-normal p-0 text-left" aria-label={`Preview ${c.title}`} aria-pressed={previewId===c.id} onClick={()=>setPreviewId(c.id)}>{c.title}</Button><div className="text-xs text-muted-foreground">{c.id} · {c.archived ? "Archived" : c.draft ? "Authored draft" : `v${c.version}`}</div></> },
        { id: "progress", header: "Progress", cell: (c: Row) => <JourneyProgressCell row={c} /> },
        { id: "waiting", header: "Waiting on", className: "whitespace-nowrap", sort: (c: Row) => c.waiting.party, cell: (c: Row) => c.waiting.party === "Nobody" ? <span className="text-xs text-muted-foreground">On track</span> : <><span className="text-sm font-medium">{c.waiting.party}</span><div className="text-xs text-muted-foreground">{c.waiting.reason}</div></> },
        { id: "obligations", header: "Obligations", sort: (c: Row) => c.obligationList.filter((o) => o.status === "Overdue").length * 100 + c.obligationList.length, cell: (c: Row) => <ObligationBubbles items={c.obligationList} onOpen={() => setPreviewId(c.id)} /> },
        ...columns.map((key) => ({ id: key, header: labels[key], hidden: !defaults.includes(key), className: "whitespace-nowrap", sort: (c: Row) => key === "risk" ? ((({ high: 3, medium: 2, low: 1 }) as Record<string, number>)[c.risk ?? ""] ?? 0) : (c[key] as string | number) ?? "", cell: (c: Row) => key === "stage" ? <Pill>{c.stage}</Pill> : key === "risk" ? (c.risk ? <RiskPill risk={c.risk} /> : <Pill>Not assessed</Pill>) : key === "value" ? fmtMoney(c.value) : key === "end" ? <>{c.end || "Not set"}<div className="text-xs text-muted-foreground">{c.end ? `${daysUntil(c.end)} days` : ""}</div></> : String(c[key] ?? "—") })),
      ]} />
      {previewId && (()=>{const row=rows.find(r=>r.id===previewId);return row ? <RepositoryPreview key={row.id} row={row} onClose={()=>setPreviewId(null)}/> : null;})()}
      </div>
    </>
  );
}
