import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/connect/ModulePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/supplier-risk")({
  head: pageHead('Supplier risk & compliance', 'Required documents and risk status per supplier.'),
  component: Page,
});
function Page() { return <ModulePage id="supplier-risk" />; }
