import { createFileRoute } from '@tanstack/react-router';
import { RepositoryWorkspace } from '@/components/connect/workspaces/RepositoryWorkspace';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/repository/')({
  head: pageHead('Repository', 'Search contract records, manage files and versions, track amendments and review lifecycle terms.'),
  component: RepositoryWorkspace,
});
