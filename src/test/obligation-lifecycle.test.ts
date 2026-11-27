import { describe, expect, it } from 'vitest';
import { projectObligations } from '@/lib/obligation-lifecycle';
import type { ObligationRecord, RepositoryRow, RepositoryState } from '@/data/contracts';

const ob = (due: string, completed: string | null = null) => ({ id: 'O1', contract: { id: 'C1', title: 't', supplier: 's', start: '2026-01-01', end: '2026-12-31', stage: 'Active' }, due, completed, status: 'Upcoming' }) as unknown as ObligationRecord;
const row = (stage: string, end = '2026-12-31') => ({ id: 'C1', stage, start: '2026-01-01', end }) as RepositoryRow;
const amend = (status: string) => [{ id: 'C1', changes: [{ kind: 'Amendment', status }] }] as unknown as RepositoryState[];

describe('contract status drives obligations', () => {
  it('closed or terminated stops open obligations', () => {
    expect(projectObligations([ob('2026-11-01')], [row('Closed')], [])[0]?.status).toBe('Not required');
    expect(projectObligations([ob('2026-11-01')], [row('Terminated')], [])[0]?.status).toBe('Not required');
  });
  it('keeps completed history', () => expect(projectObligations([ob('2026-05-01', '2026-05-01')], [row('Closed')], [])[0]?.status).toBe('Upcoming'));
  it('pauses during an amendment under review', () => expect(projectObligations([ob('2026-11-01')], [row('Active')], amend('In review'))[0]?.status).toBe('Paused'));
  it('flags due dates after the contract ends', () => expect(projectObligations([ob('2027-03-01')], [row('Active')], [])[0]?.status).toBe('Outside term'));
  it('renewal extends the term so later dates stay due', () => {
    const [o] = projectObligations([ob('2027-03-01')], [row('Active', '2027-12-31')], []);
    expect(o?.status).toBe('Upcoming'); expect(o?.contract.end).toBe('2027-12-31');
  });
});
