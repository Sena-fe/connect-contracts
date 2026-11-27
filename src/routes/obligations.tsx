import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Download, Search, CalendarDays, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { PageHeader, Pill, SummaryStrip } from "@/components/connect/primitives";
import { DataTable } from "@/components/connect/DataTable";
import { useRequests } from "@/components/connect/RequestContext";
import { ObligationDetailWorkspace } from "@/components/connect/workspaces/ObligationDetailWorkspace";
import { CreateObligationDialog } from "@/components/connect/workspaces/CreateObligationDialog";
import {
  DEMO_AS_OF,
  daysUntil,
  repositoryRows,
  newObligation,
  type ObligationRecord,
} from "@/data/contracts";
import { pageHead } from "@/lib/meta";
import { usePersona } from "@/components/connect/PersonaContext";
import { SUPPLIER_ORG, canAct } from "@/lib/personas";
export const Route = createFileRoute("/obligations")({
  head: pageHead(
    "Obligations",
    "Contract commitments, evidence acceptance, accountable owners, recurring milestones and follow-up history.",
  ),
  validateSearch: (s: Record<string, unknown>): { obligationId?: string; contractId?: string } => ({
    ...(typeof s["obligationId"] === "string" ? { obligationId: s["obligationId"] } : {}),
    ...(typeof s["contractId"] === "string" ? { contractId: s["contractId"] } : {}),
  }),
  component: Obligations,
});
function Obligations() {
  const context = useRequests();
  const { persona } = usePersona();
  const obligations = context.obligations.filter((o) => persona !== "Supplier" || o.contract.supplier === SUPPLIER_ORG);
  const search = Route.useSearch();
  const [selected, setSelected] = useState<string | null>(search.obligationId ?? null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [party, setParty] = useState("All");
  const [agreement, setAgreement] = useState(search.contractId ?? "All");
  const [owner, setOwner] = useState("All");
  const [view, setView] = useState("list");
  const [draft, setDraft] = useState<ObligationRecord | null>(null);
  const agreements = repositoryRows(
    context.drafts,
    context.approvals,
    context.signaturePackets,
    context.negotiations,
    context.repositoryRecords,
  ).filter((r) => ["Active", "Renewal"].includes(r.stage));
  const filtered = obligations
    .filter(
      (o) =>
        (status === "All" ||
          (status === "In review" ? o.review === "In review" : o.status === status)) &&
        (party === "All" || o.party === party) &&
        (agreement === "All" || o.contract.id === agreement) &&
        (owner === "All" || o.owner === owner) &&
        `${o.id} ${o.detail} ${o.type} ${o.clauseRef} ${o.contract.title} ${o.owner}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => a.due.localeCompare(b.due));
  function exportRows() {
    const rows = [
      [
        "ID",
        "Commitment",
        "Clause",
        "Contract",
        "Supplier",
        "Owner",
        "Reviewer",
        "Party",
        "Frequency",
        "Due",
        "Status",
        "Evidence",
      ],
      ...filtered.map((o) => [
        o.id,
        o.detail,
        o.clauseRef,
        o.contract.id,
        o.contract.supplier,
        o.owner,
        o.reviewer,
        o.party,
        o.frequency,
        o.due,
        o.status,
        o.evidence,
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(
        [
          rows
            .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
            .join("\r\n"),
        ],
        { type: "text/csv" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "obligations.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <PageHeader
        eyebrow="Obligations & consumption"
        title="Obligations"
        description="Commitments from executed contracts, with owners, due dates and evidence."
        right={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportRows}>
              <Download className="size-4" />
              Export CSV
            </Button>
            {canAct(persona, "obligation.complete") && <Button
              disabled={!agreements.length}
              onClick={() => {
                const first = agreements.find((r) => r.id === agreement) ?? agreements[0];
                if (first) {
                  setDraft(newObligation(`O-DEMO-${obligations.length + 1}`, first));
                }
              }}
            >
              <Plus className="size-4" />
              New obligation
            </Button>}
          </div>
        }
      />
      <SummaryStrip label="Obligations summary" items={[
        { label: "Overdue", value: obligations.filter((o) => o.status === "Overdue").length, tone: "unfavorable" },
        { label: "Due in 14 days", value: obligations.filter((o) => o.status === "Due soon").length, tone: "primary" },
        { label: "Evidence awaiting review", value: obligations.filter((o) => o.review === "In review").length, tone: "primary" },
        { label: "Completed", value: obligations.filter((o) => o.status === "Done").length, tone: "favorable" },
        { label: "Reporting date", value: DEMO_AS_OF },
      ]} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input
            aria-label="Search obligations"
            placeholder="Search commitments, contracts, owners…"
            className="pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {[
          {
            label: "Status",
            value: status,
            set: setStatus,
            options: ["All", "Overdue", "Due soon", "Upcoming", "Done", "In review", "Paused", "Outside term", "Not required"],
          },
          { label: "Party", value: party, set: setParty, options: ["All", "Buyer", "Supplier"] },
          {
            label: "Owner",
            value: owner,
            set: setOwner,
            options: ["All", ...new Set(obligations.map((o) => o.owner))],
          },
        ].map((f) => (
          <select
            key={f.label}
            aria-label={f.label}
            className="h-10 max-w-full rounded-sm border bg-background px-3 text-sm"
            value={f.value}
            onChange={(e) => f.set(e.target.value)}
          >
            {f.options.map((v) => (
              <option key={v} value={v}>
                {v === "All"
                  ? { Status: "All statuses", Party: "All parties", Owner: "All owners" }[f.label]
                  : v}
              </option>
            ))}
          </select>
        ))}
        <select
          aria-label="Agreement filter"
          className="h-10 w-52 max-w-full rounded-sm border bg-background px-3 text-sm"
          value={agreement}
          onChange={(e) => setAgreement(e.target.value)}
        >
          <option value="All">All agreements</option>
          {[...new Map([...agreements, ...obligations.map((o) => o.contract)].map((c) => [c.id, c])).values()].map((c) => (
            <option key={c.id} value={c.id}>
              {c.id} · {c.title}
            </option>
          ))}
        </select>
        <div className="flex gap-1">
          <Button
            variant={view === "list" ? "secondary" : "ghost"}
            size="icon"
            title="List view"
            aria-label="List view"
            onClick={() => setView("list")}
          >
            <List className="size-4" />
          </Button>
          <Button
            variant={view === "calendar" ? "secondary" : "ghost"}
            size="icon"
            title="Eight-week view"
            aria-label="Eight-week view"
            onClick={() => setView("calendar")}
          >
            <CalendarDays className="size-4" />
          </Button>
        </div>
      </div>
      {view === "list" ? (
        <DataTable tableId="obligations" rows={filtered} rowKey={(o) => o.id} empty="No obligations match these filters." columns={[
          { id: "commitment", header: "Commitment", locked: true, sort: (o) => o.detail, cell: (o) => <><Button variant="link" className="h-auto justify-start whitespace-normal p-0 text-left" onClick={() => setSelected(o.id)}>{o.detail}</Button><div className="mt-1 text-xs text-muted-foreground">{o.id} · {o.type} · {o.clauseRef}</div></> },
          { id: "agreement", header: "Agreement", sort: (o) => o.contract.id, cell: (o) => <><Link className="hover:underline" to="/repository/$id" params={{ id: o.contract.id }}>{o.contract.id}</Link><div className="text-xs text-muted-foreground">{o.contract.supplier}</div></> },
          { id: "supplier", header: "Supplier", hidden: true, sort: (o) => o.contract.supplier, cell: (o) => o.contract.supplier },
          { id: "owner", header: "Owner", sort: (o) => o.owner, cell: (o) => <>{o.owner}<div className="text-xs text-muted-foreground">Review: {o.reviewer}</div></> },
          { id: "party", header: "Party", sort: (o) => o.party, cell: (o) => o.party },
          { id: "frequency", header: "Frequency", sort: (o) => o.frequency, cell: (o) => o.frequency },
          { id: "due", header: "Due", sort: (o) => o.due, className: "whitespace-nowrap", cell: (o) => o.due },
          { id: "evidence", header: "Evidence", sort: (o) => String(o.evidence), cell: (o) => o.evidence },
          { id: "status", header: "Status", sort: (o) => o.status, cell: (o) => <Pill tone={o.status === "Done" ? "favorable" : o.status === "Overdue" ? "unfavorable" : o.status === "Due soon" || o.status === "Outside term" ? "primary" : "neutral"}>{o.status}</Pill> },
        ]} />
      ) : (
        <>
          <h2 className="mb-4 font-semibold">Next 8 weeks</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, w) => (
              <section className="min-h-32 border-t pt-3" key={w}>
                <h3 className="mb-3 text-xs font-semibold uppercase text-muted-foreground">
                  Week {w + 1}
                </h3>
                {filtered
                  .filter(
                    (o) =>
                      o.status !== "Done" &&
                      daysUntil(o.due) >= w * 7 &&
                      daysUntil(o.due) < (w + 1) * 7,
                  )
                  .map((o) => (
                    <Button
                      variant="ghost"
                      className="mb-2 h-auto w-full flex-col items-start whitespace-normal text-left"
                      key={o.id}
                      onClick={() => setSelected(o.id)}
                    >
                      <span className="text-xs text-muted-foreground">
                        {o.due} · {o.contract.id}
                      </span>
                      <span>{o.detail}</span>
                    </Button>
                  ))}
              </section>
            ))}
          </div>
          <h3 className="mb-3 mt-5 font-semibold">Overdue</h3>
          {filtered
            .filter((o) => o.status === "Overdue")
            .map((o) => (
              <Button
                variant="link"
                className="mr-4 h-auto whitespace-normal px-0"
                key={o.id}
                onClick={() => setSelected(o.id)}
              >
                {o.id} · {o.detail}
              </Button>
            ))}
        </>
      )}
      {draft && <CreateObligationDialog key={draft.id} value={draft} contracts={agreements}
        onClose={() => setDraft(null)} onCreated={setSelected} />}
      <Sheet
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto p-6 sm:max-w-3xl">
          <SheetTitle className="mb-1">Obligation record</SheetTitle>
          <SheetDescription className="mb-6">Contract commitment & acceptance</SheetDescription>
          {selected && <ObligationDetailWorkspace key={selected} id={selected} />}
        </SheetContent>
      </Sheet>
    </>
  );
}
