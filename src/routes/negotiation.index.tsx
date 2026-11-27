import { createFileRoute } from '@tanstack/react-router';
import { CreationWorkspace } from '@/components/connect/workspaces/CreationWorkspace';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/negotiation/')({
  head: pageHead('Negotiation', 'Negotiate contracts and review tracked changes in Contract Creation.'),
  component: Page,
});
function Page() { return <CreationWorkspace initialStep="negotiation" />; }
