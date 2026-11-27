import { createFileRoute } from "@tanstack/react-router";
import { PriceAdjustmentsWorkspace } from "@/components/connect/workspaces/PriceAdjustmentsWorkspace";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/price-adjustments")({
  validateSearch: (s: Record<string, unknown>): { contractId?: string } => (typeof s["contractId"] === "string" ? { contractId: s["contractId"] } : {}),
  head: pageHead("Price adjustments", "Request a material price change, get it approved and publish a new price sheet revision."),
  component: Page,
});
function Page() { const { contractId } = Route.useSearch(); return <PriceAdjustmentsWorkspace contractId={contractId} />; }
