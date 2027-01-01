import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createDuelVocabulary, defaultDuelChallenge, type Rule } from '@firstmatch/shared';

import { addBlank, botOf, deleteDraft, draftsOf, replaceDraft, type Drafts } from './draft.ts';
import { botToPlay, change, open, ruleNumbersOf, startEditing, undo } from './editing.ts';

const vocabulary = createDuelVocabulary(defaultDuelChallenge.settings);
const always = (action: string): Rule => ({
  join: 'and',
  conditions: [{ check: 'always' }],
  action,
});
const drafts = draftsOf([always('goHome'), always('goToTurnip')]);
const start = startEditing(drafts);
const withAction = (list: Drafts, id: number, action: string) =>
  list.flatMap((draft) => (draft.id === id ? replaceDraft(list, { ...draft, action }) : []));

test('each change can be undone, back to the list the screen opened with', () => {
  const changed = change(change(start, withAction(drafts, 1, 'wait')), deleteDraft(drafts, 2));
  const once = undo(changed);
  assert.deepEqual(
    botOf(once.drafts).map(({ action }) => action),
    ['wait', 'goToTurnip'],
  );
  assert.deepEqual(undo(once), start);
  assert.equal(undo(start), start);
});

test('choosing what is chosen already is no change to undo', () => {
  assert.equal(change(start, withAction(drafts, 1, 'goHome')), start);
});

test('a rule that is deleted is not open any more, and undoing an addition closes it', () => {
  const opened = open(start, 2, { kind: 'action' });
  assert.equal(change(opened, deleteDraft(drafts, 2)).openId, null);
  assert.equal(change(opened, withAction(drafts, 2, 'wait')).openId, 2);
  const added = addBlank(drafts, vocabulary);
  assert.equal(undo(open(change(start, added.drafts), added.id, null)).openId, null);
});

test('nothing is played while a rule is open', () => {
  assert.equal(botToPlay(open(start, 1, null)), null);
  assert.deepEqual(botToPlay(start), botOf(drafts));
});

test('an unfinished rule is not played, and the others keep their place on the screen', () => {
  const { drafts: withBlank } = addBlank(drafts, vocabulary);
  assert.deepEqual(botToPlay(startEditing(withBlank)), botOf(drafts));
  assert.deepEqual(ruleNumbersOf(withBlank), [1, 3]);
});
