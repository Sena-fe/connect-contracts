import { PageHeader } from '@/components/connect/primitives';
import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { ArrowLeft, GitCompare, Library, PenTool } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthoringWorkspace } from './AuthoringWorkspace';
import { ClauseWorkspace } from './ClauseWorkspace';
import { NegotiationWorkspace } from './NegotiationWorkspace';
import { RedlineWorkspace } from './RedlineWorkspace';
import { contractById } from '@/data/contracts';
import { useRequests } from '@/components/connect/RequestContext';
import { DraftNegotiationWorkspace } from './DraftNegotiationWorkspace';
import { usePersona } from '@/components/connect/PersonaContext';

export type CreationStep = 'authoring' | 'clauses' | 'negotiation';
export function CreationWorkspace({ initialStep = 'authoring', requestId, contractId, clauseId }: { initialStep?: CreationStep; requestId?: string | undefined; contractId?: string | undefined; clauseId?: string | undefined }) {
  const [step, setStepState] = useState<CreationStep>(initialStep);
  const [selected, setSelectedState] = useState<string | undefined>(contractId);
  const navigate = useNavigate();
  const sync = (st: CreationStep, id: string | undefined) => { if (typeof window !== 'undefined' && window.location.pathname === '/contract-creation') void navigate({ to: '/contract-creation', search: { ...(requestId ? { requestId } : {}), ...(id ? { contractId: id } : {}), step: st }, replace: true, resetScroll: false }); };
  const setStep = (st: CreationStep) => { setStepState(st); sync(st, selected); };
  const setSelected = (id: string | undefined) => { setSelectedState(id); sync(step, id); };
  const { drafts } = useRequests();
  const { persona } = usePersona();
  const authored = drafts.find(d => d.id === selected);
  const contract = selected ? contractById(selected) : undefined;
  if (persona === 'Supplier') return <>
    {authored ? <DraftNegotiationWorkspace key={authored.id} draft={authored} onAuthor={() => {}} /> : contract ? <RedlineWorkspace key={contract.id} contract={contract} /> : <NegotiationWorkspace onOpen={setSelected} />}
    {selected && <Button className="mt-4" variant="ghost" onClick={() => setSelected(undefined)}><ArrowLeft />All negotiations</Button>}
  </>;
  return <>
    <PageHeader className="mb-5" eyebrow="Create" title="Create contract" inline={<>
      <div className="inline-flex rounded-full border bg-card p-1" role="tablist" aria-label="Contract creation steps">
        {([{ id: 'authoring', label: 'Draft', icon: PenTool }, { id: 'negotiation', label: 'Negotiate', icon: GitCompare }] as const).map(s => <button type="button" role="tab" aria-selected={step === s.id} key={s.id} onClick={() => setStep(s.id)} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition ${step === s.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}><s.icon className="h-4 w-4" />{s.label}</button>)}
      </div>
    </>} right={<Button variant="ghost" size="sm" onClick={() => setStep('clauses')}><Library className="h-4 w-4" />Clause library</Button>} />
    <div hidden={step !== 'authoring'}><AuthoringWorkspace requestId={requestId} draftId={authored?.id} onNegotiate={id => { setSelectedState(id); setStepState('negotiation'); sync('negotiation', id); }} /></div>
    <div hidden={step !== 'clauses'}><ClauseWorkspace initialClause={clauseId} onAuthor={id => { setSelectedState(id); setStepState('authoring'); sync('authoring', id); }} /></div>
    <div hidden={step !== 'negotiation'}>{authored ? <><Button className="mb-4" variant="ghost" onClick={() => setSelected(undefined)}><ArrowLeft className="h-4 w-4" />All negotiations</Button><DraftNegotiationWorkspace key={authored.id} draft={authored} onAuthor={() => setStep('authoring')} /></> : contract ? <><Button className="mb-4" variant="ghost" onClick={() => setSelected(undefined)}><ArrowLeft className="h-4 w-4" />All negotiations</Button><RedlineWorkspace key={contract.id} contract={contract} /></> : <NegotiationWorkspace onOpen={setSelected} />}</div>
  </>;
}
