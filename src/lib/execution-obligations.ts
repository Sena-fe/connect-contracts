import { DEMO_AS_OF, newObligation, obligationStatus, type ObligationRecord, type SignaturePacket } from "@/data/contracts";

/** Clause keyword → obligation registered when a contract is executed. */
const RULES: { match: RegExp; type: string; detail: string; party: string; frequency: string; months: number }[] = [
  { match: /service level|sla/i, type: "Service level", detail: "Report service-level performance against agreed targets", party: "Supplier", frequency: "Monthly", months: 1 },
  { match: /insurance/i, type: "Certificate", detail: "Provide current certificate of insurance", party: "Supplier", frequency: "Annual", months: 1 },
  { match: /data protection|privacy|gdpr/i, type: "Compliance", detail: "Confirm data processing safeguards and sub-processor list", party: "Supplier", frequency: "Annual", months: 3 },
  { match: /audit/i, type: "Audit", detail: "Schedule contractual audit right review", party: "Buyer", frequency: "Annual", months: 6 },
  { match: /payment|invoice/i, type: "Payment", detail: "Pay approved invoices within agreed payment terms", party: "Buyer", frequency: "Monthly", months: 1 },
];

function addMonths(date: string, m: number) {
  const d = new Date(`${date}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + m); return d.toISOString().slice(0, 10);
}

/** Obligations to register when a packet becomes Executed. Returns [] if the contract already has obligations or isn't executed.
 *  Due dates count from the later of signing and the contract start, so nothing falls due before the term begins. */
export function obligationsFromExecution(packet: SignaturePacket, existing: ObligationRecord[], end: string, contractStart = ""): ObligationRecord[] {
  if (packet.status !== "Executed" || existing.some(o => o.contract.id === packet.contractId)) return [];
  const signed = packet.executionDate ?? DEMO_AS_OF;
  const start = /^\d{4}-\d{2}-\d{2}$/.test(contractStart) && contractStart > signed ? contractStart : signed;
  const contract = { id: packet.contractId, title: packet.title, supplier: packet.supplier, start, end, stage: "Active" as const };
  const matched = packet.document.flatMap(clause => {
    const rule = RULES.find(r => r.match.test(clause.name));
    return rule ? [{ rule, clause }] : [];
  }).filter((x, n, all) => all.findIndex(y => y.rule === x.rule) === n);
  const items = matched.length ? matched : [{ rule: { type: "Performance review", detail: "Hold first contract performance review with the supplier", party: "Buyer", frequency: "Quarterly", months: 3 }, clause: { name: "Contract governance" } }];
  return items.map(({ rule, clause }, n) => {
    const due = addMonths(start, rule.months);
    const o = newObligation(`O-${packet.contractId}-${n + 1}`, contract);
    return {
      ...o, type: rule.type, detail: rule.detail, clauseRef: clause.name, party: rule.party, frequency: rule.frequency,
      owner: packet.owner, reviewer: packet.owner, due, originalDue: due, status: obligationStatus(due, null),
      events: [{ sequence: 1, at: signed, actor: "Connect", action: "Obligation registered", note: `From executed clause "${clause.name}"` }],
    };
  });
}
