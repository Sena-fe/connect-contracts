import { createFileRoute, redirect } from "@tanstack/react-router";

// Duplicate of a real list; kept so old links still work.
export const Route = createFileRoute("/my-drafts")({
  beforeLoad: () => { throw redirect({ to: "/contract-creation", replace: true, statusCode: 301 }); },
});
