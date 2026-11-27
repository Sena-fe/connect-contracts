import { describe, it, expect } from "vitest";
import { repositoryRows, MATERIAL_PRICES } from "@/data/contracts";
import { sourcingNeeds, requestForNeed, extractTerms, importErrors, importedContract, applyAdjustment, adjustmentErrors, closeOutChecks, canClose } from "@/lib/lifecycle-gaps";
import { contractJourney } from "@/lib/contract-journey";

const rows = repositoryRows([], [], []);
describe("sourcing plan", () => {
  it("lists only active contracts ending within 180 days, and starting twice reuses the request", () => {
    const needs = sourcingNeeds(rows, []);
    expect(needs.every(n => n.daysLeft >= 0 && n.daysLeft <= 180)).toBe(true);
    const need = needs[0]!; const r = requestForNeed(need, [], "L. Coelho");
    expect(r.parentId).toBe(need.contractId);
    expect(sourcingNeeds(rows, [r]).find(n => n.id === need.id)?.requestId).toBe(r.id);
  });
});
describe("import", () => {
  it("extracts dates, value and supplier, and an imported contract becomes Active", () => {
    const t = extractTerms("Acme_MSA.txt", "MSA with Acme Logistics from 2026-01-01 to 2027-12-31 for USD 1,250,000, payment 60 days.");
    expect(t).toMatchObject({ supplier: "Acme Logistics", type: "MSA", start: "2026-01-01", end: "2027-12-31", value: "1250000", paymentDays: "60" });
    expect(importErrors({ ...t, end: "2025-01-01" })).toContain("End date must be after the start date.");
    const { draft, packet } = importedContract("C-IMP-1", t, "Acme_MSA.txt", "L. Coelho", "Entity");
    expect(repositoryRows([draft], [], [packet]).find(r => r.id === "C-IMP-1")?.stage).toBe("Active");
  });
});
describe("price adjustment", () => {
  it("approval adds a dated revision and keeps the old price", () => {
    const p = MATERIAL_PRICES[0]!; const old = p.revisions.at(-1)!.price;
    const next = applyAdjustment(p, { id: "PA-1", contractId: p.agreementId, priceId: p.id, material: p.material, from: old, to: old + 1, effectiveFrom: "2027-02-16", reason: "Index", requestedBy: "Ops", status: "Pending" }, "Buyer");
    expect(next.revisions).toHaveLength(p.revisions.length + 1);
    expect(next.revisions.at(-2)?.effectiveTo).toBe("2027-02-15");
    expect(adjustmentErrors({ from: 5, to: 5, effectiveFrom: "2026-11-01", reason: "x" })).toContain("New price is the same as today.");
  });
});
describe("close-out", () => {
  it("cannot close a contract that has not ended", () => {
    const active = rows.find(r => r.stage === "Active")!;
    expect(canClose(closeOutChecks({ ...active, end: "2099-01-01" }, []))).toBe(false);
  });
  it("journey marks approval done once signing has started", () => {
    const steps = contractJourney({ id: "X", stage: "Signature", requests: [], drafts: [], negotiations: [], approvals: [], obligations: [], packets: [{ contractId: "X", status: "Awaiting signatures" } as never] });
    expect(steps.find(s => s.key === "approval")?.state).toBe("done");
  });
});

import { findDates } from "@/lib/lifecycle-gaps";
describe("PDF-style dates", () => {
  it("reads written and day-first dates in order", () => {
    expect(findDates("effective 1 January 2026 and ends on March 31, 2027; signed 15/02/2026")).toEqual(["2026-01-01", "2027-03-31", "2026-02-15"]);
  });
});

import { splitClauses, importedLibraryClause } from "@/lib/lifecycle-gaps";
describe("clauses read from imported files", () => {
  const text = "SUPPLY AGREEMENT\nBetween A and B.\n1. Payment Terms\nBuyer pays within 45 days of a valid invoice.\n1.1 Late invoices are not accepted after ninety days.\n2. Warranty. Supplier warrants goods are free from defects for 12 months.\nCONFIDENTIALITY\nEach party keeps the other's information confidential.";
  it("splits numbered, inline and all-caps headings, keeping sub-clauses in their parent", () => {
    const c = splitClauses(text);
    expect(c.map(x => x.name)).toEqual(["Payment Terms", "Warranty", "Confidentiality"]);
    expect(c[0]!.text).toContain("1.1 Late invoices");
  });
  it("returns nothing when fewer than two clauses are found", () => {
    expect(splitClauses("Just one paragraph of text without headings at all.")).toEqual([]);
  });
  it("imported contract uses the file's own wording, and library copies start as Draft", () => {
    const own = splitClauses(text);
    const { draft, packet } = importedContract("C-IMP-9", { ...extractTerms("x.pdf", text), supplier: "Acme Logistics", type: "Supply", start: "2026-01-01", end: "2027-01-01" }, "x.pdf", "L. Coelho", "E", [], own);
    expect(draft.clauses.map(c => c.text)).toEqual(own.map(c => c.text));
    expect(packet.document[1]!.name).toBe("Warranty");
    expect(importedLibraryClause("C-IMP-9", 0, own[0]!, "Supply", "x.pdf", "L. Coelho").status).toBe("Draft");
  });
});

import { adjustmentPriceErrors } from "@/lib/lifecycle-gaps";
describe("price adjustment guards", () => {
  const p = MATERIAL_PRICES[0]!; const old = p.revisions.at(-1)!.price;
  const req = { id: "PA-2", contractId: p.agreementId, priceId: p.id, material: p.material, from: old, to: old + 2, effectiveFrom: "2027-02-16", reason: "Index", requestedBy: "Ops", status: "Pending" as const };
  it("new revision runs to the contract end date", () => {
    const next = applyAdjustment(p, req, "Buyer");
    expect(next.revisions.at(-1)).toMatchObject({ price: old + 2, effectiveFrom: "2027-02-16" });
    expect(next.revisions.at(-1)!.effectiveTo >= "2027-02-16").toBe(true);
  });
  it("blocks approval when the price changed after the request", () => {
    const moved = applyAdjustment(p, { ...req, id: "PA-3", to: old + 5 }, "Buyer");
    expect(adjustmentPriceErrors(moved, { ...req, effectiveFrom: "2027-03-16" }).join()).toContain("price changed");
    expect(applyAdjustment(moved, { ...req, effectiveFrom: "2027-03-16" }, "Buyer")).toBe(moved);
  });
  it("blocks a start date before the latest revision", () => {
    expect(adjustmentPriceErrors(p, { ...req, effectiveFrom: "2020-01-01" }).length).toBeGreaterThan(0);
  });
});
