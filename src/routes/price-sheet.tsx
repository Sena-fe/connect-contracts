import { createFileRoute } from '@tanstack/react-router';
import { PriceSheetWorkspace } from '@/components/connect/workspaces/PriceSheetWorkspace';
import { pageHead } from '@/lib/meta';

export const Route = createFileRoute('/price-sheet')({
  validateSearch: (search: Record<string, unknown>): { contractId?: string | undefined } => ({
    contractId: typeof search['contractId'] === 'string' ? search['contractId'] : undefined,
  }),
  head: pageHead('Price sheets', 'Contract-linked material pricing, validity periods and dated price revisions in Connect Contracts.'),
  component: PriceSheet,
});
function PriceSheet() {
  const { contractId } = Route.useSearch();
  return <PriceSheetWorkspace key={contractId ?? 'all'} contractId={contractId} />;
}
