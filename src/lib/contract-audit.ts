import type { ApprovalRecord, NegotiationSession, RepositoryRow, RepositoryState, SignaturePacket } from "@/data/contracts";

export const AUDIT_CATEGORIES = ["Changes", "Redlines", "Approvals", "Signatures"] as const;
export type AuditCategory = typeof AUDIT_CATEGORIES[number];
export interface ContractAuditEvent {
  id: string;
  category: AuditCategory;
  date: string | null;
  actor: string;
  title: string;
  reference: string;
  note: string;
  details: string[];
}
export function contractAuditTimeline(row: RepositoryRow, state: RepositoryState, negotiations: NegotiationSession[], approvals: ApprovalRecord[], packets: SignaturePacket[]): ContractAuditEvent[] {
  const events: ContractAuditEvent[] = [];
  const add = (event: ContractAuditEvent) => events.push(event);
  if (state.id === row.id) {
    (state.renewalActivations??[]).forEach(r=>add({id:r.id,category:'Changes',date:r.at,actor:r.owner,title:'Renewal activated · simulated',reference:`${r.id} · v${r.baseVersion+1}`,note:r.rationale,details:[`Term end: ${r.before.end} → ${r.terms.end}`,`Committed value: ${r.before.value} → ${r.terms.value}`,`Payment days: ${r.before.paymentTerms} → ${r.terms.paymentTerms}`,`Approved copy v${r.reviewVersion}`]}));
    (state.changes ?? []).forEach(change => change.events.forEach((e, i) => add({ id: `change-${change.id}-${change.events.length-i}`, category: 'Changes', date: e.at, actor: 'Contract manager · simulated', title: e.action, reference: change.id, note: e.note || change.reason, details: [change.title, `Effective ${change.effectiveDate}`, ...Object.keys(change.terms).filter(key => change.before[key as keyof typeof change.terms] !== change.terms[key as keyof typeof change.terms]).map(key => `${key}: ${change.before[key as keyof typeof change.terms]} → ${change.terms[key as keyof typeof change.terms]}`)] })));
    state.activity.forEach((note, i) => add({ id: `repository-${row.id}-${state.activity.length - i}`, category: "Changes", date: null, actor: "Not recorded", title: note.split(" · ")[0] ?? "Repository change", reference: row.id, note, details: [] }));
    state.files.forEach(file => file.revisions.forEach(revision => add({ id: `file-${file.id}-${revision.version}`, category: "Changes", date: revision.at || null, actor: "Not recorded", title: revision.version === 1 ? "File registered" : "File revision saved", reference: `${file.id} · v${revision.version}`, note: revision.note, details: [revision.name, `${file.kind} · ${revision.bytes} bytes`] })));
    state.amendments.forEach(amendment => amendment.events.forEach((note, i) => add({ id: `amendment-${amendment.id}-${amendment.events.length - i}`, category: "Changes", date: null, actor: "Not recorded", title: "Amendment activity", reference: amendment.id, note, details: [amendment.title, amendment.reason, `Proposed effective date: ${amendment.effectiveDate} (not an event date)`] })));
  }
  if (row.draft) {
    row.draft.activity.forEach((note, i) => add({ id: `draft-${row.id}-${row.draft?.activity.length ?? 0}-${i}`, category: "Changes", date: null, actor: "Not recorded", title: "Authoring activity", reference: row.id, note, details: [] }));
    row.draft.versions.forEach((version, i, versions) => {
      const previous = versions[i - 1]?.content;
      const details = previous ? (["title", "supplier", "entity", "value", "start", "end", "law", "paymentDays", "scope"] as const).filter(key => previous[key] !== version.content[key]).map(key => `${key}: ${previous[key]} → ${version.content[key]}`) : ["Initial saved document copy"];
      version.content.clauses.forEach(clause => { const before = previous?.clauses.find(c => c.id === clause.id); if (!before || before.text !== clause.text) details.push(`${clause.name}\nBefore: ${before?.text ?? "Not in previous copy"}\nAfter: ${clause.text}`); });
      previous?.clauses.filter(c => !version.content.clauses.some(next => next.id === c.id)).forEach(c => details.push(`Removed clause: ${c.name}\n${c.text}`));
      add({ id: `version-${row.id}-${version.version}`, category: "Changes", date: null, actor: "Not recorded", title: "Authoring version saved", reference: `Authoring v${version.version}`, note: version.note, details });
    });
  }
  negotiations.filter(n => n.id === row.id).forEach(session => {
    session.activity.forEach((note, i) => add({ id: `negotiation-${session.id}-${session.activity.length - i}`, category: "Redlines", date: null, actor: "Not recorded", title: "Negotiation activity", reference: session.id, note, details: [] }));
    session.snapshots.forEach(snapshot => add({ id: `round-${session.id}-${snapshot.version}`, category: "Redlines", date: null, actor: snapshot.actor, title: "Redline round snapshot", reference: `Round ${snapshot.round} · snapshot v${snapshot.version}`, note: snapshot.note, details: snapshot.clauses.map(c => `${c.name} · ${c.decision}\nOriginal: ${c.original}\nProposed: ${c.proposed}\nResolved: ${c.resolved || "Unresolved"}${c.comments.length ? `\nComments: ${c.comments.map(m => `${m.who}: ${m.text}`).join("; ")}` : ""}`) }));
  });
  approvals.filter(a => a.id === row.id).forEach(approval => {
    approval.events.forEach(e => add({ id: `approval-${approval.id}-${e.sequence}`, category: "Approvals", date: null, actor: e.who, title: e.action, reference: `Approval v${e.version} · event #${e.sequence}`, note: e.note, details: [] }));
    approval.submissions.forEach(submission => add({ id: `submission-${approval.id}-${submission.version}`, category: "Approvals", date: null, actor: "Not recorded", title: "Approval document snapshot", reference: `Approval v${submission.version}`, note: submission.note, details: submission.document.map(c => `${c.name}\n${c.text}`) }));
  });
  packets.filter(p => p.contractId === row.id).forEach(packet => packet.events.forEach(e => add({ id: `signature-${packet.id}-${e.sequence}`, category: "Signatures", date: e.at || null, actor: e.who, title: e.action, reference: `${packet.id} · attempt ${packet.attempt} · v${packet.version} · event #${e.sequence}`, note: e.note, details: [] })));
  return events.sort((a, b) => a.date && b.date ? b.date.localeCompare(a.date) : a.date ? -1 : b.date ? 1 : 0);
}

export function filterContractAudit(events: ContractAuditEvent[], category: string, query: string) {
  const term = query.trim().toLowerCase();
  return events.filter(e => (category === "All" || e.category === category) && [e.title, e.actor, e.reference, e.note, ...e.details].join(" ").toLowerCase().includes(term));
}