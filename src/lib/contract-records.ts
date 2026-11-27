import {
  SUPPLIER_PROFILES, repositoryRows,
  type AuthoringDraft, type ApprovalRecord, type SignaturePacket,
  type NegotiationSession, type RepositoryState, type DemoRequest, type MaterialPrice,
} from '@/data/contracts';
import { DEMO_PRICE_SHEETS, type PriceSheetRecord } from '@/lib/price-sheets';

export interface RecordInput {
  priceSheets?: PriceSheetRecord[];
  drafts: AuthoringDraft[]; approvals: ApprovalRecord[]; signaturePackets: SignaturePacket[];
  negotiations: NegotiationSession[]; repositoryRecords: RepositoryState[];
  requests: DemoRequest[]; prices: MaterialPrice[];
}

/** Read-only hierarchy; existing workflow snapshots remain their authoritative sources. */
export function contractRecords(input: RecordInput) {
  const contracts = repositoryRows(input.drafts, input.approvals, input.signaturePackets, input.negotiations, input.repositoryRecords).map(row => {
    const supplierId = SUPPLIER_PROFILES.find(s => s.name === row.supplier)?.id ?? null;
    const administrative = input.repositoryRecords.find(r => r.id === row.id) ?? null;
    const request = input.requests.find(r => r.id === row.draft?.requestId) ?? null;
    const negotiation = input.negotiations.find(n => n.id === row.id);
    const approval = input.approvals.find(a => a.id === row.id);
    const signatures = input.signaturePackets.filter(p => p.contractId === row.id);
    return {
      ...row, supplierId,
      recordKind: row.draft && !signatures.some(p => p.status === 'Executed') ? 'ContractDraft' : 'Contract',
      metadata: { contract: row.contract, draft: row.draft, administrative, request },
      versions: {
        authoring: row.draft?.versions ?? [],
        files: administrative?.files ?? [],
        negotiation: negotiation?.snapshots ?? [],
        approval: approval?.submissions ?? [],
        signature: signatures,
        changes: administrative?.changes ?? [],
        renewals: administrative?.renewalActivations ?? [],
      },
      priceSheetId: input.prices.some(p => p.agreementId === row.id) ? `PS-${row.id}` : null,
    };
  });
  const priceSheets = [...new Set(input.prices.map(p => p.agreementId))].map(contractId => ({
    ...(input.priceSheets ?? DEMO_PRICE_SHEETS).find(s => s.contractId === contractId),
    id: `PS-${contractId}`, contractId,
    contract: contracts.find(c => c.id === contractId) ?? null,
    lines: input.prices.filter(p => p.agreementId === contractId),
  }));
  const suppliers = SUPPLIER_PROFILES.map(s => ({
    ...s, contracts: contracts.filter(c => c.supplierId === s.id),
  }));
  return { suppliers, contracts, priceSheets };
}