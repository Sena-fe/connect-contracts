import { usePersona } from "@/components/connect/PersonaContext";
import { rowsForPersona, supplierSharedContracts, SUPPLIER_ORG } from "@/lib/personas";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, Download, Search, RotateCcw } from "lucide-react";
import { PageHeader, Pill, RiskPill } from "@/components/connect/primitives";
import { DataTable } from "@/components/connect/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  fmtMoney,
  repositoryRows,
  newRepositoryState,
  daysUntil,
  CATEGORIES,
  SUBCATEGORIES,
} from "@/data/contracts";
import { canAct } from "@/lib/personas";
import { useRequests } from "@/components/connect/RequestContext";
import { ObligationBubbles, waitingForRow } from "@/components/connect/WaitingOn";
import { JourneyProgressCell } from "@/components/connect/ContractJourney";
import { RepositoryPreview } from "@/components/connect/workspaces/RepositoryPreview";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TreeMultiSelect, type TreeSelectGroup } from "@/components/connect/TreeMultiSelect";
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
const VIEWED_KEY = "connect-contracts:repository:last-viewed:v1";
type Ordering = "viewed" | "changed" | "expiring" | "value" | "supplier";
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
  const ctx = useRequests(); const { drafts, approvals, signaturePackets, negotiations, repositoryRecords, obligations } = ctx;
  const [quick, setQuick] = useState<"All" | "Owned" | "Expired" | "Approval" | "Signature">("All"); const { persona } = usePersona();
  const [previewId, setPreviewId] = useState<string | null>(null);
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
      category: row.contract?.category ?? "",
      subcategory: row.contract?.subcategory ?? "",
      country: /Brasil/i.test(row.legalEntity) ? "Brazil" : /Europe/i.test(row.legalEntity) ? "Germany" : /\(US\)/i.test(row.legalEntity) ? "United States" : "",
      zone: ZONE_BY_COUNTRY[/Brasil/i.test(row.legalEntity) ? "Brazil" : /Europe/i.test(row.legalEntity) ? "Germany" : /\(US\)/i.test(row.legalEntity) ? "United States" : ""] ?? "",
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
        (quick === "All" || (quick === "Approval" || quick === "Signature" ? c.stage === quick : quick === "Owned" ? c.owner === "L. Coelho" : c.stage === "Expired")) &&
        (!categorySelection.length || categorySelection.includes(`group:${c.category}`) || categorySelection.includes(`item:${c.category}:${c.subcategory}`)) &&
        (!zoneSelection.length || zoneSelection.includes(`group:${c.zone}`) || zoneSelection.includes(`item:${c.zone}:${c.country}`)) &&
        `${c.id} ${c.title} ${c.supplier} ${c.legalEntity} ${c.contract?.purchaseOrder ?? ""} ${c.contract?.sourcingEvent ?? ""} ${c.tags} ${c.notes} ${c.fileNames} ${c.draft?.clauses.map((v) => v.text).join(" ") ?? ""} ${c.contract?.law ?? ""} ${c.contract?.liabilityCap ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
  const viewedSet = new Set(viewedIds);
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
  const selected = defaults;
  function exportExcel() {
    const data = [["ID", "Title", ...selected.map((c) => labels[c])], ...filtered.map((r) => [r.id, r.title, ...selected.map((c) => r[c] ?? "")])];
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
        <Popover><PopoverTrigger asChild><Button type="button" variant="outline" size="sm" className="ml-auto"><span className="text-muted-foreground">Order:</span> {({ viewed: "Recently viewed", changed: "Recently changed", expiring: "Expiring soon", value: "Highest value", supplier: "Supplier A–Z" } as const)[ordering]}<ChevronDown className="size-3.5" /></Button></PopoverTrigger>
          <PopoverContent align="end" className="w-56 p-1"><p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Order contracts by</p>{([
            ["viewed", "Recently viewed"], ["changed", "Recently changed · version"], ["expiring", "Expiring soon"], ["value", "Highest value"], ["supplier", "Supplier A–Z"],
          ] as const).map(([key, label]) => <button key={key} type="button" aria-pressed={ordering === key} onClick={() => setOrdering(key)} className={`block w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted ${ordering === key ? "bg-muted font-medium" : ""}`}>{label}</button>)}</PopoverContent>
        </Popover>
      </div>
      <div className={previewId ? "grid min-w-0 items-start gap-3 grid-cols-[minmax(0,1fr)_minmax(320px,43%)] max-[680px]:grid-cols-1" : "min-w-0"}>
      <DataTable tableId="repository" rows={orderedFiltered} rowKey={(c) => c.id} pageSize={15} enableHeaderFilters hideTableMeta toolbar={(columnCustomizer) => <div className="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(15rem,1.4fr)_auto]">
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
        { id: "title", header: "Contract", locked: true, sort: (c) => c.title, filterKind: "text", filterValue: (c) => c.title, cell: (c) => <><Button variant="link" className="h-auto min-w-36 justify-start whitespace-normal p-0 text-left" aria-label={`Preview ${c.title}`} aria-pressed={previewId===c.id} onClick={()=>openPreview(c.id)}>{c.title}</Button><div className="text-xs text-muted-foreground">{c.id} · {c.archived ? "Archived" : c.draft ? "Authored draft" : `v${c.version}`}</div></> },
        { id: "progress", header: "Progress", filterKind: "text", filterValue: (c: Row) => c.stage, cell: (c: Row) => <JourneyProgressCell row={c} /> },
        { id: "waiting", header: "Waiting on", className: "whitespace-nowrap", sort: (c: Row) => c.waiting.party, filterKind: "text", filterValue: (c: Row) => c.waiting.party, cell: (c: Row) => c.waiting.party === "Nobody" ? <span className="text-xs text-muted-foreground">On track</span> : <><span className="text-sm font-medium">{c.waiting.party}</span><div className="text-xs text-muted-foreground">{c.waiting.reason}</div></> },
        { id: "obligations", header: "Obligations", sort: (c: Row) => c.obligationList.filter((o) => o.status === "Overdue").length * 100 + c.obligationList.length, filterKind: "number", filterValue: (c: Row) => c.obligationList.length, cell: (c: Row) => <ObligationBubbles items={c.obligationList} onOpen={() => openPreview(c.id)} /> },
        ...columns.map((key) => ({ id: key, header: labels[key], hidden: !defaults.includes(key), className: "whitespace-nowrap", filterKind: (key === "value" ? "number" : key === "end" ? "date" : "text") as "number" | "date" | "text", filterValue: (c: Row) => key === "risk" ? c.risk ?? "Not assessed" : (c[key] as string | number) ?? "", sort: (c: Row) => key === "risk" ? ((({ high: 3, medium: 2, low: 1 }) as Record<string, number>)[c.risk ?? ""] ?? 0) : (c[key] as string | number) ?? "", cell: (c: Row) => key === "stage" ? <Pill>{c.stage}</Pill> : key === "risk" ? (c.risk ? <RiskPill risk={c.risk} /> : <Pill>Not assessed</Pill>) : key === "value" ? fmtMoney(c.value) : key === "end" ? <>{c.end || "Not set"}<div className="text-xs text-muted-foreground">{c.end ? `${daysUntil(c.end)} days` : ""}</div></> : String(c[key] ?? "—") })),
      ]} />
      {previewId && (()=>{const row=rows.find(r=>r.id===previewId);return row ? <RepositoryPreview key={row.id} row={row} onClose={()=>setPreviewId(null)}/> : null;})()}
      </div>
    </>
  );
}
