import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/connect/ModulePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/performance")({
  head: pageHead('Performance & SLAs', 'Contracted service levels versus actual delivery.'),
  component: Page,
});
function Page() { return <ModulePage id="performance" />; }
