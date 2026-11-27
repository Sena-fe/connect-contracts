import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DataTable, type Column } from '@/components/connect/DataTable';
import { Pill } from '@/components/connect/primitives';
import { useRequests } from '@/components/connect/RequestContext';
import { usePersona } from '@/components/connect/PersonaContext';
import { canAct } from '@/lib/personas';
import { CONTRACTS, DEMO_AS_OF, SUPPLIERS, MATERIAL_PRICES, currentMaterialPrice, fmtMoney } from '@/data/contracts';
import { consumedPct, linkOa, linesTotal, nextOaId, oaErrors, oaStatus, oaWarnings, released, type OaLine, type OaType, type OutlineAgreement } from '@/lib/outline-agreements';

const contractById = (id: string | null) => (id ? CONTRACTS.find(c => c.id === id) ?? null : null);
export const oaContract = contractById;

export function OaTable({ rows, tableId, hideContract }: { rows: OutlineAgreement[]; tableId: string; hideContract?: boolean }) {
  const cols: Column<OutlineAgreement>[] = [
    { id: 'id', header: 'Outline agreement', locked: true, sort: r => r.id, cell: r => <Link to="/outline-agreements/$id" params={{ id: r.id }} className="font-medium text-primary hover:underline">{r.id}</Link> },
    { id: 'desc', header: 'Description', sort: r => r.description, cell: r => r.description },
    { id: 'supplier', header: 'Supplier', sort: r => r.supplier, cell: r => r.supplier },
    { id: 'type', header: 'Type', sort: r => r.type, cell: r => `${r.type} contract` },
    { id: 'contract', header: 'Contract', hidden: !!hideContract, sort: r => r.contractId ?? '', cell: r => r.contractId ? <Link to="/repository/$id" params={{ id: r.contractId }} className="hover:underline">{r.contractId}</Link> : <Pill tone="primary">No contract</Pill> },
    { id: 'validity', header: 'Validity', sort: r => r.end, cell: r => `${r.start} → ${r.end}` },
    { id: 'target', header: 'Target', sort: r => r.targetValue, cell: r => <span className="tabular-nums">{fmtMoney(r.targetValue)}</span> },
    { id: 'released', header: 'Released', sort: r => released(r), cell: r => <span className="tabular-nums">{fmtMoney(released(r))} · {consumedPct(r)}%</span> },
    { id: 'status', header: 'Status', sort: r => oaStatus(r), cell: r => { const s = oaStatus(r); return <Pill tone={s === 'Active' ? 'favorable' : s === 'Consumed' ? 'primary' : 'neutral'}>{s}</Pill>; } },
  ];
  return <DataTable tableId={tableId} rows={rows} columns={cols} rowKey={r => r.id} empty="No outline agreements." />;
}

/** Create an OA, optionally pre-linked to a contract. */
export function CreateOaDialog({ contractId, supplier: fixedSupplier, trigger }: { contractId?: string; supplier?: string; trigger?: React.ReactNode }) {
  const { outlineAgreements, saveOutlineAgreement } = useRequests();
  const { persona } = usePersona();
  const preset = contractById(contractId ?? null);
  const [open, setOpen] = useState(false);
  const [supplier, setSupplier] = useState(preset?.supplier ?? fixedSupplier ?? '');
  const [linked, setLinked] = useState<string>(contractId ?? '');
  const [type, setType] = useState<OaType>('Value');
  const [description, setDescription] = useState('');
  const [start, setStart] = useState(preset?.start || DEMO_AS_OF);
  const [end, setEnd] = useState(preset?.end || '2027-10-19');
  const [target, setTarget] = useState('');
  const [lines, setLines] = useState<OaLine[]>([]);
  const contracts = useMemo(() => CONTRACTS.filter(c => c.supplier === supplier && !['Expired', 'Terminated'].includes(c.stage)), [supplier]);
  const contract = contractById(linked || null);
  const draft: OutlineAgreement = { id: nextOaId(outlineAgreements), supplier, contractId: linked || null, type, description: description.trim() || `${type} contract`, start, end,
    targetValue: type === 'Quantity' && lines.length ? linesTotal(lines) : Number(target), currency: 'USD', lines: type === 'Quantity' ? lines : [], releases: [], history: [{ at: DEMO_AS_OF, by: persona, text: linked ? `Created and linked to ${linked}` : 'Created without a contract' }] };
  const errors = oaErrors(draft, contract);
  const warnings = oaWarnings(draft, contract, outlineAgreements);
  const copyPrices = () => {
    const items = MATERIAL_PRICES.filter(m => m.agreementId === linked);
    if (!items.length) { toast('This contract has no price sheet lines to copy.'); return; }
    setLines(items.map(m => ({ material: `${m.material} · ${m.description}`, unit: m.uom, targetQty: m.moq ?? 1, unitPrice: (currentMaterialPrice(m)?.price ?? 0) / m.priceUnit })));
  };
  const save = () => {
    if (errors.length) return;
    saveOutlineAgreement(draft);
    toast(`Outline agreement ${draft.id} created`);
    setOpen(false);
  };
  if (!canAct(persona, 'oa.manage')) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger ?? <Button><Plus className="size-4" />New outline agreement</Button>}</DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogTitle>New outline agreement</DialogTitle>
        <DialogDescription>Link it to a contract now, or leave it standalone. Session-only demo.</DialogDescription>
        <div className="grid gap-3 text-sm">
          <label className="grid gap-1">Supplier
            <select aria-label="Supplier" className="h-9 rounded-md border bg-background px-2" value={supplier} disabled={!!preset || !!fixedSupplier} onChange={e => { setSupplier(e.target.value); setLinked(''); }}>
              <option value="">Choose…</option>{SUPPLIERS.map(s => <option key={s}>{s}</option>)}
            </select></label>
          <label className="grid gap-1">Contract (optional)
            <select aria-label="Contract" className="h-9 rounded-md border bg-background px-2" value={linked} disabled={!!preset || !supplier} onChange={e => setLinked(e.target.value)}>
              <option value="">No contract · standalone</option>{contracts.map(c => <option key={c.id} value={c.id}>{c.id} · {c.title}</option>)}
            </select></label>
          <div className="flex gap-2">{(['Value', 'Quantity'] as OaType[]).map(t => <Button key={t} type="button" size="sm" variant={type === t ? 'default' : 'outline'} onClick={() => setType(t)}>{t} contract</Button>)}</div>
          <label className="grid gap-1">Description<Input value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Cartons call-offs 2027" /></label>
          <div className="grid grid-cols-2 gap-2"><label className="grid gap-1">Valid from<Input type="date" value={start} onChange={e => setStart(e.target.value)} /></label><label className="grid gap-1">Valid to<Input type="date" value={end} onChange={e => setEnd(e.target.value)} /></label></div>
          {type === 'Value' ? <label className="grid gap-1">Target value · USD<Input inputMode="decimal" value={target} onChange={e => setTarget(e.target.value.replace(/[^\d.]/g, ''))} /></label> : (
            <div className="grid gap-2">
              <div className="flex items-center justify-between"><span>Lines · total {fmtMoney(linesTotal(lines))}</span><div className="flex gap-2">{linked && <Button type="button" size="sm" variant="outline" onClick={copyPrices}>Copy from price sheet</Button>}<Button type="button" size="sm" variant="outline" onClick={() => setLines([...lines, { material: '', unit: 'EA', targetQty: 1, unitPrice: 0 }])}>Add line</Button></div></div>
              {lines.map((l, i) => <div key={i} className="grid grid-cols-[1fr_4rem_5rem_5rem_auto] gap-1">
                <Input aria-label="Material" value={l.material} onChange={e => setLines(lines.map((x, j) => j === i ? { ...x, material: e.target.value } : x))} />
                <Input aria-label="Unit" value={l.unit} onChange={e => setLines(lines.map((x, j) => j === i ? { ...x, unit: e.target.value } : x))} />
                <Input aria-label="Quantity" inputMode="numeric" value={l.targetQty} onChange={e => setLines(lines.map((x, j) => j === i ? { ...x, targetQty: Number(e.target.value) || 0 } : x))} />
                <Input aria-label="Unit price" inputMode="decimal" value={l.unitPrice} onChange={e => setLines(lines.map((x, j) => j === i ? { ...x, unitPrice: Number(e.target.value) || 0 } : x))} />
                <Button type="button" size="sm" variant="ghost" onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remove</Button></div>)}
            </div>)}
          {warnings.map(w => <p key={w} className="text-xs text-primary">{w}</p>)}
          {supplier && errors.map(e => <p key={e} className="text-xs text-unfavorable">{e}</p>)}
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={errors.length > 0} onClick={save}>Create</Button></div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Link a standalone OA of the same supplier to this contract. */
export function LinkOaDialog({ contractId }: { contractId: string }) {
  const { outlineAgreements, saveOutlineAgreement } = useRequests();
  const { persona } = usePersona();
  const [open, setOpen] = useState(false);
  const contract = contractById(contractId);
  if (!contract || !canAct(persona, 'oa.manage')) return null;
  const candidates = outlineAgreements.filter(a => !a.contractId && a.supplier === contract.supplier);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline">Link existing</Button></DialogTrigger>
      <DialogContent>
        <DialogTitle>Link an outline agreement</DialogTitle>
        <DialogDescription>Standalone agreements with {contract.supplier}.</DialogDescription>
        {candidates.length ? <ul className="divide-y">{candidates.map(a => <li key={a.id} className="flex items-center justify-between gap-3 py-3 text-sm">
          <div><p className="font-medium">{a.id} · {a.description}</p><p className="text-xs text-muted-foreground">{fmtMoney(a.targetValue)} · {a.start} → {a.end}</p>{oaWarnings(a, contract, outlineAgreements).map(w => <p key={w} className="text-xs text-primary">{w}</p>)}</div>
          <Button size="sm" onClick={() => { const r = linkOa(a, contract, persona); if (typeof r === 'string') { toast.error(r); return; } saveOutlineAgreement(r); toast(`${a.id} linked to ${contract.id}`); setOpen(false); }}>Link</Button></li>)}</ul>
          : <p className="py-6 text-sm text-muted-foreground">No standalone outline agreements for this supplier.</p>}
      </DialogContent>
    </Dialog>
  );
}

/** Contract-page section: all OAs under this contract with roll-up. */
export function ContractOutlineAgreements({ contractId, value }: { contractId: string; value: number }) {
  const { outlineAgreements } = useRequests();
  const rows = outlineAgreements.filter(a => a.contractId === contractId);
  const total = rows.reduce((s, a) => s + a.targetValue, 0);
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{rows.length} outline agreement{rows.length === 1 ? '' : 's'} · targets {fmtMoney(total)} of {fmtMoney(value)} committed · released {fmtMoney(rows.reduce((s, a) => s + released(a), 0))}</p>
        <div className="flex gap-2"><LinkOaDialog contractId={contractId} /><CreateOaDialog contractId={contractId} trigger={<Button><Plus className="size-4" />Add outline agreement</Button>} /></div>
      </div>
      {value > 0 && total > value && <p className="text-xs text-primary">Linked targets exceed the contract committed value.</p>}
      <OaTable rows={rows} tableId={`oa-contract`} hideContract />
    </section>
  );
}
