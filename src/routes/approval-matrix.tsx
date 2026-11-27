import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/connect/ModulePage";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/approval-matrix")({
  head: pageHead('Approval matrix', 'Approval rules, authority limits and delegations (illustrative policy).'),
  component: Page,
});
function Page() { return <ModulePage id="approval-matrix" />; }
