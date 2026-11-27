import { describe, it, expect } from "vitest";
import { DEMO_SIGNATURE_PACKETS, type SignaturePacket } from "@/data/contracts";
import { obligationsFromExecution } from "@/lib/execution-obligations";
import { contractJourney } from "@/lib/contract-journey";

const base = DEMO_SIGNATURE_PACKETS[0]!;
const executed: SignaturePacket = { ...base, contractId: "D-TEST", status: "Executed", executionDate: "2026-10-19" };

describe("execution creates obligations", () => {
  it("registers obligations when a contract is executed", () => {
    const o = obligationsFromExecution(executed, [], "2027-10-19");
    expect(o.length).toBeGreaterThan(0);
    expect(o.every(x => x.contract.id === "D-TEST" && x.contract.stage === "Active")).toBe(true);
  });
  it("signed before the start date: nothing falls due before the contract starts", () => {
    const o = obligationsFromExecution(executed, [], "2027-11-30", "2026-12-01");
    expect(o.every(x => x.due > "2026-12-01" && x.contract.start === "2026-12-01")).toBe(true);
  });
  it("does nothing before execution or if obligations already exist", () => {
    expect(obligationsFromExecution({ ...executed, status: "Sent" as SignaturePacket["status"] }, [], "")).toEqual([]);
    const first = obligationsFromExecution(executed, [], "2027-10-19");
    expect(obligationsFromExecution(executed, first, "2027-10-19")).toEqual([]);
  });
});

describe("contract journey", () => {
  const empty = { requests: [], drafts: [], negotiations: [], approvals: [], packets: [], obligations: [] };
  it("a seeded active contract skips unrecorded early steps and points at obligations", () => {
    const steps = contractJourney({ id: "X", stage: "Active", ...empty });
    expect(steps.find(s => s.key === "request")?.state).toBe("skipped");
    expect(steps.find(s => s.key === "signature")?.state).toBe("done");
    expect(steps.find(s => s.key === "obligations")?.state).toBe("current");
  });
  it("executed packet with registered obligations moves to tracking", () => {
    const obligations = obligationsFromExecution(executed, [], "2027-10-19");
    const steps = contractJourney({ id: "D-TEST", stage: "Active", ...empty, packets: [executed], obligations });
    expect(steps.find(s => s.key === "signature")?.state).toBe("done");
    expect(steps.find(s => s.key === "obligations")?.detail).toMatch(/open of/);
  });
});
