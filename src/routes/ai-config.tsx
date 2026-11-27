import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/connect/ModulePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/ai-config")({
  head: pageHead('AI configuration', 'AI policies, evaluation and controls.'),
  component: Page,
});
function Page() { return <ModulePage id="ai-config" />; }
