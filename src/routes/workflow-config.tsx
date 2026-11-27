import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/connect/ModulePage";
import { pageHead } from "@/lib/meta";
import { SlaSettings } from "@/components/connect/SlaSettings";

export const Route = createFileRoute("/workflow-config")({
  head: pageHead('Workflow configuration', 'Routing by contract type, zone and risk.'),
  component: Page,
});
function Page() { return <><ModulePage id="workflow-config" /><SlaSettings /></>; }
