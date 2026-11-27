import { createFileRoute, redirect } from "@tanstack/react-router";

// Duplicate of a real list; kept so old links still work.
export const Route = createFileRoute("/expiring")({
  beforeLoad: () => { throw redirect({ to: "/renewals", replace: true, statusCode: 301 }); },
});
