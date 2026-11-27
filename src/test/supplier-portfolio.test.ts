import { describe, expect, it } from "vitest";
import { CONTRACTS, SUPPLIER_PROFILES, supplierPortfolio, supplierPeers } from "@/data/contracts";

describe("Supplier profiles", () => {
  it('separates active, past and current negotiation contracts', () => {
    for (const s of SUPPLIER_PROFILES) {
      const p = supplierPortfolio(s.name);
      expect(p.active.map(c=>c.id)).toEqual(CONTRACTS.filter(c=>c.supplier===s.name && ['Active','Renewal'].includes(c.stage)).map(c=>c.id));
      expect(p.past.map(c=>c.id)).toEqual(CONTRACTS.filter(c=>c.supplier===s.name && c.stage==='Expired').map(c=>c.id));
      expect(p.negotiations.map(c=>c.id)).toEqual(CONTRACTS.filter(c=>c.supplier===s.name && c.stage==='Negotiation').map(c=>c.id));
    }
  });
  it('compares only same-category peers and excludes the supplier itself', () => {
    const peers = supplierPeers('Globex Software');
    expect(peers.peers.map(s=>s.name)).toEqual(['Hooli Cloud']);
    expect(peers.financialHealth).toBe(70);
    expect(supplierPeers('Wayne Packaging').financialHealth).toBeNull();
  });
  it("links all Acme contracts and excludes other suppliers", () => {
    expect(supplierPortfolio("Acme Logistics").contracts.map((c) => c.id)).toEqual(["C-1001", "C-1013", "C-1025", "C-1037"]);
  });
  it("totals only the selected supplier's contract value", () => {
    const expected = CONTRACTS.filter((c) => c.supplier === "Globex Software").reduce((sum, c) => sum + c.value, 0);
    expect(supplierPortfolio("Globex Software").value).toBe(expected);
  });
  it("calculates the renewal notice date from the contract's notice period", () => {
    for (const { contract, noticeDate } of supplierPortfolio("Acme Logistics").renewals) {
      expect((new Date(contract.end).getTime() - new Date(noticeDate).getTime()) / 86400000).toBe(contract.noticeDays);
    }
    expect(supplierPortfolio("Acme Logistics").renewals.length).toBeGreaterThan(0);
  });
  it("handles an unknown supplier without invalid averages", () => {
    expect(supplierPortfolio("Unknown")).toMatchObject({ contracts: [], obligations: [], renewals: [], value: 0, risk: 0, performance: 0 });
  });
  it("provides one profile for every sample supplier", () => {
    expect(SUPPLIER_PROFILES).toHaveLength(12);
    expect(new Set(SUPPLIER_PROFILES.map((s) => s.id)).size).toBe(12);
  });
});