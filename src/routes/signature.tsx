import { createFileRoute } from '@tanstack/react-router';
import { ExecutionWorkspace } from '@/components/connect/workspaces/ExecutionWorkspace';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/signature')({
  head: pageHead('Signature', 'Signature packets in the combined execution workspace.'),
  component: Page,
});
function Page() { return <ExecutionWorkspace initialStep="signature" />; }
