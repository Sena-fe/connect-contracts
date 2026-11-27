import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader, Pill, Panel, Bar, EmptyState, th, td } from '@/components/connect/primitives';
import { useRequests } from '@/components/connect/RequestContext';
import { usePersona } from '@/components/connect/PersonaContext';
import { oaContract } from '@/components/connect/OutlineAgreements';
import { CONTRACTS, fmtMoney } from '@/data/contracts';
import { canAct, rowsForPersona } from '@/lib/personas';
import { consumedPct, decideOaItem, lineApproval, pendingItems, proposeClause, proposeLine, type OaApproval, type OutlineAgreement, linkOa, oaStatus, oaWarnings, recordRelease, released, unlinkOa } from '@/lib/outline-agreements';
import { pageHead } from '@/lib/meta';

export const Route = createFileRoute('/outline-agreements/$id')({
  head: pageHead('Outline agreement', 'Outline agreement details, lines, releases and linked contract in Connect Contracts.'),
  component: OaPage,
});

function OaPage() {
  const { id } = Route.useParams();
  const { outlineAgreements, saveOutlineAgreement } = useRequests();
  const { persona } = usePersona();
  const oa = rowsForPersona(persona, outlineAgreements).find(a => a.id === id);
  const [amount, setAmount] = useState('');
  const [ref, setRef] = useState('');
  const [pick, setPick] = useState('');
  if (!oa) return <EmptyState title="Outline agreement not found" actions={<Button asChild variant="outline"><Link to="/outline-agreements">All outline agreements</Link></Button>} />;
  const contract = oaContract(oa.contractId);
  const status = oaStatus(oa);
  const pct = consumedPct(oa);
  const candidates = CONTRACTS.filter(c => c.supplier === oa.supplier && !['Expired', 'Terminated'].includes(c.stage));
  const manage = canAct(persona, 'oa.manage');
  const release = () => {
    const r = recordRelease(oa, Number(amount), ref, persona);
    if (typeof r === 'string') { toast.error(r); return; }
    saveOutlineAgreement(r); setAmount(''); setRef(''); toast('Release recorded');
  };
  const link = () => {
    const c = CONTRACTS.find(x => x.id === pick); if (!c) return;
    const r = linkOa(oa, c, persona);
    if (typeof r === 'string') { toast.error(r); return; }
    saveOutlineAgreement(r); toast(`Linked to ${c.id}`);
  };
  return <>
    <PageHeader eyebrow="Outline agreements" title={`${oa.id} · ${oa.description}`} back={<Link to="/outline-agreements" className="text-xs text-muted-foreground hover:underline">← Outline agreements</Link>}
      badges={<><Pill tone={status === 'Active' ? 'favorable' : 'neutral'}>{status}</Pill><Pill>{oa.type} contract</Pill>{!oa.contractId && <Pill tone="primary">No contract</Pill>}</>} />
    <section className="mb-6 grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4">
      {[['Supplier', oa.supplier], ['Validity', `${oa.start} → ${oa.end}`], ['Target · USD', fmtMoney(oa.targetValue)], ['Released', `${fmtMoney(released(oa))} · ${pct}%`]].map(([l, v]) => <div key={l} className="bg-card p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 text-sm font-semibold">{v}</p>{l === 'Released' && <div className="mt-2"><Bar value={Math.min(100, pct)} tone={pct >= 90 ? 'unfavorable' : 'primary'} /></div>}</div>)}
    </section>
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <ApprovalsPanel oa={oa} canPropose={manage || canAct(persona, 'oa.release')} canDecide={manage} by={persona} save={saveOutlineAgreement} />
        <Panel title="Release orders" padded={false}>
          {oa.releases.length ? <table className="w-full"><thead><tr><th className={th}>Reference</th><th className={th}>Date</th><th className={th}>Amount</th><th className={th}>By</th></tr></thead><tbody>{oa.releases.map(r => <tr key={r.id}><td className={td}>{r.reference}</td><td className={td}>{r.date}</td><td className={td}>{fmtMoney(r.amount)}</td><td className={td}>{r.by}</td></tr>)}</tbody></table> : <p className="p-4 text-sm text-muted-foreground">No releases yet.</p>}
          {canAct(persona, 'oa.release') && status === 'Active' && <div className="flex flex-wrap gap-2 border-t p-4"><Input aria-label="Release reference" placeholder="PO reference" value={ref} onChange={e => setRef(e.target.value)} className="w-40" /><Input aria-label="Release amount" placeholder="Amount USD" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value.replace(/[^\d.]/g, ''))} className="w-36" /><Button onClick={release} disabled={pendingItems(oa) > 0}>Record release</Button>{pendingItems(oa) > 0 && <p className="w-full text-xs text-primary">On hold · {pendingItems(oa)} material or clause change awaits Buyer approval.</p>}</div>}
        </Panel>
        {(oa.parties?.length || oa.plant) && <Panel title="Parties & terms" padded={false}>
          {oa.parties?.length ? <ul className="divide-y">{oa.parties.map(p => <li key={p.role} className="grid gap-1 p-4 text-sm sm:grid-cols-[10rem_1fr]"><span className="text-muted-foreground">{p.role}</span><span><span className="font-medium">{p.name}</span><span className="block text-xs text-muted-foreground">{p.contact}</span></span></li>)}</ul> : null}
          <dl className="grid gap-px border-t bg-border sm:grid-cols-3">{[['Purchasing org', oa.purchasingOrg], ['Incoterms', oa.incoterms], ['Payment terms', oa.paymentTerms]].map(([l, v]) => <div key={l} className="bg-card p-4"><dt className="text-xs text-muted-foreground">{l}</dt><dd className="mt-1 text-sm font-semibold">{v ?? '—'}</dd></div>)}</dl>
        </Panel>}
        <Panel title="History"><ul className="space-y-2 text-sm">{[...oa.history].reverse().map((h, i) => <li key={i}><span className="text-muted-foreground">{h.at} · {h.by}</span> — {h.text}</li>)}</ul></Panel>
      </div>
      <Panel title="Contract">
        {contract ? <div className="space-y-3 text-sm">
          <Link to="/repository/$id" params={{ id: contract.id }} className="font-medium text-primary hover:underline">{contract.id} · {contract.title}</Link>
          <p className="text-xs text-muted-foreground">{contract.stage} · {contract.start} → {contract.end}</p>
          {oaWarnings(oa, contract, outlineAgreements).map(w => <p key={w} className="text-xs text-primary">{w}</p>)}
          {manage && <Button variant="outline" size="sm" onClick={() => { saveOutlineAgreement(unlinkOa(oa, persona)); toast('Unlinked · now standalone'); }}>Unlink</Button>}
        </div> : <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">This agreement has no contract.</p>
          {manage && <>{candidates.length > 0 && <div className="flex gap-2"><select aria-label="Contract to link" className="h-9 min-w-0 flex-1 rounded-md border bg-background px-2" value={pick} onChange={e => setPick(e.target.value)}><option value="">Choose contract…</option>{candidates.map(c => <option key={c.id} value={c.id}>{c.id} · {c.title}</option>)}</select><Button size="sm" disabled={!pick} onClick={link}>Link</Button></div>}
            <Button asChild size="sm" variant="outline"><Link to="/requests">Request a contract</Link></Button></>}
        </div>}
      </Panel>
    </div>
  </>;
}

const tone = (a: OaApproval) => a === 'Approved' ? 'favorable' : a === 'Rejected' ? 'unfavorable' : 'primary';
function ApprovalsPanel({ oa, canPropose, canDecide, by, save }: { oa: OutlineAgreement; canPropose: boolean; canDecide: boolean; by: string; save: (o: OutlineAgreement) => void }) {
  const [m, setM] = useState({ material: '', unit: 'EA', qty: '', price: '' });
  const [cl, setCl] = useState({ title: '', text: '' });
  const [reason, setReason] = useState('');
  const apply = (r: OutlineAgreement | string, ok: string) => { if (typeof r === 'string') { toast.error(r); return false; } save(r); toast(ok); return true; };
  const decide = (item: { line: number } | { clause: string }, approve: boolean) => { if (apply(decideOaItem(oa, item, approve, by, reason), approve ? 'Approved · usable on purchase orders' : 'Rejected')) setReason(''); };
  const Decision = ({ item }: { item: { line: number } | { clause: string } }) => canDecide ? <div className="flex gap-1"><Button size="sm" onClick={() => decide(item, true)}>Approve</Button><Button size="sm" variant="outline" onClick={() => decide(item, false)}>Reject</Button></div> : <span className="text-xs text-muted-foreground">Waiting on Buyer</span>;
  const clauses = oa.clauses ?? [];
  const pending = pendingItems(oa);
  return <Panel title={`Materials & clauses${pending ? ` · ${pending} awaiting approval` : ''}`} padded={false}>
    {pending > 0 && canDecide && <div className="border-b p-3"><Input aria-label="Rejection reason" placeholder="Reason (required to reject)" value={reason} onChange={e => setReason(e.target.value)} /></div>}
    {oa.lines.length > 0 ? <table className="w-full"><thead><tr><th className={th}>Material</th><th className={th}>Unit</th><th className={th}>Target qty</th><th className={th}>Unit price</th><th className={th}>Approval</th><th className={th}></th></tr></thead><tbody>{oa.lines.map((l, i) => { const a = lineApproval(l); return <tr key={i} className={a === 'Rejected' ? 'opacity-60' : ''}><td className={td}>{l.material}{l.proposedBy && <p className="text-xs text-muted-foreground">Proposed by {l.proposedBy}{l.reason ? ` · ${l.reason}` : ''}</p>}</td><td className={td}>{l.unit}</td><td className={td}>{l.targetQty.toLocaleString()}</td><td className={td}>${l.unitPrice.toFixed(2)}</td><td className={td}><Pill tone={tone(a)}>{a}</Pill></td><td className={td}>{a === 'Pending' && <Decision item={{ line: i }} />}</td></tr>; })}</tbody></table> : <p className="p-4 text-sm text-muted-foreground">No material lines.</p>}
    {clauses.length > 0 && <ul className="divide-y border-t">{clauses.map(c => <li key={c.id} className={`flex items-start justify-between gap-3 p-4 text-sm ${c.approval === 'Rejected' ? 'opacity-60' : ''}`}><div className="min-w-0"><p className="font-medium">{c.title} <Pill tone={tone(c.approval)}>{c.approval}</Pill></p><p className="mt-1 whitespace-pre-wrap text-muted-foreground">{c.text}</p><p className="mt-1 text-xs text-muted-foreground">Proposed by {c.proposedBy}{c.decidedBy ? ` · decided by ${c.decidedBy}` : ''}{c.reason ? ` · ${c.reason}` : ''}</p></div>{c.approval === 'Pending' && <Decision item={{ clause: c.id }} />}</li>)}</ul>}
    {canPropose && <div className="grid gap-4 border-t p-4 md:grid-cols-2">
      <div className="space-y-2"><p className="text-xs font-medium text-muted-foreground">Propose a material</p>
        <Input aria-label="Material" placeholder="Material" value={m.material} onChange={e => setM({ ...m, material: e.target.value })} />
        <div className="flex gap-2"><Input aria-label="Unit" placeholder="Unit" value={m.unit} onChange={e => setM({ ...m, unit: e.target.value })} className="w-20" /><Input aria-label="Target quantity" placeholder="Qty" inputMode="decimal" value={m.qty} onChange={e => setM({ ...m, qty: e.target.value.replace(/[^\d.]/g, '') })} /><Input aria-label="Unit price" placeholder="Price USD" inputMode="decimal" value={m.price} onChange={e => setM({ ...m, price: e.target.value.replace(/[^\d.]/g, '') })} /></div>
        <Button size="sm" variant="outline" onClick={() => { if (apply(proposeLine(oa, { material: m.material, unit: m.unit, targetQty: Number(m.qty), unitPrice: Number(m.price) }, by), 'Sent to Buyer for approval')) setM({ material: '', unit: 'EA', qty: '', price: '' }); }}>Submit for approval</Button></div>
      <div className="space-y-2"><p className="text-xs font-medium text-muted-foreground">Propose a clause</p>
        <Input aria-label="Clause title" placeholder="Clause title" value={cl.title} onChange={e => setCl({ ...cl, title: e.target.value })} />
        <textarea aria-label="Clause wording" placeholder="Wording" value={cl.text} onChange={e => setCl({ ...cl, text: e.target.value })} className="min-h-16 w-full rounded-md border bg-background p-2 text-sm" />
        <Button size="sm" variant="outline" onClick={() => { if (apply(proposeClause(oa, cl.title, cl.text, by), 'Sent to Buyer for approval')) setCl({ title: '', text: '' }); }}>Submit for approval</Button></div>
    </div>}
  </Panel>;
}
