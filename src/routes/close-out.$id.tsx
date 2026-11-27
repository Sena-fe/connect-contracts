import { createFileRoute } from '@tanstack/react-router';
import { CloseOutWorkspace } from '@/components/connect/workspaces/CloseOutWorkspace';
import { pageHead } from '@/lib/meta';

export const Route = createFileRoute('/close-out/$id')({
  head: pageHead('Contract close-out', 'Reconcile final invoices, record payment settlements and close a contract while retaining its documents and history.'),
  component: Page,
});
function Page() { const { id } = Route.useParams(); return <CloseOutWorkspace id={id} />; }