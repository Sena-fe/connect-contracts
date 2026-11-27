import { useState } from "react";
import { PageHeader, Pill, SummaryStrip, td, th } from "@/components/connect/primitives";
import { SearchSelect } from "@/components/connect/SearchSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRequests } from "@/components/connect/RequestContext";
import { usePersona } from "@/components/connect/PersonaContext";
import { DEMO_AS_OF } from "@/data/contracts";
import { adjustmentPriceErrors, adjustmentErrors, applyAdjustment, changePct, type PriceAdjustment } from "@/lib/lifecycle-gaps";
import { toast } from "sonner";

const current = (p: { revisions: { price: number }[] }) => p.revisions.at(-1)?.price ?? 0;

/** Price change request -> Buyer decision -> new dated price sheet revision. Ops and Buyer can request; only Buyer decides. */
export function PriceAdjustmentsWorkspace({ contractId }: { contractId?: string | undefined }) {
  const { prices, savePrice, priceAdjustments, savePriceAdjustment } = useRequests();
  const { persona } = usePersona();
  const contracts = [...new Set(prices.map(p => p.agreementId))];
  const [contract, setContract] = useState(contractId && contracts.includes(contractId) ? contractId : contracts[0] ?? "");
  const lines = prices.filter(p => p.agreementId === contract);
  const [priceId, setPriceId] = useState("");
  const line = lines.find(l => l.id === priceId) ?? lines[0];
  const [to, setTo] = useState(""); const [from, setFrom] = useState(DEMO_AS_OF); const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const actor = persona === "Ops" ? "Ops analyst" : "L. Coelho";
  const submit = () => {
    if (!line) return;
    const a: PriceAdjustment = { id: `PA-${priceAdjustments.length + 101}`, contractId: contract, priceId: line.id, material: line.material, from: current(line), to: Number(to), effectiveFrom: from, reason, requestedBy: `${actor} · ${persona}`, status: "Pending" };
    const e = [...adjustmentErrors(a), ...adjustmentPriceErrors(line, a)]; setErrors(e); if (e.length) return;
    savePriceAdjustment(a); setTo(""); setReason(""); toast.success(`${a.id} sent for Buyer approval`);
  };
  const decide = (a: PriceAdjustment, ok: boolean) => {
    const p = prices.find(x => x.id === a.priceId);
    const blocked = ok && p ? adjustmentPriceErrors(p, a) : [];
    if (blocked.length) { toast.error(blocked[0]); return; }
    if (ok && p) savePrice(applyAdjustment(p, a, "L. Coelho"));
    savePriceAdjustment({ ...a, status: ok ? "Approved" : "Rejected", decidedBy: "L. Coelho · Buyer" });
    toast.success(ok ? `${a.material} price updated from ${a.effectiveFrom}` : `${a.id} rejected`);
  };
  const pending = priceAdjustments.filter(a => a.status === "Pending");
  return <div>
    <PageHeader eyebrow="Contracts" title="Price adjustments" description="Request a material price change. Once the Buyer approves, the price sheet gets a new dated revision and the old price is kept in history." />
    <SummaryStrip label="Adjustment summary" items={[{ label: "Waiting approval", value: pending.length, tone: "primary" }, { label: "Approved", value: priceAdjustments.filter(a => a.status === "Approved").length, tone: "favorable" }, { label: "Rejected", value: priceAdjustments.filter(a => a.status === "Rejected").length }]} />
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <section className="space-y-3 rounded-lg border bg-card p-4">
        <h2 className="font-semibold">Request a change</h2>
        <label className="grid gap-1 text-sm">Contract<SearchSelect ariaLabel="Contract" value={contract} options={contracts} onChange={v => { setContract(v); setPriceId(""); }} /></label>
        <label className="grid gap-1 text-sm">Material<SearchSelect ariaLabel="Material" value={line?.id ?? ""} options={lines.map(l => ({ value: l.id, label: `${l.material} · ${l.description}` }))} onChange={setPriceId} /></label>
        {line && <p className="text-xs text-muted-foreground">Today: <strong>{current(line).toFixed(2)} USD</strong> per {line.priceUnit} {line.uom}</p>}
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm">New price (USD)<Input aria-label="New price" inputMode="decimal" value={to} onChange={e => setTo(e.target.value)} /></label>
          <label className="grid gap-1 text-sm">Effective from<Input aria-label="Effective from" type="date" value={from} onChange={e => setFrom(e.target.value)} /></label>
        </div>
        <label className="grid gap-1 text-sm">Reason<Input aria-label="Reason" placeholder="e.g. Index-linked raw material increase" value={reason} onChange={e => setReason(e.target.value)} /></label>
        {errors.length > 0 && <ul className="text-sm text-unfavorable">{errors.map(e => <li key={e}>{e}</li>)}</ul>}
        <Button className="w-full" disabled={persona === "Supplier" || persona === "Legal"} onClick={submit}>Send for approval</Button>
      </section>
      <section className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full"><thead><tr>{["Request", "Material", "Change", "From", "Status", ""].map(h => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{priceAdjustments.map(a => { const pct = changePct(a); return <tr key={a.id}>
            <td className={td}><span className="font-medium">{a.id}</span><div className="text-xs text-muted-foreground">{a.contractId} · {a.requestedBy}</div></td>
            <td className={td}>{a.material}<div className="text-xs text-muted-foreground">{a.reason}</div></td>
            <td className={`${td} tabular-nums`}>{a.from.toFixed(2)} → <strong>{a.to.toFixed(2)}</strong> <span className={pct > 0 ? "text-unfavorable" : "text-favorable"}>({pct > 0 ? "+" : ""}{pct}%)</span></td>
            <td className={td}>{a.effectiveFrom}</td>
            <td className={td}><Pill tone={a.status === "Approved" ? "favorable" : a.status === "Rejected" ? "unfavorable" : "primary"}>{a.status}</Pill></td>
            <td className={`${td} text-right`}>{a.status === "Pending" && persona === "Buyer" ? <div className="flex justify-end gap-1"><Button size="sm" onClick={() => decide(a, true)}>Approve</Button><Button size="sm" variant="outline" onClick={() => decide(a, false)}>Reject</Button></div> : a.status === "Pending" ? <span className="text-xs text-muted-foreground">Waiting on Buyer</span> : null}</td>
          </tr>; })}
          {!priceAdjustments.length && <tr><td className={td} colSpan={6}>No price changes requested yet.</td></tr>}</tbody></table>
      </section>
    </div>
  </div>;
}
