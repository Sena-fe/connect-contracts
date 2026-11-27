import { DEMO_AS_OF, negotiationSnapshot, type NegotiationSession } from '@/data/contracts';
import type { Persona } from '@/lib/personas';

export const wordingFingerprint = (s: NegotiationSession) => JSON.stringify(s.clauses.map(c => [c.id, c.resolved, c.decision]));
export function legalCleared(s: NegotiationSession) {
  return s.collaboration?.state === 'Validated' && s.collaboration.fingerprint === wordingFingerprint(s);
}
export function reviewTurn(s: NegotiationSession, persona: Persona) {
  return s.status === 'Buyer review' && (persona === 'Buyer' ? s.collaboration?.state !== 'With Legal' : persona === 'Legal' && s.collaboration?.state === 'With Legal');
}
export function sendRoundToLegal(s: NegotiationSession, note: string): NegotiationSession {
  if (s.status !== 'Buyer review' || !note.trim() || s.collaboration?.state === 'With Legal') return s;
  const next: NegotiationSession = { ...s, collaboration: { state: 'With Legal', note: note.trim(), fingerprint: wordingFingerprint(s), startedAt: DEMO_AS_OF } };
  return { ...next, snapshots: [...s.snapshots, negotiationSnapshot(next, 'Buyer', `Sent to Legal: ${note.trim()}`)], activity: [`Buyer → Legal · round ${s.round}: ${note.trim()}`, ...s.activity] };
}
export function returnRoundToBuyer(s: NegotiationSession, note: string, validated: boolean): NegotiationSession {
  if (s.status !== 'Buyer review' || s.collaboration?.state !== 'With Legal' || !note.trim()) return s;
  if (validated && (s.clauses.some(c => c.decision === 'Pending' || !c.resolved.trim()) || !s.clauses.length)) return s;
  const next: NegotiationSession = { ...s, collaboration: { ...s.collaboration, state: validated ? 'Validated' : 'Returned to Buyer', note: note.trim(), fingerprint: wordingFingerprint(s), completedAt: DEMO_AS_OF } };
  return { ...next, snapshots: [...s.snapshots, negotiationSnapshot(next, 'Legal', `${validated ? 'Validated' : 'Changes proposed'}: ${note.trim()}`)], activity: [`Legal → Buyer · ${validated ? 'validated' : 'changes proposed'} · ${note.trim()}`, ...s.activity] };
}
export function supplierResponse(s: NegotiationSession, proposals: Record<string, string>, note: string): NegotiationSession {
  if (s.status !== 'Awaiting supplier' || !note.trim() || s.clauses.some(c => !(proposals[c.id] ?? c.resolved).trim())) return s;
  if (Object.keys(proposals).some(id => !s.clauses.some(c => c.id === id))) return s;
  const clauses = s.clauses.map(c => {
    const original = c.resolved || c.original;
    const proposed = (proposals[c.id] ?? original).trim();
    return { ...c, original, proposed, resolved: original === proposed ? original : '', decision: original === proposed ? 'Accepted' as const : 'Pending' as const };
  });
  const changed = clauses.some(c => c.original !== c.proposed);
  const next: NegotiationSession = { ...s, clauses, completedAt: changed ? undefined : DEMO_AS_OF, status: changed ? 'Buyer review' : 'Agreed', round: s.round + 1, ...(changed ? { collaboration: { state: 'With Legal' as const, note: note.trim(), fingerprint: '', startedAt: DEMO_AS_OF } } : {}) };
  return { ...next, snapshots: [...s.snapshots, negotiationSnapshot(next, 'Supplier', note.trim())], activity: [changed ? `Supplier → Legal · changes for review: ${note.trim()}` : `Supplier → Buyer · agreement confirmed: ${note.trim()}`, ...s.activity] };
}
/** Whose move it is in a negotiation, for lists and handoff prompts. */
export function turnOwner(s: Pick<NegotiationSession, 'status' | 'collaboration'>): 'Buyer' | 'Legal' | 'Supplier' | 'Approvers' | 'Nobody' {
  if (s.status === 'Awaiting supplier') return 'Supplier';
  if (s.status === 'In approval') return 'Approvers';
  if (s.status === 'Approved') return 'Nobody';
  if (s.status === 'Buyer review' && s.collaboration?.state === 'With Legal') return 'Legal';
  return 'Buyer';
}
