import { turnOwner } from '@/lib/negotiation-collaboration';
import { usePersona } from '@/components/connect/PersonaContext';
import { rowsForPersona } from '@/lib/personas';
import { Link } from "@tanstack/react-router";
import { PageHeader, Panel, Pill, RiskPill, td, th } from "@/components/connect/primitives";
import { CONTRACTS, fmtMoney } from "@/data/contracts";

import { Button } from "@/components/ui/button";
import { useRequests } from '@/components/connect/RequestContext';
export function NegotiationWorkspace({ onOpen }: { onOpen?: (id: string) => void }) {
  const { drafts,negotiations } = useRequests(); const {persona}=usePersona();
  const list = rowsForPersona(persona, CONTRACTS).filter((c) => c.stage === "Negotiation" || c.stage === "Authoring");
  return (
    <>
      <PageHeader level={2} eyebrow="Create" title="Negotiation" description="Open a contract to review supplier changes against your playbook." />
      <Panel title="Open negotiations" padded={false}>
        <div className="overflow-x-auto"><table className="w-full">
          <thead><tr>{["Contract", "Supplier", "Value", "Version", "Turn", "Risk", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>
            {rowsForPersona(persona,drafts).filter(d => d.status === 'Negotiation').map(d => {const s=negotiations.find(s=>s.id===d.id);return <tr key={d.id}><td className={td}>{d.title}<div className="text-xs text-muted-foreground">{d.id}</div></td><td className={td}>{d.supplier}</td><td className={td}>{fmtMoney(Number(d.value))}</td><td className={td}>v{s?.snapshots.length??d.versions.length}</td><td className={td}><Pill tone="primary">{s?turnOwner(s):'Supplier'}</Pill><div className="text-xs text-muted-foreground">{s?.status??'Awaiting supplier'}</div></td><td className={td}>{s?.clauses.filter(c=>c.decision==='Pending').length??0} unresolved</td><td className={td}><Button variant="link" onClick={() => onOpen?.(d.id)}>Open redline</Button></td></tr>;})}
            {list.map((c, i) => (
              <tr key={c.id} className="hover:bg-muted">
                <td className={td}>{c.title}<div className="text-[11px] text-muted-foreground">{c.id}</div></td>
                <td className={td}>{c.supplier}</td><td className={td}>{fmtMoney(c.value)}</td><td className={td}>v{c.version}</td>
                <td className={td}>{(()=>{const s=negotiations.find(s=>s.id===c.id);return <><Pill tone="primary">{s?turnOwner(s):'Buyer'}</Pill><div className="text-xs text-muted-foreground">{s?.status??'Buyer review'}</div></>;})()}</td>
                <td className={td}><RiskPill risk={c.risk} /></td>
                <td className={td}><Button asChild={!onOpen} variant="link" className="h-auto p-0" onClick={() => onOpen?.(c.id)}>{onOpen ? <span>Open redline</span> : <Link to="/negotiation/$id" params={{ id: c.id }}>Open redline</Link>}</Button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </Panel>
    </>
  );
}
