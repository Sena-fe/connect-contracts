import { createFileRoute, redirect } from "@tanstack/react-router";

// Duplicate of a real list; kept so old links still work.
export const Route = createFileRoute("/my-requests")({
  beforeLoad: () => { throw redirect({ to: "/requests", replace: true, statusCode: 301 }); },
});
