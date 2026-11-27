import { describe, it, expect } from "vitest";
import {
  CONTRACTS,
  DEMO_AS_OF,
  DEMO_SIGNATURE_PACKETS,
  newAuthoringDraft,
  repositoryRows,
  newRepositoryState,
  repositoryUploadErrors,
  addRepositoryFile,
  archiveRepository,
  repositoryAmendmentErrors,
  saveRepositoryAmendment,
  transitionRepositoryAmendment,
  repositoryMetadataErrors,
  simulateSignatureAction,
  newApprovalRecord,
  type RepositoryAmendment,
} from "../data/contracts";
const rows = repositoryRows([], [], []);
const row = rows.find((r) => r.stage === "Active");
if (!row) throw new Error("Missing active agreement");
const state = newRepositoryState(row);
const revision = {
  version: 1,
  name: "pricing.csv",
  mime: "text/csv",
  bytes: 30,
  dataUrl: "data:text/csv;base64,QQ==",
  text: "Material,Price\nA,100",
  at: DEMO_AS_OF,
  note: "Updated prices",
};
describe("repository demo", () => {
  it("indexes all 40 seed records and authored drafts with approval readback", () => {
    const draft = newAuthoringDraft("D-repo");
    const indexed = repositoryRows([draft], [], []);
    expect(indexed).toHaveLength(41);
    expect(indexed.find((r) => r.id === draft.id)?.stage).toBe("Authoring");
    const contract = CONTRACTS.find((c) => c.stage === "Approval");
    if (!contract) throw new Error("Missing seed");
    const approval = newApprovalRecord(contract);
    expect(
      repositoryRows([], [{ ...approval, status: "Changes requested" }], []).find(
        (r) => r.id === contract.id,
      )?.stage,
    ).toBe("Authoring");
  });
  it("includes newly executed signature documents without mutating seed terms", () => {
    const packet = DEMO_SIGNATURE_PACKETS[0];
    if (!packet) throw new Error("Missing packet");
    const done = packet.signers.reduce(
      (p, s) => simulateSignatureAction(simulateSignatureAction(p, s.side, "view"), s.side, "sign"),
      packet,
    );
    const original = CONTRACTS.find((c) => c.id === packet.contractId);
    const result = repositoryRows([], [], [done]).find((r) => r.id === packet.contractId);
    expect(result?.stage).toBe("Active");
    expect(result?.contract?.executionDate).toBe(DEMO_AS_OF);
    expect(original?.stage).toBe("Signature");
  });
  it("retains immutable file revisions and rejects invalid uploads", () => {
    const first = addRepositoryFile(state, revision, "Schedule");
    const file = first.files.at(-1);
    if (!file) throw new Error("Missing file");
    const second = addRepositoryFile(
      first,
      { ...revision, name: "pricing-v2.csv", text: "Material,Price\nA,120" },
      "Schedule",
      file.id,
    );
    expect(second.files.at(-1)?.revisions.map((r) => r.version)).toEqual([1, 2]);
    expect(first.files.at(-1)?.revisions).toHaveLength(1);
    expect(second.files.at(-1)?.revisions[0]?.text).toBe("Material,Price\nA,100");
    expect(repositoryUploadErrors({ name: "script.exe", size: 30 })).toHaveLength(1);
    expect(repositoryUploadErrors({ name: "empty.pdf", size: 0 })).toHaveLength(1);
    expect(repositoryUploadErrors({ name: "large.pdf", size: 5 * 1024 * 1024 + 1 })).toHaveLength(
      1,
    );
    expect(addRepositoryFile(state, { ...revision, bytes: 0 }, "Schedule")).toBe(state);
  });
  it("archive requires a reason and preserves records while blocking uploads", () => {
    expect(archiveRepository(state, "")).toBe(state);
    const archived = archiveRepository(state, "Superseded record");
    expect(archived.archived).toBe(true);
    expect(archived.files).toEqual(state.files);
    expect(addRepositoryFile(archived, revision, "Schedule")).toBe(archived);
    expect(archiveRepository(archived, "").archived).toBe(false);
  });
  it("requires active agreements and dates in term for amendment proposals", () => {
    const amendment: RepositoryAmendment = {
      id: "AMD-1",
      title: "Scope update",
      reason: "Add another delivery location",
      effectiveDate: row.start,
      status: "Draft",
      events: [],
    };
    expect(repositoryAmendmentErrors(row, amendment)).toEqual([]);
    expect(repositoryAmendmentErrors({ ...row, stage: "Authoring" }, amendment)).toHaveLength(1);
    expect(
      repositoryAmendmentErrors(row, { ...amendment, effectiveDate: "2099-01-01" }),
    ).toHaveLength(1);
    expect(repositoryAmendmentErrors(row, { ...amendment, title: "" })).toHaveLength(1);
    const draft = saveRepositoryAmendment(state, row, amendment);
    expect(transitionRepositoryAmendment(draft, amendment.id, "review")).toBe(draft);
    const review = transitionRepositoryAmendment(draft, amendment.id, "submit");
    const done = transitionRepositoryAmendment(review, amendment.id, "review");
    expect(done.amendments[0]?.status).toBe("Reviewed");
    expect(row.contract?.value).toBe(row.value);
    expect(draft.amendments[0]?.status).toBe("Draft");
    expect(done.files).toEqual(state.files);
  });
  it("requires administrative ownership without modifying contractual values", () => {
    expect(repositoryMetadataErrors({ ...state, owner: "" })).toHaveLength(1);
    expect(repositoryMetadataErrors({ ...state, businessUnit: "" })).toHaveLength(1);
    expect(repositoryMetadataErrors(state)).toEqual([]);
  });
});
