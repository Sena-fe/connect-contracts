import { createFileRoute, redirect } from "@tanstack/react-router";

// Duplicate of a real list; kept so old links still work.
export const Route = createFileRoute("/compliance")({
  beforeLoad: () => { throw redirect({ to: "/repository", replace: true, statusCode: 301 }); },
});
