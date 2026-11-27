import { createFileRoute } from "@tanstack/react-router";
import { CreationWorkspace } from "@/components/connect/workspaces/CreationWorkspace";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/authoring")({
  validateSearch: (search: Record<string, unknown>): { requestId?: string } => typeof search['requestId'] === "string" ? { requestId: search['requestId'] } : {},
  head: pageHead("Draft contract", "Build contracts from approved templates and clauses."),
  component: Authoring,
});

function Authoring() {
  const { requestId } = Route.useSearch();
  return <CreationWorkspace requestId={requestId} />;
}
