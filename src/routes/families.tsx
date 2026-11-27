import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/connect/ModulePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/families")({
  head: pageHead('Contract families', 'Master agreements with their amendments, SOWs and appendices.'),
  component: Page,
});
function Page() { return <ModulePage id="families" />; }
