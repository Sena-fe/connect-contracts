import { createFileRoute } from '@tanstack/react-router';
import { ExecutionWorkspace } from '@/components/connect/workspaces/ExecutionWorkspace';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/approvals')({
  head: pageHead('Approvals', 'Contract approval decisions in the combined execution workspace.'),
  component: Page,
});
function Page() { return <ExecutionWorkspace  />; }
