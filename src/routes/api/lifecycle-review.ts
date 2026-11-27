import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/lifecycle-review")({
  server: { handlers: { POST: async ({ request }) => {
    const { reviewLifecycle } = await import("@/lib/ai/lifecycle.server");
    return reviewLifecycle(request);
  } } },
});