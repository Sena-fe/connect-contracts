import type { Stage } from "@/data/contracts";

export const LIFECYCLE_STEPS = [
  { n: 1, title: "Request", sub: "& Intake", to: "/requests" },
  { n: 2, title: "Draft", sub: "& Review", to: "/contract-creation" },
  { n: 3, title: "Negotiate", sub: "& Approve", to: "/approvals" },
  { n: 4, title: "Sign", sub: "& Activate", to: "/signature" },
  { n: 5, title: "Manage", sub: "& Renew", to: "/my-contracts" },
] as const;

export const LIFECYCLE_TRIGGERS = ["Requestor", "Buyer", "Supplier", "Sourcing Award", "Renewal", "Import"] as const;

/** Maps a contract workflow stage to its 1–5 lifecycle step. */
export function lifecycleStep(stage: Stage | string): 1 | 2 | 3 | 4 | 5 {
  if (stage === "Request") return 1;
  if (stage === "Authoring") return 2;
  if (stage === "Negotiation" || stage === "Approval") return 3;
  if (stage === "Signature") return 4;
  return 5;
}
