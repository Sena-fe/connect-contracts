import { describe, expect, it } from "vitest";
import { CONTRACTS, OBLIGATIONS, allReviewsApproved, approvalRoute, dpaStatus, isExecuted, obligationStatus, renewalNotice } from "@/data/contracts";

describe("Procurement CLM demo rules", () => {
  it("keeps NDA and DPA agreements non-commercial", () => {
    const records = CONTRACTS.filter((c) => c.type === "NDA" || c.type === "DPA");
    expect(records.length).toBeGreaterThan(0);
    for (const c of records) expect([c.value, c.invoiced, c.autoRenew]).toEqual([0, 0, false]);
  });
  it("does not show invoices or execution dates before execution", () => {
    const drafts = CONTRACTS.filter((c) => !isExecuted(c));
    expect(drafts.length).toBeGreaterThan(0);
    for (const c of drafts) { expect(c.invoiced).toBe(0); expect(c.executionDate).toBeNull(); expect(c.end > c.start).toBe(true); }
  });
  it("routes Finance only above the illustrative USD 1M threshold", () => {
    expect(approvalRoute({ value: 1_000_000, data: false, critical: false })).not.toContain("Finance");
    expect(approvalRoute({ value: 1_000_001, data: false, critical: false })).toContain("Finance");
  });
  it("routes personal-data processing to Privacy and Information Security", () => {
    expect(approvalRoute({ value: 0, data: true, critical: false })).toEqual(expect.arrayContaining(["Privacy", "Information security"]));
    expect(approvalRoute({ value: 0, data: false, critical: false })).not.toContain("Privacy");
  });
  it("does not count out-of-scope agreements as missing DPAs", () => {
    expect(dpaStatus({ gdpr: false, dpa: false, stage: "Active" })).toBe("Not applicable");
    expect(dpaStatus({ gdpr: true, dpa: false, stage: "Active" })).toBe("DPA review required");
    expect(dpaStatus({ gdpr: true, dpa: true, stage: "Authoring" })).toBe("DPA review required");
    expect(dpaStatus({ gdpr: true, dpa: true, stage: "Active" })).toBe("Signed DPA");
  });
  it("requires every mandatory review before final approval", () => {
    const steps = [{ role: "Legal", status: "pending" }, { role: "Finance", status: "pending" }, { role: "Security", status: "skipped" }];
    expect(allReviewsApproved(steps, ["Legal"])).toBe(false);
    expect(allReviewsApproved(steps, ["Legal", "Finance"])).toBe(true);
  });
  it("uses calendar days to derive notice dates", () => {
    const c = CONTRACTS[0];
    if (!c) throw new Error("Missing contract fixture");
    expect(renewalNotice({ ...c, end: "2026-12-31", noticeDays: 90 }).date).toBe("2026-10-02");
  });
  it("derives obligation status from evidence completion and due dates", () => {
    expect(obligationStatus("2026-10-18", null)).toBe("Overdue");
    expect(obligationStatus("2026-11-02", null)).toBe("Due soon");
    expect(obligationStatus("2026-11-03", null)).toBe("Upcoming");
    expect(obligationStatus("2026-10-18", "2026-10-17")).toBe("Done");
    expect(OBLIGATIONS.every((o) => o.owner && o.clauseRef && (o.status !== "Done" || o.completed))).toBe(true);
  });
});