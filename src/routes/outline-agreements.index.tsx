import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PageHeader, SummaryStrip, AgentStrip } from '@/components/connect/primitives';
import { useRequests } from '@/components/connect/RequestContext';
import { usePersona } from '@/components/connect/PersonaContext';
import { CreateOaDialog, OaTable } from '@/components/connect/OutlineAgreements';
import { rowsForPersona } from '@/lib/personas';
import { fmtMoney } from '@/data/contracts';
import { oaAlerts, oaStatus, released } from '@/lib/outline-agreements';
import { pageHead } from '@/lib/meta';

export const Route = createFileRoute('/outline-agreements/')({
  head: pageHead('Outline agreements', 'Value and quantity outline agreements, linked to contracts or standalone, in Connect Contracts.'),
  component: OutlineAgreementsPage,
});

function OutlineAgreementsPage() {
  const { outlineAgreements } = useRequests();
  const { persona } = usePersona();
  const [q, setQ] = useState('');
  const [scope, setScope] = useState<'all' | 'linked' | 'standalone'>('all');
  const mine = rowsForPersona(persona, outlineAgreements);
  const rows = mine.filter(a => (scope === 'all' || (scope === 'linked') === !!a.contractId) && `${a.id} ${a.supplier} ${a.description} ${a.contractId ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  const alerts = persona === 'Supplier' ? [] : oaAlerts(mine);
  return <>
    <PageHeader eyebrow="Contracts" title="Outline agreements" description="ERP call-off agreements. A contract can hold many; an agreement can also stand alone." right={<CreateOaDialog />} />
    <SummaryStrip label="Outline agreements" items={[
      { label: 'Total', value: mine.length },
      { label: 'Active', value: mine.filter(a => oaStatus(a) === 'Active').length, tone: 'favorable' },
      { label: 'Without contract', value: mine.filter(a => !a.contractId).length, tone: 'primary' },
      { label: 'Released', value: fmtMoney(mine.reduce((s, a) => s + released(a), 0)) },
    ]} />
    {alerts.length > 0 && <AgentStrip title={`${alerts.length} need attention`}><ul className="space-y-1">{alerts.map(a => <li key={a.oaId + a.kind}>{a.text}</li>)}</ul></AgentStrip>}
    <div className="my-4 flex flex-wrap items-center gap-2">
      <Input aria-label="Search outline agreements" placeholder="Search number, supplier, contract…" value={q} onChange={e => setQ(e.target.value)} className="max-w-xs" />
      {(['all', 'linked', 'standalone'] as const).map(s => <Button key={s} size="sm" variant={scope === s ? 'default' : 'outline'} onClick={() => setScope(s)}>{s === 'all' ? 'All' : s === 'linked' ? 'With contract' : 'No contract'}</Button>)}
    </div>
    <OaTable rows={rows} tableId="oa-list" />
  </>;
}
