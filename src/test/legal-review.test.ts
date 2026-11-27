import { expect, it } from 'vitest';
import { newAuthoringDraft, saveDraftVersion, sendDraftToLegal, isLegalValidated, sendAuthoringDraft } from '@/data/contracts';
import { returnDraftToProcurement } from '@/lib/legal-review';

it('Legal saves proposed changes, preserves the submitted copy, and returns the note without validation', () => {
  const sent = sendDraftToLegal(saveDraftVersion(newAuthoringDraft('D-legal-test'), 'Buyer copy'));
  const returned = returnDraftToProcurement({ ...sent, scope: 'Legal proposed scope' }, 'Procurement must confirm the revised scope');
  expect(returned.scope).toBe('Legal proposed scope');
  expect(returned.versions).toHaveLength(2);
  expect(returned.versions[0]?.content.scope).toBe(sent.scope);
  expect(returned.versions[1]?.content.scope).toBe('Legal proposed scope');
  expect(returned.legal).toMatchObject({ status: 'Changes proposed', version: 2, note: 'Procurement must confirm the revised scope' });
  expect(isLegalValidated(returned)).toBe(false);
  expect(sendAuthoringDraft(returned).status).toBe('Draft');
});
it('Legal cannot return a proposal without a note or prior submission', () => {
  const draft = newAuthoringDraft('D-legal-test');
  expect(returnDraftToProcurement(draft, 'Changes')).toBe(draft);
  const sent = sendDraftToLegal(saveDraftVersion(draft, 'Buyer copy'));
  expect(returnDraftToProcurement(sent, ' ')).toBe(sent);
});