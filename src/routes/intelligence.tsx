import { createFileRoute, redirect } from "@tanstack/react-router";
import { pageHead } from "@/lib/meta";

export const Route = createFileRoute("/intelligence")({
  head: pageHead("Home", "Contract priorities, portfolio analysis and AI lifecycle reviews are now available on Home in Connect Contracts."),
  beforeLoad: () => { throw redirect({ to: "/", replace: true, statusCode: 301 }); },
});
