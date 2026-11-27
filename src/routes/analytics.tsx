import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/connect/ModulePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/analytics")({
  head: pageHead('Analytics & reports', 'Cycle time, compliance, coverage and value by contract type.'),
  component: Page,
});
function Page() { return <ModulePage id="analytics" />; }
