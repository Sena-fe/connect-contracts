import { describe, it, expect } from "vitest";
import { paymentTierErrors, slaState, slaItems, DEFAULT_SLA, priceForQty, priceBreakErrors, personalClause, proposeClause, decideProposal, visibleClauses, closestStandard } from "@/lib/contract-extras";

describe("tiered payment terms", () => {
  it("instalments must add to 100%", () => {
    expect(paymentTierErrors({ mode: "installments", tiers: [{ label: "A", percent: 30, days: 0 }, { label: "B", percent: 70, days: 30 }] })).toEqual([]);
    expect(paymentTierErrors({ mode: "installments", tiers: [{ label: "A", percent: 30, days: 0 }, { label: "B", percent: 60, days: 30 }] }).join()).toContain("100%");
  });
});
describe("process SLA", () => {
  it("at risk from 80%, breached above target", () => {
    expect(slaState(3, 5)).toBe("On track"); expect(slaState(4, 5)).toBe("At risk"); expect(slaState(6, 5)).toBe("Breached");
  });
  it("measures open requests from submitted date", () => {
    const [i] = slaItems([{ id: "R-1", title: "x", status: "New", submitted: "2026-10-14" }], [], DEFAULT_SLA, "2026-10-19");
    expect(i?.days).toBe(5); expect(i?.state).toBe("Breached");
  });
});
describe("price breaks", () => {
  it("applies highest reached break", () => { expect(priceForQty(10, [{ minQty: 100, price: 9 }, { minQty: 1000, price: 8 }], 500)).toBe(9); });
  it("rejects breaks costing more", () => { expect(priceBreakErrors(10, [{ minQty: 100, price: 11 }]).length).toBe(1); });
});
describe("personal clauses", () => {
  const c = personalClause("CL-1", "L. Coelho", "Bonus", "Text", "MSA");
  it("private until approved, hidden from others", () => {
    expect(visibleClauses([c], "Ops team", false)).toHaveLength(0);
    expect(visibleClauses([c], "L. Coelho", false)).toHaveLength(1);
  });
  it("Legal approve makes it shared; reject needs a reason", () => {
    const p = proposeClause(c, ""); expect(p.status).toBe("Proposed");
    expect(decideProposal(p, "reject", "", "Legal")).toBe(p);
    const a = decideProposal(p, "approve", "ok", "Legal"); expect(a.status).toBe("Approved");
    expect(visibleClauses([a], "Ops team", false)).toHaveLength(1);
  });
});

describe("clause approval flow end to end", () => {
  const lib = [{ ...personalClause("CL-MY-1", "L. Coelho", "Late delivery credit", "Supplier pays a service credit for late delivery.", "MSA") }];
  it("approved proposal becomes visible to every persona with the chosen topic and risk", () => {
    const a = decideProposal(proposeClause(lib[0]!, "please add"), "approve", "", "Legal", { family: "Delivery", risk: "low" });
    expect(a.status).toBe("Approved"); expect(a.family).toBe("Delivery"); expect(a.risk).toBe("low");
    expect(visibleClauses([a], "Ops team", false)).toHaveLength(1);
    expect(a.guidance).toContain("Proposed by L. Coelho");
  });
  it("rejection needs a reason, hides it from others and can be proposed again", () => {
    const p = proposeClause(lib[0]!, "");
    const r = decideProposal(p, "reject", "Too broad", "Legal");
    expect(r.status).toBe("Rejected");
    expect(visibleClauses([r], "Ops team", false)).toHaveLength(0);
    expect(visibleClauses([r], "L. Coelho", false)).toHaveLength(1);
    const again = proposeClause(r, "narrowed");
    expect(again.status).toBe("Proposed"); expect(again.activity.some(a => a.startsWith("Rejected by Legal"))).toBe(true);
  });
  it("compares a proposal against an approved clause only", () => {
    const std = { ...lib[0]!, id: "CL-STD", status: "Approved" as const, family: "Personal" };
    expect(closestStandard(lib[0]!, [lib[0]!, std])?.id).toBe("CL-STD");
  });
});
