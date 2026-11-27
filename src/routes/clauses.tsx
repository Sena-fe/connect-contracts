import { createFileRoute } from '@tanstack/react-router';
import { CreationWorkspace } from '@/components/connect/workspaces/CreationWorkspace';
import { pageHead } from '@/lib/meta';
export const Route = createFileRoute('/clauses')({
  head: pageHead('Clause library', 'Approved clauses and fallback positions in Contract Creation.'),
  validateSearch: (s: Record<string, unknown>): { clause?: string } => (typeof s['clause'] === 'string' ? { clause: s['clause'] } : {}),
  component: Page,
});
function Page() { const { clause } = Route.useSearch(); return <CreationWorkspace initialStep="clauses" clauseId={clause} />; }
