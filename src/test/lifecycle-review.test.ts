import { describe, expect, it } from "vitest";
import { lifecycleSchema, lifecycleFacts, type LifecycleInput } from "@/lib/lifecycle-review";
const input: LifecycleInput = { title: "Supply agreement", status: "Active", startDate: "2026-01-01", endDate: "2026-12-31", renewal: "Automatic", noticeDays: 60, renewalMonths: 12, noticeSent: "Not sent", decision: "Undecided", owner: "Buyer", notes: "" };
describe("lifecycle review", () => {
  it("calculates notice deadline using calendar days", () => { expect(lifecycleFacts(input, "2026-10-19")).toMatchObject({ noticeDeadline: "2026-11-01", daysToNoticeDeadline: 13, daysToExpiry: 73 }); });
  it("rejects an end before start", () => { expect(lifecycleSchema.safeParse({ ...input, endDate: "2025-12-31" }).success).toBe(false); });
  it("rejects impossible dates", () => { expect(lifecycleSchema.safeParse({ ...input, endDate: "2026-02-30" }).success).toBe(false); });
  it("rejects unbounded notices", () => { expect(lifecycleSchema.safeParse({ ...input, noticeDays: 731 }).success).toBe(false); });
});