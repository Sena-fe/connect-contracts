import { createFileRoute } from '@tanstack/react-router';
import { MyContractsWorkspace } from '@/components/connect/workspaces/MyContractsWorkspace';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/my-contracts')({
  head: pageHead('Contracts', 'Your assigned contracts and drafts across the Connect contract journey.'),
  component: MyContractsWorkspace,
});
