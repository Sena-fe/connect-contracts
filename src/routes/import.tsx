import { HandshakeLoader } from '@/components/connect/HandshakeLoader';
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Upload } from "lucide-react";
import { PageHeader } from "@/components/connect/primitives";
import { DocumentPreview } from "@/components/connect/workspaces/DocumentPreview";
import { SearchSelect } from "@/components/connect/SearchSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRequests } from "@/components/connect/RequestContext";
import { SUPPLIER_PROFILES, LEGAL_ENTITIES } from "@/data/contracts";
import { pdfText } from "@/lib/pdf-text";
import { splitClauses, importedLibraryClause, type ImportedClause, extractTerms, importErrors, importedContract, type ImportedTerms } from "@/lib/lifecycle-gaps";
import { pageHead } from "@/lib/meta";
import { toast } from "sonner";

export const Route = createFileRoute("/import")({
  head: pageHead("Import contract", "Upload an existing signed contract, check the pulled-out terms and add it to Connect Contracts."),
  component: ImportContract,
});

const SAMPLE = `MASTER SERVICES AGREEMENT (MSA)\nBetween Connect Corporation and Acme Logistics.\nEffective 2026-01-01 until 2027-12-31.\n1. Services\nSupplier shall provide regional logistics services described in each Statement of Work, to the service levels in Schedule 2.\n2. Fees and Payment\nTotal value USD 1,250,000. Buyer shall pay undisputed invoices within 60 days of invoice.\n3. Limitation of Liability\nEach party\'s total liability shall not exceed the fees paid in the twelve months before the claim, except for fraud, wilful misconduct or death and personal injury.\n4. Insurance\nSupplier shall maintain public liability insurance of at least USD 5,000,000 and provide certificates on request.\n5. Governing Law\nGoverned by the laws of England and Wales.`;

function ImportContract() {
  const ctx = useRequests();
  const navigate = useNavigate();
  const [file, setFile] = useState(""); const [text, setText] = useState("");
  const [terms, setTerms] = useState<ImportedTerms | null>(null);
  const [entity, setEntity] = useState(LEGAL_ENTITIES[0] ?? "");
  const [errors, setErrors] = useState<string[]>([]);
  const [own, setOwn] = useState<ImportedClause[]>([]);
  const load = (name: string, body: string) => { setFile(name); setText(body); setTerms(extractTerms(name, body)); setOwn(splitClauses(body)); setErrors([]); };
  const [reading, setReading] = useState(false);
  const read = async (f: File) => {
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") return load(f.name, await f.text());
    setReading(true);
    try {
      const body = await pdfText(f);
      if (!body) toast.error("This PDF has no readable text (it may be a scan). Fill in the terms by hand.");
      load(f.name, body);
    } catch { toast.error("Couldn't read this PDF. Try another file."); } finally { setReading(false); }
  };
  const set = (k: keyof ImportedTerms, v: string) => terms && setTerms({ ...terms, [k]: v });
  const save = () => {
    if (!terms) return; const e = importErrors(terms); setErrors(e); if (e.length) return;
    const id = `C-IMP-${ctx.drafts.filter(d => d.id.startsWith("C-IMP")).length + 1}`;
    const { draft, packet } = importedContract(id, terms, file, "L. Coelho", entity, ctx.library.filter(l => l.status === "Approved"), own);
    ctx.importContract(draft, packet);
    own.forEach((c, i) => ctx.saveClause(importedLibraryClause(id, i, c, terms.type, file, "L. Coelho")));
    toast.success(own.length ? `${id} added with ${own.length} clauses from the file · clauses saved to the library as Draft` : `${id} added as an active contract`);
    navigate({ to: "/repository/$id", params: { id } });
  };
  const field = (k: keyof ImportedTerms, label: string, type = "text") => <label className="grid gap-1 text-sm">{label}<Input aria-label={label} type={type} value={terms?.[k] ?? ""} onChange={e => set(k, e.target.value)} /></label>;
  return <div>
    <PageHeader eyebrow="Contracts" title="Import contract" description="Upload a contract signed outside Connect. Check the terms we pulled out, then save it as an active contract." />
    {!terms ? <div className="grid place-items-center rounded-lg border border-dashed bg-card p-10 text-center">
      <Upload className="mb-3 size-6 text-muted-foreground" />
      <p className="font-medium">Choose a contract PDF</p>
      <p className="mb-4 text-xs text-muted-foreground">{reading ? <span className="inline-flex items-center gap-2"><HandshakeLoader size="sm" label="Reading the PDF…" />Reading the PDF…</span> : "We read dates, value, supplier, payment terms and governing law from the PDF text. Scanned PDFs need the terms typed in."}</p>
      <div className="flex gap-2">
        <Button asChild variant="outline"><label>Choose file<input aria-label="Contract file" type="file" accept=".pdf,.txt,.md" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) void read(f); e.target.value = ""; }} /></label></Button>
        <Button onClick={() => load("Acme_Logistics_MSA_2026.txt", SAMPLE)}>Use sample contract</Button>
      </div>
    </div> : <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-3">
        <p className="text-sm text-muted-foreground">From <strong>{file}</strong>. Empty fields weren't found. Fill them in.</p>
        {field("title", "Title")}
        <label className="grid gap-1 text-sm">Supplier<SearchSelect ariaLabel="Supplier" value={terms.supplier} options={SUPPLIER_PROFILES.map(s => s.name)} onChange={v => set("supplier", v)} /></label>
        <label className="grid gap-1 text-sm">Our legal entity<SearchSelect ariaLabel="Our legal entity" value={entity} options={LEGAL_ENTITIES} onChange={setEntity} /></label>
        <label className="grid gap-1 text-sm">Contract type<SearchSelect ariaLabel="Contract type" value={terms.type} options={["MSA", "SaaS", "Supply", "Services", "SOW", "NDA"]} onChange={v => set("type", v)} /></label>
        <div className="grid grid-cols-2 gap-3">{field("start", "Start date", "date")}{field("end", "End date", "date")}</div>
        <div className="grid grid-cols-3 gap-3">{field("value", "Value (USD)")}{field("paymentDays", "Payment days")}{field("law", "Governing law")}</div>
        <div className="rounded-md border bg-card p-3 text-sm">
          <p className="font-medium">{own.length ? `${own.length} clauses read from the file` : "No clause headings found"}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{own.length ? "The contract keeps this wording. Each clause is also added to the Clause library as a Draft for Legal review." : "The contract will use your library's standard clauses for this type."}</p>
          {own.length > 0 && <ul className="mt-2 max-h-40 space-y-1 overflow-auto">{own.map((c, i) => <li key={i} className="flex items-start gap-2"><span className="w-5 shrink-0 text-xs text-muted-foreground tabular-nums">{i + 1}.</span><span className="min-w-0 flex-1"><span className="font-medium">{c.name}</span><span className="block truncate text-xs text-muted-foreground">{c.text}</span></span><button type="button" className="text-xs text-muted-foreground hover:text-unfavorable" aria-label={`Leave out ${c.name}`} onClick={() => setOwn(own.filter((_, j) => j !== i))}>Leave out</button></li>)}</ul>}
        </div>
        {errors.length > 0 && <ul className="rounded-md border border-unfavorable/40 bg-unfavorable/5 p-3 text-sm text-unfavorable">{errors.map(e => <li key={e}>{e}</li>)}</ul>}
        <div className="flex gap-2 pt-2"><Button onClick={save}>Save as active contract</Button><Button variant="ghost" onClick={() => setTerms(null)}>Choose another file</Button></div>
      </section>
      <DocumentPreview title={file} status="Uploaded copy"><pre className="whitespace-pre-wrap font-serif text-sm">{text}</pre></DocumentPreview>
    </div>}
  </div>;
}
