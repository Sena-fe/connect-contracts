import { createFileRoute } from '@tanstack/react-router';
import { ExecutionWorkspace } from '@/components/connect/workspaces/ExecutionWorkspace';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/approvals-signature')({
  validateSearch: (s: Record<string, unknown>): {contractId?:string|undefined;step?:'approvals'|'signature'|undefined} => ({ contractId: typeof s['contractId'] === 'string' ? s['contractId'] : undefined, step: s['step'] === 'signature' ? 'signature' : 'approvals' }),
  head: pageHead('Approve & sign', 'Review approval decisions and signature packets in one contract execution workspace.'),
  component: ExecutionPage,
});
function ExecutionPage() { const {contractId,step}=Route.useSearch(); return <ExecutionWorkspace contractId={contractId} initialStep={step??'approvals'}/>; }
