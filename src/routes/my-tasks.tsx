import { createFileRoute, redirect } from "@tanstack/react-router";

// Duplicate of a real list; kept so old links still work.
export const Route = createFileRoute("/my-tasks")({
  beforeLoad: () => { throw redirect({ to: "/", replace: true, statusCode: 301 }); },
});
