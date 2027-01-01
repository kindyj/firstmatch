import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createDuelVocabulary, defaultDuelChallenge, type Rule } from '@firstmatch/shared';

import { addBlank, botOf, deleteDraft, draftsOf, replaceDraft, type Drafts } from './draft.ts';
import { addRule, change, forget, open, ruleNumbersOf, startEditing, undo } from './editing.ts';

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

test('an unfinished rule is not played, and the others keep their place on the screen', () => {
  const { drafts: withBlank } = addBlank(drafts, vocabulary);
  assert.deepEqual(botOf(withBlank), botOf(drafts));
  assert.deepEqual(ruleNumbersOf(withBlank), [1, 3]);
});

test('asking twice for a new rule gives one, and the second time opens it', () => {
  const once = addRule(start, vocabulary);
  assert.equal(once.drafts.length, 3);
  assert.equal(once.openId, 3);
  assert.deepEqual(addRule(once, vocabulary), once);
  assert.deepEqual(addRule(open(once, null, null), vocabulary), once);
});

test('a blank rule that was begun does not stand in the way of another', () => {
  const begun = change(
    addRule(start, vocabulary),
    withAction(addRule(start, vocabulary).drafts, 3, 'wait'),
  );
  assert.equal(addRule(begun, vocabulary).drafts.length, 4);
});

test('a rule taken out as if it was never there leaves every other change to undo', () => {
  const { drafts: withBlank, id } = addBlank(drafts, vocabulary);
  const changed = change(startEditing(withBlank), withAction(withBlank, 1, 'wait'));
  const begun = change(changed, withAction(changed.drafts, id, 'goHome'));
  const taken = forget(open(begun, id, null), id);
  assert.equal(taken.openId, null);
  assert.deepEqual(taken, { ...change(start, withAction(drafts, 1, 'wait')) });
  assert.deepEqual(undo(taken), start);
});
