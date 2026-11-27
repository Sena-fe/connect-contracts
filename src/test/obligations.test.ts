import { describe, it, expect } from "vitest";
import {
  DEMO_OBLIGATIONS,
  DEMO_AS_OF,
  newObligation,
  saveObligation,
  obligationErrors,
  submitObligationEvidence,
  reviewObligationEvidence,
  obligationAction,
  nextObligation,
  supplierPortfolio,
  type ObligationRecord,
} from "../data/contracts";
const seed = DEMO_OBLIGATIONS.find((o) => !o.completed);
if (!seed) throw new Error("Missing open obligation");
const o: ObligationRecord = {
  ...seed,
  frequency: "Monthly",
  due: DEMO_AS_OF,
  originalDue: DEMO_AS_OF,
  contract: { ...seed.contract, start: "2026-01-01", end: "2027-12-31" },
};
const evidence = {
  summary: "Service report meets the agreed SLA",
  name: "report.txt",
  size: 40,
  dataUrl: "data:text/plain;base64,QQ==",
};
describe("obligations demo", () => {
  it("retains the selected contract, assigned owner and due date on a new record", () => {
    const draft = newObligation("O-linked", o.contract);
    const saved = saveObligation({ ...draft, detail: "Deliver quarterly service report", clauseRef: "Schedule 2", owner: "Jordan Lee", reviewer: "Alex Morgan", due: "2026-11-15" });
    expect(saved?.contract.id).toBe(o.contract.id);
    expect(saved?.owner).toBe("Jordan Lee");
    expect(saved?.due).toBe("2026-11-15");
    expect(saved?.completed).toBeNull();
  });
  it("requires executed agreements, ownership, source and valid in-term dates", () => {
    expect(obligationErrors(o)).toEqual([]);
    expect(saveObligation({ ...o, contract: { ...o.contract, stage: "Authoring" } })).toBeNull();
    expect(saveObligation({ ...o, owner: "" })).toBeNull();
    expect(saveObligation({ ...o, reviewer: "" })).toBeNull();
    expect(saveObligation({ ...o, clauseRef: "" })).toBeNull();
    expect(saveObligation({ ...o, due: "2026-02-30" })).toBeNull();
    expect(saveObligation({ ...o, due: "2028-01-01" })).toBeNull();
    expect(newObligation("O-new", o.contract).due).toBe(DEMO_AS_OF);
  });
  it("requires a reason for date revisions and preserves original dates and contract terms", () => {
    const revised = { ...o, due: "2026-10-25" };
    expect(saveObligation(revised, o)).toBeNull();
    const saved = saveObligation(revised, o, "Revised delivery forecast");
    expect(saved?.due).toBe("2026-10-25");
    expect(saved?.originalDue).toBe(DEMO_AS_OF);
    expect(saved?.contract).toEqual(o.contract);
  });
  it("requires valid evidence and prevents direct completion and duplicate submissions", () => {
    expect(reviewObligationEvidence(o, "accept", "Approved")).toBe(o);
    expect(submitObligationEvidence(o, { ...evidence, summary: "" })).toBe(o);
    expect(submitObligationEvidence(o, { ...evidence, name: "bad.exe" })).toBe(o);
    const submitted = submitObligationEvidence(o, evidence);
    expect(submitted.review).toBe("In review");
    expect(submitted.completed).toBeNull();
    expect(submitObligationEvidence(submitted, evidence)).toBe(submitted);
    expect(reviewObligationEvidence(submitted, "accept", "")).toBe(submitted);
  });
  it("retains separate evidence versions through changes and acceptance", () => {
    const first = submitObligationEvidence(o, evidence);
    const changes = reviewObligationEvidence(first, "changes", "Add the missing KPI");
    const second = submitObligationEvidence(changes, {
      ...evidence,
      summary: "Updated KPI report",
    });
    const done = reviewObligationEvidence(second, "accept", "All KPI evidence accepted");
    expect(done.status).toBe("Done");
    expect(done.completed).toBe(DEMO_AS_OF);
    expect(done.revisions.map((r) => r.decision)).toEqual(["Changes requested", "Accepted"]);
    expect(first.revisions[0]?.decision).toBe("In review");
    expect(submitObligationEvidence(done, evidence)).toBe(done);
  });
  it("records simulated follow-up and reopens without deleting evidence", () => {
    expect(obligationAction(o, "escalate", "")).toBe(o);
    const reminded = obligationAction(o, "remind", "Report required");
    expect(reminded.events[0]?.action).toContain("simulated");
    const done = reviewObligationEvidence(
      submitObligationEvidence(o, evidence),
      "accept",
      "Accepted",
    );
    expect(obligationAction(done, "remind", "Please respond")).toBe(done);
    const reopened = obligationAction(done, "reopen", "Acceptance was incomplete");
    expect(reopened.completed).toBeNull();
    expect(reopened.revisions).toEqual(done.revisions);
  });
  it("creates only one next recurrence, clamps month ends and stops at term end", () => {
    const done = { ...o, status: "Done", completed: DEMO_AS_OF, due: "2027-01-31" };
    const next = nextObligation(done, []);
    expect(next?.due).toBe("2027-02-28");
    expect(next?.revisions).toEqual([]);
    expect(next?.completed).toBeNull();
    expect(nextObligation(done, next ? [next] : [])).toBeNull();
    expect(nextObligation({ ...done, due: "2027-12-31" }, [])).toBeNull();
    expect(nextObligation({ ...done, frequency: "One-time" }, [])).toBeNull();
  });
  it("reads accepted status back through supplier portfolios without mutating seed data", () => {
    const done = reviewObligationEvidence(
      submitObligationEvidence(o, evidence),
      "accept",
      "Accepted",
    );
    const rows = DEMO_OBLIGATIONS.map((r) => (r.id === o.id ? done : r));
    expect(
      supplierPortfolio(o.contract.supplier, rows).obligations.find((r) => r.id === o.id)?.status,
    ).toBe("Done");
    expect(seed.status).not.toBe("Done");
  });
});
