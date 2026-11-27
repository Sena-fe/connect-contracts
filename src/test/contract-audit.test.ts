import { describe, expect, it } from "vitest";
import { DEMO_APPROVAL_RECORDS, DEMO_NEGOTIATIONS, DEMO_SIGNATURE_PACKETS, newRepositoryState, repositoryRows, newAuthoringDraft, saveDraftVersion, voidSignaturePacket, reissueSignaturePacket } from "@/data/contracts";
import { contractAuditTimeline, filterContractAudit } from "@/lib/contract-audit";

const rows = repositoryRows([], DEMO_APPROVAL_RECORDS, DEMO_SIGNATURE_PACKETS, DEMO_NEGOTIATIONS);
describe("contract audit timeline", () => {
  it("scopes approvals and redlines to their contract and preserves snapshot wording", () => {
    const session = DEMO_NEGOTIATIONS[0];
    const approval = DEMO_APPROVAL_RECORDS[0];
    if (!session || !approval) throw new Error("Missing demo sources");
    const row = rows.find(r => r.id === session.id);
    const approvalRow = rows.find(r => r.id === approval.id);
    if (!row || !approvalRow) throw new Error("Missing demo rows");
    const timeline = contractAuditTimeline(row, newRepositoryState(row), DEMO_NEGOTIATIONS, DEMO_APPROVAL_RECORDS, DEMO_SIGNATURE_PACKETS);
    const snapshot = timeline.find(e => e.id === `round-${session.id}-1`);
    expect(snapshot?.actor).toBe(session.snapshots[0]?.actor);
    expect(snapshot?.details[0]).toContain(session.snapshots[0]?.clauses[0]?.original);
    expect(timeline.some(e => e.category === "Approvals")).toBe(false);
    const review = contractAuditTimeline(approvalRow, newRepositoryState(approvalRow), DEMO_NEGOTIATIONS, DEMO_APPROVAL_RECORDS, DEMO_SIGNATURE_PACKETS);
    expect(review.find(e => e.id === `approval-${approval.id}-1`)?.title).toBe("Submitted for approval");
  });
  it("retains signature events from voided and replacement attempts", () => {
    const seed = DEMO_SIGNATURE_PACKETS[0];
    if (!seed) throw new Error("Missing signature packet");
    const old = voidSignaturePacket(seed, "Correct signer");
    const replacement = reissueSignaturePacket(old);
    const row = rows.find(r => r.id === seed.contractId);
    if (!row || !replacement) throw new Error("Missing replacement");
    const events = contractAuditTimeline(row, newRepositoryState(row), [], [], [old, replacement]);
    expect(events.filter(e => e.category === "Signatures")).toHaveLength(old.events.length + replacement.events.length);
    expect(events.some(e => e.title === "Envelope voided · simulated")).toBe(true);
    expect(events.some(e => e.title === "Replacement packet prepared" && e.reference.includes("attempt 2"))).toBe(true);
    expect(new Set(events.map(e => e.id)).size).toBe(events.length);
  });
  it("shows saved changes without inventing dates or changing immutable copies", () => {
    const first = saveDraftVersion(newAuthoringDraft("D-audit"), "Initial copy");
    const second = saveDraftVersion({ ...first, value: "400000" }, "Revised value");
    const row = repositoryRows([second], [], []).find(r => r.id === second.id);
    if (!row) throw new Error("Missing authored row");
    const events = contractAuditTimeline(row, newRepositoryState(row), [], [], []);
    const revision = events.find(e => e.id === "version-D-audit-2");
    expect(revision?.date).toBeNull();
    expect(revision?.details).toContain("value: 250000 → 400000");
    expect(first.versions[0]?.content.value).toBe("250000");
    expect(filterContractAudit(events, "Changes", "400000").map(e => e.id)).toContain("version-D-audit-2");
    expect(filterContractAudit(events, "Signatures", "")).toEqual([]);
  });
});