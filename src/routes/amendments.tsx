import { createFileRoute } from "@tanstack/react-router";
import { ContractChangesWorkspace } from "@/components/connect/workspaces/ContractChangesWorkspace";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/amendments")({
  head: pageHead('Amendments & termination', 'Changes and termination requests on active agreements.'),
  validateSearch: (s: Record<string, unknown>): { contractId?: string } => typeof s['contractId'] === 'string' ? { contractId: s['contractId'] } : {},
  component: Page,
});
function Page() { const { contractId } = Route.useSearch(); return <ContractChangesWorkspace {...(contractId ? {initialContractId:contractId} : {})} />; }
