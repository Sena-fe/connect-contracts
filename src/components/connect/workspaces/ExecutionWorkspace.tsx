import { PageHeader } from '@/components/connect/primitives';
import { useEffect, useState } from 'react';
import { CheckSquare, Signature } from 'lucide-react';
import { ApprovalWorkspace } from './ApprovalWorkspace';
import { SignatureWorkspace } from './SignatureWorkspace';
import { usePersona } from '@/components/connect/PersonaContext';

export function ExecutionWorkspace({ initialStep = 'approvals', contractId }: { initialStep?: 'approvals' | 'signature'; contractId?: string | undefined }) {
  const [step, setStep] = useState(initialStep);
  useEffect(()=>setStep(initialStep),[initialStep]);
  const [signId,setSignId]=useState(contractId);useEffect(()=>setSignId(contractId),[contractId]);
  const { persona } = usePersona();
  if (persona === 'Supplier') return <><PageHeader className="mb-5" eyebrow="Approve & sign" title="Signatures" description="Contracts waiting for your signature." /><SignatureWorkspace contractId={contractId}/></>;
  return <>
    <PageHeader className="mb-5" eyebrow="Approve & sign" title="Approve & sign" inline={<>
      <div className="inline-flex rounded-full border bg-card p-1" role="tablist" aria-label="Execution steps">
        {([{ id: 'approvals', label: 'Approvals', icon: CheckSquare }, { id: 'signature', label: 'Signature', icon: Signature }] as const).map(s => <button type="button" role="tab" aria-selected={step === s.id} key={s.id} onClick={() => setStep(s.id)} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition ${step === s.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}><s.icon className="h-4 w-4" />{s.label}</button>)}
      </div>
    </>} right={<span className="text-xs text-muted-foreground">Session-only demo · simulated signatures</span>} />
    <div hidden={step !== 'approvals'}><ApprovalWorkspace contractId={contractId} onSignature={(id)=>{setSignId(id);setStep('signature');}}/></div>
    <div hidden={step !== 'signature'}><SignatureWorkspace contractId={signId}/></div>
  </>;
}
