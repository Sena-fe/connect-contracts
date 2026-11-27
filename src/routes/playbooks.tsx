import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/connect/ModulePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/playbooks")({
  head: pageHead('Legal playbooks', 'Review policies and negotiation boundaries.'),
  component: Page,
});
function Page() { return <ModulePage id="playbooks" />; }
