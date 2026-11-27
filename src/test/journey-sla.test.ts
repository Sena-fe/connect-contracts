import { describe, it, expect } from 'vitest';
import { contractJourney, journeyTiming, journeyTimingState, journeyProgress, contractSlaItems, type JourneyInput } from '@/lib/contract-journey';
import { DEFAULT_SLA } from '@/lib/contract-extras';
import { newAuthoringDraft, sendDraftToLegal, saveDraftVersion, validateDraftByLegal, DEMO_AS_OF, DEMO_SIGNATURE_PACKETS } from '@/data/contracts';

const input = (): JourneyInput => ({ id: 'D-SLA', stage: 'Authoring', requests: [], drafts: [{ ...newAuthoringDraft('D-SLA'), createdAt: '2026-10-14' }], negotiations: [], approvals: [], packets: [], obligations: [], slaTargets: DEFAULT_SLA, asOf: '2026-10-19' });
describe('Settings targets and dated contract journeys', () => {
  it('calculates due dates from recorded start plus configured calendar days', () => {
    expect(journeyTiming('2026-10-14', undefined, 5, '2026-10-19')).toMatchObject({ dueAt: '2026-10-19', days: 5, state: 'At risk' });
    expect(journeyTiming('2026-10-14', undefined, 2, '2026-10-19')).toMatchObject({ dueAt: '2026-10-16', state: 'Breached' });
  });
  it('updates ring health as time passes without granting or removing completion', () => {
    const a = contractJourney({ ...input(), asOf: '2026-10-17' });
    const b = contractJourney({ ...input(), asOf: '2026-10-18' });
    const c = contractJourney({ ...input(), asOf: '2026-10-20' });
    expect(journeyTimingState(a)).toBe('On track');
    expect(journeyTimingState(b)).toBe('At risk');
    expect(journeyTimingState(c)).toBe('Breached');
    expect(journeyProgress(a)).toEqual(journeyProgress(c));
  });
  it('Settings changes immediately update a contract due date and health', () => {
    const a = contractJourney(input());
    const b = contractJourney({ ...input(), slaTargets: { ...DEFAULT_SLA, draft: 2 } });
    expect(a.find(s => s.key === 'draft')?.timing?.dueAt).toBe('2026-10-19');
    expect(b.find(s => s.key === 'draft')?.timing?.dueAt).toBe('2026-10-16');
    expect(journeyTimingState(b)).toBe('Breached');
  });
  it('freezes completed duration and excludes it from active ring health', () => {
    expect(journeyTiming('2026-10-01', '2026-10-08', 5, '2026-10-19')?.days).toBe(7);
    const timing = journeyTiming('2026-10-01', '2026-10-08', 5, '2026-10-19');
    if (!timing) throw new Error('Timing missing');
    expect(journeyTimingState([{ key: 'legal', label: 'Legal', state: 'done', detail: '', timing }])).toBeUndefined();
  });
  it('does not fabricate dates for legacy, invalid, future or skipped steps', () => {
    expect(journeyTiming(undefined, undefined, 5, '2026-10-19')).toBeUndefined();
    expect(journeyTiming('2026-02-30', undefined, 5, '2026-10-19')).toBeUndefined();
    expect(journeyTiming('2026-10-20', undefined, 5, '2026-10-19')).toBeUndefined();
    const d = newAuthoringDraft('D-SLA'); delete d.createdAt;
    expect(contractJourney({ ...input(), drafts: [d] }).every(s => !s.timing)).toBe(true);
  });
  it('records draft creation and Legal handoff/completion on the demo clock', () => {
    const draft = newAuthoringDraft('D-SLA');
    const review = sendDraftToLegal(saveDraftVersion(draft, 'Ready'));
    expect(draft.createdAt).toBe(DEMO_AS_OF);
    expect(review.legal?.startedAt).toBe(DEMO_AS_OF);
    expect(validateDraftByLegal(review).legal?.completedAt).toBe(DEMO_AS_OF);
    const steps = contractJourney({ ...input(), drafts: [review] });
    expect(steps.find(s => s.key === 'legal')?.state).toBe('current');
    expect(steps.find(s => s.key === 'legal')?.timing?.dueAt).toBe('2026-10-22');
  });
  it('uses sent/execution dates for signature and excludes closed contracts', () => {
    const seed = DEMO_SIGNATURE_PACKETS[0];
    if (!seed) throw new Error('Signature fixture missing');
    const packet = { ...seed, sentAt: '2026-10-10' };
    const i = { ...input(), drafts: [], packets: [packet] };
    expect(contractSlaItems([{ id: packet.contractId, title: packet.title, stage: 'Signature' }], i)[0]).toMatchObject({ days: 9, target: 5, state: 'Breached' });
    expect(contractSlaItems([{ id: packet.contractId, title: packet.title, stage: 'Closed' }], i)).toEqual([]);
  });
});