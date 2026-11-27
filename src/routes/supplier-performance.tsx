import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/connect/ModulePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/supplier-performance")({
  head: pageHead('Supplier performance', 'KPIs, claims and issues by supplier.'),
  component: Page,
});
function Page() { return <ModulePage id="supplier-performance" />; }
