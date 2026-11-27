import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/connect/ModulePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/integrations")({
  head: pageHead('Integrations & master data', 'SAP, sourcing, supplier and signing connections (simulated).'),
  component: Page,
});
function Page() { return <ModulePage id="integrations" />; }
