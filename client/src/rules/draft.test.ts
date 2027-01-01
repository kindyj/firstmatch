import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  checkBot,
  createDuelVocabulary,
  defaultDuelChallenge,
  duelLimits,
  type Rule,
} from '@firstmatch/shared';

import {
  addBlank,
  botOf,
  canAddCondition,
  defaultCondition,
  deleteCondition,
  deleteDraft,
  draftsOf,
  finishedRule,
  isSameBot,
  moveDraft,
  numbersFor,
  offersOf,
  replaceDraft,
  setCheck,
  setComparison,
  setNumber,
  type DraftRule,
  type Drafts,
} from './draft.ts';

const { settings } = defaultDuelChallenge;
const limits = duelLimits(settings);
const starting = duelLimits(settings, ['always', 'myBag', 'nearestGold']);
const vocabulary = createDuelVocabulary(settings);

const always = (action: string): Rule => ({
  join: 'and',
  conditions: [{ check: 'always' }],
  action,
});
const three = draftsOf([always('wait'), always('goHome'), always('goToTurnip')]);
const actionsOf = (drafts: Drafts) => drafts.map(({ action }) => action);
const blank: DraftRule = { id: 1, join: 'and', conditions: [], action: null };
const near: DraftRule = {
  id: 1,
  join: 'and',
  conditions: [{ check: 'rival', comparison: 'moreThan', number: 2 }],
  action: 'wait',
};

test('a bot goes into drafts and comes back the same', () => {
  const bot = [always('wait'), always('goHome')];
  assert.ok(isSameBot(botOf(draftsOf(bot)), bot));
});

test('every check starts with a condition that is legal', () => {
  for (const check of Object.keys(vocabulary.checks)) {
    const rule = { join: 'and', conditions: [defaultCondition(vocabulary, check)], action: 'wait' };
    assert.ok(checkBot([rule], limits).isAccepted, check);
  }
});

test('a new rule is blank, goes above a last rule that always fits, and is not in the bot', () => {
  const added = addBlank(three, starting.vocabulary);
  assert.deepEqual(actionsOf(added.drafts), ['wait', 'goHome', null, 'goToTurnip']);
  assert.equal(added.drafts.find(({ id }) => id === added.id)?.action, null);
  assert.deepEqual(botOf(added.drafts), botOf(three));
  assert.deepEqual(actionsOf(addBlank([near], vocabulary).drafts), ['wait', null]);
  assert.deepEqual(actionsOf(addBlank([], vocabulary).drafts), [null]);
});

test('a rule is finished once it has something to check and something to do', () => {
  assert.equal(finishedRule(blank), null);
  const checking = setCheck(blank, 0, 'myBag', vocabulary);
  assert.equal(finishedRule(checking), null);
  assert.equal(finishedRule({ ...blank, action: 'goHome' }), null);
  const finished = finishedRule({ ...checking, action: 'goHome' });
  assert.ok(checkBot([finished], starting).isAccepted);
});

test('a rule moves to a place, and not past an end', () => {
  const [first] = three;
  assert.ok(first);
  assert.deepEqual(actionsOf(moveDraft(three, first.id, 1)), ['goHome', 'wait', 'goToTurnip']);
  assert.deepEqual(actionsOf(moveDraft(three, first.id, 9)), ['goHome', 'goToTurnip', 'wait']);
  assert.deepEqual(moveDraft(three, first.id, -1), three);
  assert.deepEqual(moveDraft(three, 99, 0), three);
});

test('one rule is deleted or replaced, and the others stay', () => {
  assert.deepEqual(actionsOf(deleteDraft(three, 2)), ['wait', 'goToTurnip']);
  const changed = replaceDraft(three, { ...near, id: 2, action: 'chaseRival' });
  assert.deepEqual(actionsOf(changed), ['wait', 'chaseRival', 'goToTurnip']);
});

test('conditions are added up to the limit, and the last one cannot be deleted', () => {
  let draft = near;
  while (canAddCondition(draft, limits)) {
    draft = setCheck(draft, draft.conditions.length, 'myBag', vocabulary);
  }
  assert.equal(draft.conditions.length, limits.maxConditionsPerRule);
  assert.ok(checkBot(botOf([draft]), limits).isAccepted);
  for (let count = 0; count < 9; count++) draft = deleteCondition(draft, 0);
  assert.equal(draft.conditions.length, 1);
});

test('nothing is added to a blank rule or beside a condition that always holds', () => {
  assert.ok(!canAddCondition(blank, limits));
  assert.ok(!canAddCondition(setCheck(blank, 0, 'always', vocabulary), limits));
});

test('a rule left with one condition is joined by "and"', () => {
  const pair = setCheck({ ...near, join: 'or' }, 1, 'myBag', vocabulary);
  assert.equal(pair.join, 'or');
  assert.equal(deleteCondition(pair, 1).join, 'and');
});

test('"always" is on offer only to a condition that is alone', () => {
  const pair = setCheck(near, 1, 'myBag', vocabulary);
  assert.ok(offersOf(blank, 0, vocabulary).includes('always'));
  assert.ok(offersOf(near, 0, vocabulary).includes('always'));
  assert.ok(!offersOf(near, 1, vocabulary).includes('always'));
  assert.ok(!offersOf(pair, 0, vocabulary).includes('always'));
  assert.deepEqual(offersOf(blank, 0, starting.vocabulary), ['always', 'myBag', 'nearestGold']);
});

test('a new check keeps the comparison and the number only where they still have a meaning', () => {
  assert.deepEqual(setCheck(near, 0, 'nearestGold', vocabulary).conditions, [
    { check: 'nearestGold', comparison: 'moreThan', number: 2 },
  ]);
  assert.deepEqual(setCheck(near, 0, 'turnsLeft', vocabulary).conditions, [
    defaultCondition(vocabulary, 'turnsLeft'),
  ]);
  assert.deepEqual(setCheck(near, 0, 'always', vocabulary).conditions, [{ check: 'always' }]);
});

test('one condition changes its comparison or number, and the others stay', () => {
  const pair = setCheck(near, 1, 'myBag', vocabulary);
  const changed = setNumber(setComparison(pair, 1, 'lessThan', vocabulary), 1, 5);
  assert.deepEqual(changed.conditions, [
    near.conditions[0],
    { check: 'myBag', comparison: 'lessThan', number: 5 },
  ]);
});

test('a comparison never leaves a number beside it that means nothing', () => {
  const empty = setNumber(
    setComparison(setCheck(blank, 0, 'myBag', vocabulary), 0, 'exactly', vocabulary),
    0,
    0,
  );
  for (const comparison of ['atLeast', 'lessThan'] as const) {
    assert.ok(!numbersFor(vocabulary, 'myBag', comparison).includes(0));
    assert.equal(setComparison(empty, 0, comparison, vocabulary).conditions[0]?.number, 1);
  }
});
