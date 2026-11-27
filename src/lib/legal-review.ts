import { DEMO_AS_OF, draftContent, saveDraftVersion, type AuthoringDraft } from '@/data/contracts';

/** Return a saved Legal proposal without approving it or replacing earlier copies. */
export function returnDraftToProcurement(draft: AuthoringDraft, note: string): AuthoringDraft {
  if (!draft.legal || !note.trim() || draft.status === 'Negotiation' || draft.legal.status === 'Changes proposed') return draft;
  const latest = draft.versions.at(-1);
  const dirty = !latest || JSON.stringify(draftContent(draft)) !== JSON.stringify(latest.content);
  const saved = dirty ? saveDraftVersion(draft, `Legal proposal: ${note.trim()}`) : draft;
  return { ...saved, status: 'Draft', legal: { ...draft.legal, status: 'Changes proposed', version: saved.versions.length, note: note.trim(), completedAt: DEMO_AS_OF }, activity: [`Legal returned v${saved.versions.length} to Procurement: ${note.trim()} · simulated`, ...saved.activity] };
}