import { createFileRoute, redirect } from "@tanstack/react-router";

// Duplicate of a real list; kept so old links still work.
export const Route = createFileRoute("/supplier-collaboration")({
  beforeLoad: () => { throw redirect({ to: "/negotiation", replace: true, statusCode: 301 }); },
});
