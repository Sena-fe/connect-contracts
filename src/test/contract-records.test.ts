import { describe, expect, it } from 'vitest';
import { contractRecords, type RecordInput } from '@/lib/contract-records';
import { MATERIAL_PRICES, SUPPLIER_PROFILES, newAuthoringDraft, saveDraftVersion, newRepositoryState, repositoryRows } from '@/data/contracts';

const empty: RecordInput = { drafts: [], approvals: [], signaturePackets: [], negotiations: [], repositoryRecords: [], requests: [], prices: MATERIAL_PRICES };
describe('Supplier → Contract / ContractDraft → Price Sheet', () => {
  it('joins supplier IDs to their contracts', () => {
    const model = contractRecords(empty);
    const supplier = model.suppliers[0];
    expect(supplier?.id).toBe(SUPPLIER_PROFILES[0]?.id);
    expect(supplier?.contracts.length).toBeGreaterThan(0);
    expect(supplier?.contracts.every(c => c.supplierId === supplier.id && c.supplier === supplier.name)).toBe(true);
  });
  it('keeps draft metadata and immutable version content on one record', () => {
    const saved = saveDraftVersion(newAuthoringDraft('D-hierarchy'), 'First copy');
    const edited = { ...saved, title: 'Revised title' };
    const row = repositoryRows([edited], [], []).find(r => r.id === edited.id);
    if (!row) throw new Error('Draft missing');
    const admin = { ...newRepositoryState(row), notes: 'Buyer metadata' };
    const record = contractRecords({ ...empty, drafts: [edited], repositoryRecords: [admin] }).contracts.find(c => c.id === edited.id);
    expect(record?.recordKind).toBe('ContractDraft');
    expect(record?.metadata.draft?.title).toBe('Revised title');
    expect(record?.metadata.administrative?.notes).toBe('Buyer metadata');
    expect(record?.versions.authoring[0]?.content.title).toBe(saved.title);
    expect(record?.versions.files[0]?.revisions[0]?.version).toBe(1);
  });
  it('links every price sheet and its material lines to exactly one contract', () => {
    const model = contractRecords(empty);
    expect(model.priceSheets.length).toBeGreaterThan(0);
    for (const sheet of model.priceSheets) {
      expect(sheet.contract?.id).toBe(sheet.contractId);
      expect(sheet.contract?.priceSheetId).toBe(sheet.id);
      expect(sheet.lines.every(line => line.agreementId === sheet.contractId)).toBe(true);
    }
    expect(model.priceSheets.flatMap(s => s.lines)).toHaveLength(MATERIAL_PRICES.length);
  });
  it('retains unresolved relationships without inventing suppliers or contracts', () => {
    const draft = { ...newAuthoringDraft('D-unknown'), supplier: 'Unknown supplier' };
    const price = MATERIAL_PRICES[0];
    if (!price) throw new Error('Price missing');
    const model = contractRecords({ ...empty, drafts: [draft], prices: [{ ...price, agreementId: 'missing' }] });
    expect(model.contracts.find(c => c.id === draft.id)?.supplierId).toBeNull();
    expect(model.priceSheets[0]?.contract).toBeNull();
  });
});