import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/connect/ModulePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/opportunities")({
  head: pageHead('Commercial opportunities', 'Leakage, savings and consolidation opportunities from contract data.'),
  component: Page,
});
function Page() { return <ModulePage id="opportunities" />; }
