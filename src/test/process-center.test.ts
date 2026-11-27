import { describe, expect, it } from "vitest";
import { DEMO_APPROVAL_RECORDS, DEMO_AS_OF, DEMO_OBLIGATIONS, DEMO_REQUESTS, DEMO_SIGNATURE_PACKETS } from "@/data/contracts";
import { contractProcessItems, filterProcess, groupOf, type ContractsState } from "@/lib/process-center";

const state: ContractsState = { approvals: DEMO_APPROVAL_RECORDS, signaturePackets: DEMO_SIGNATURE_PACKETS, obligations: DEMO_OBLIGATIONS, requests: DEMO_REQUESTS, library: [], editions: [], spendTasks: [] };

describe("process center", () => {
  it("Buyer gets approve buttons on approvals; Supplier does not", () => {
    const buyer = contractProcessItems(state, "Buyer", DEMO_AS_OF).filter((i) => i.kind === "Approval");
    const supplier = contractProcessItems(state, "Supplier", DEMO_AS_OF).filter((i) => i.kind === "Approval");
    expect(buyer.length).toBeGreaterThan(0);
    expect(buyer.every((i) => i.actions.some((a) => a.id === "approve"))).toBe(true);
    expect(supplier.every((i) => i.actions.length === 0)).toBe(true);
  });

  it("obligations only offer snooze, never completion", () => {
    const obl = contractProcessItems(state, "Buyer", DEMO_AS_OF).filter((i) => i.kind === "Obligation");
    expect(obl.length).toBeGreaterThan(0);
    expect(obl.every((i) => i.actions.map((a) => a.id).join() === "snooze")).toBe(true);
  });

  it("acted items move to Done", () => {
    const [first] = contractProcessItems(state, "Buyer", DEMO_AS_OF);
    const log = { [first!.id]: { label: "Approved", at: "2026-10-23T00:00:00Z" } };
    expect(groupOf(first!, log)).toBe("Done");
    expect(filterProcess([first!], log, { module: "All", group: "Needs action", query: "" })).toHaveLength(0);
  });

});
