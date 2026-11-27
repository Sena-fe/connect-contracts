import { describe, expect, it } from "vitest";
import { LIBRARY_CLAUSES } from "@/data/contracts";
import { clauseFromRow, clauseToRow } from "@/lib/clauses-db";

describe("saved clause library", () => {
  it("round-trips a clause through the saved row shape without losing wording or versions", () => {
    const c = LIBRARY_CLAUSES[0]!;
    expect(clauseFromRow(clauseToRow(c) as never)).toEqual(c);
  });
  it("seeds full playbook wording, not one-liners", () => {
    expect(LIBRARY_CLAUSES.find(c => c.name === "Limitation of Liability")!.standard.length).toBeGreaterThan(300);
  });
});
