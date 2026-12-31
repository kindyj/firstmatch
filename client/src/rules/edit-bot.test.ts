import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  checkBot,
  createDuelVocabulary,
  defaultDuelChallenge,
  describeRule,
  duelLimits,
  type Bot,
  type Rule,
} from '@firstmatch/shared';

import {
  addCondition,
  addRule,
  checkOptions,
  defaultCondition,
  deleteCondition,
  deleteRule,
  moveRule,
  offersOf,
  replaceRule,
  setCheck,
  setComparison,
  setNumber,
} from './edit-bot.ts';

const limits = duelLimits(defaultDuelChallenge.settings);
const starting = duelLimits(defaultDuelChallenge.settings, ['always', 'myBag', 'nearestGold']);
const vocabulary = createDuelVocabulary(defaultDuelChallenge.settings);

const always = (action: string): Rule => ({
  join: 'and',
  conditions: [{ check: 'always' }],
  action,
});
const actionsOf = (bot: Bot) => bot.map(({ action }) => action);
const three = [always('wait'), always('goHome'), always('goToTurnip')];

test('every check starts with a condition that is legal, with a number from its own list', () => {
  for (const check of Object.keys(vocabulary.checks)) {
    const rule = { join: 'and', conditions: [defaultCondition(vocabulary, check)], action: 'wait' };
    assert.ok(checkBot([rule], limits).isAccepted, check);
  }
});

test('a new rule is legal with the first checks, and goes above a last rule that always fits', () => {
  const added = addRule([always('goToTurnip')], starting);
  assert.equal(added.ruleIndex, 0);
  assert.equal(added.bot.length, 2);
  assert.equal(added.bot[1]?.action, 'goToTurnip');
  assert.ok(checkBot(added.bot, starting).isAccepted);

  const again = addRule(added.bot.slice(0, 1), starting);
  assert.equal(again.ruleIndex, 1);
  assert.equal(addRule([], starting).ruleIndex, 0);
});

test('a rule moves one place, and not past an end', () => {
  assert.deepEqual(actionsOf(moveRule(three, 1, 'up')), ['goHome', 'wait', 'goToTurnip']);
  assert.deepEqual(actionsOf(moveRule(three, 1, 'down')), ['wait', 'goToTurnip', 'goHome']);
  assert.deepEqual(moveRule(three, 0, 'up'), three);
  assert.deepEqual(moveRule(three, 2, 'down'), three);
});

test('one rule is deleted or replaced, and the others stay', () => {
  assert.deepEqual(actionsOf(deleteRule(three, 1)), ['wait', 'goToTurnip']);
  assert.deepEqual(actionsOf(replaceRule(three, 0, always('chaseRival'))), [
    'chaseRival',
    'goHome',
    'goToTurnip',
  ]);
});

test('conditions are added up to the limit, and the last one cannot be deleted', () => {
  let rule: Rule = {
    join: 'and',
    conditions: [defaultCondition(vocabulary, 'myBag')],
    action: 'wait',
  };
  for (let count = 0; count < 9; count++) rule = addCondition(rule, limits);
  assert.equal(rule.conditions.length, limits.maxConditionsPerRule);
  assert.ok(checkBot([rule], limits).isAccepted);
  for (let count = 0; count < 9; count++) rule = deleteCondition(rule, 0);
  assert.equal(rule.conditions.length, 1);
});

test('an added condition checks something the rule does not check yet', () => {
  const rule = addCondition(setCheck(always('wait'), 0, 'myBag', vocabulary), starting);
  assert.deepEqual(
    rule.conditions.map(({ check }) => check),
    ['myBag', 'nearestGold'],
  );
});

test('a rule left with one condition is joined by "and"', () => {
  const pair = addCondition(setCheck(always('wait'), 0, 'myBag', vocabulary), limits);
  assert.equal(deleteCondition({ ...pair, join: 'or' }, 1).join, 'and');
});

test('nothing is added beside a condition that always holds', () => {
  assert.deepEqual(addCondition(always('wait'), limits), always('wait'));
});

test('"always" is on offer only to a condition that is alone', () => {
  const alone = always('wait');
  const pair = addCondition(setCheck(alone, 0, 'rival', vocabulary), limits);
  assert.ok(offersOf(alone, vocabulary).includes('always'));
  assert.ok(!offersOf(pair, vocabulary).includes('always'));
  assert.deepEqual(offersOf(alone, starting.vocabulary), ['always', 'myBag', 'nearestGold']);
});

test('a new check keeps the comparison and the number only where they still have a meaning', () => {
  const near: Rule = {
    join: 'and',
    conditions: [{ check: 'rival', comparison: 'moreThan', number: 2 }],
    action: 'wait',
  };
  assert.deepEqual(setCheck(near, 0, 'nearestGold', vocabulary).conditions, [
    { check: 'nearestGold', comparison: 'moreThan', number: 2 },
  ]);
  const [late] = setCheck(near, 0, 'turnsLeft', vocabulary).conditions;
  assert.deepEqual(late, defaultCondition(vocabulary, 'turnsLeft'));
  assert.deepEqual(setCheck(near, 0, 'always', vocabulary).conditions, [{ check: 'always' }]);
});

test('one condition changes its comparison or number, and the others stay', () => {
  const pair = addCondition(setCheck(always('wait'), 0, 'myBag', vocabulary), limits);
  const changed = setNumber(setComparison(pair, 1, 'lessThan'), 1, 5);
  assert.deepEqual(changed.conditions[0], pair.conditions[0]);
  assert.equal(changed.conditions[1]?.comparison, 'lessThan');
  assert.equal(changed.conditions[1]?.number, 5);
});

test('the words on offer for a check promise no comparison and no number', () => {
  const near: Rule = {
    join: 'and',
    conditions: [{ check: 'nearestGold', comparison: 'moreThan', number: 3 }],
    action: 'wait',
  };
  for (const { id, label } of checkOptions(near, vocabulary)) {
    const chosen = setCheck(near, 0, id, vocabulary);
    const sentence = describeRule(vocabulary, chosen);
    assert.doesNotMatch(label, /\d|within|holds|than/, label);
    const said = vocabulary.checks[id]?.phrase ?? '';
    assert.ok(
      label.startsWith(said) && sentence.toLowerCase().includes(said),
      `${label}: ${sentence}`,
    );
  }
});
