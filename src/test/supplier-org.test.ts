import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_SUPPLIER_ORG, SUPPLIER_ORG, rowsForPersona, setSupplierOrgValue } from "@/lib/personas";

afterEach(() => setSupplierOrgValue(DEFAULT_SUPPLIER_ORG));

describe("Supplier persona company", () => {
  it("defaults to Wayne Packaging", () => expect(SUPPLIER_ORG).toBe("Wayne Packaging"));
  it("filters rows by the selected supplier company", () => {
    setSupplierOrgValue("Acme Logistics");
    const rows = rowsForPersona("Supplier", [{ supplier: "Acme Logistics" }, { supplier: "Wayne Packaging" }]);
    expect(rows).toEqual([{ supplier: "Acme Logistics" }]);
  });
});
