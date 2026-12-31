import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeCheck, describeRule, numbersOf } from '../rules/index.ts';
import { testingSettings } from './testing-settings.ts';
import { createDuelVocabulary, duelLimits } from './vocabulary.ts';

const vocabulary = createDuelVocabulary(testingSettings);

test('a duel rule reads as a plain sentence', () => {
  const sentences = [
    describeRule(vocabulary, {
      join: 'and',
      conditions: [{ check: 'nearestGold', comparison: 'atMost', number: 4 }],
      action: 'goToGold',
    }),
    describeRule(vocabulary, {
      join: 'and',
      conditions: [
        { check: 'bagsCompared', comparison: 'lessThan' },
        { check: 'rival', comparison: 'moreThan', number: 1 },
        { check: 'rivalLead', comparison: 'atLeast', number: 1 },
      ],
      action: 'chaseRival',
    }),
    describeRule(vocabulary, {
      join: 'or',
      conditions: [
        { check: 'myBag', comparison: 'atLeast', number: 3 },
        { check: 'turnsLeft', comparison: 'lessThan', number: 20 },
      ],
      action: 'goHome',
    }),
  ];
  assert.deepEqual(sentences, [
    'If the nearest gold is within 4 steps, go to the nearest gold',
    "If my bag is lighter than the rival's and the rival is not within 1 step and the rival's lead is at least 1 point, chase the rival",
    'If my bag holds at least 3 or the turns left are under 20, go home',
  ]);
});

test('the numbers on offer follow the settings of the challenge', () => {
  const larger = createDuelVocabulary({
    ...testingSettings,
    fieldSizeSquares: 15,
    turnCount: 200,
    bagCapacityWeight: 8,
  });
  const numbersFor = (check: string) => {
    const numbers = larger.checks[check]?.numbers;
    assert.ok(numbers);
    return numbersOf(numbers);
  };
  assert.deepEqual(numbersFor('myBag'), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(numbersFor('turnsLeft').at(-1), 195);
  assert.equal(numbersFor('nearestGold').at(-1), 15);
});

test('no two checks and no two actions share a letter in a bot code', () => {
  for (const definitions of [vocabulary.checks, vocabulary.actions]) {
    const letters = Object.values(definitions).map(({ letter }) => letter);
    assert.equal(new Set(letters).size, letters.length);
    for (const letter of letters) assert.match(letter, /^[A-Z]$/);
  }
});

test('a list can name every check alone, each in words of its own', () => {
  const names = Object.keys(vocabulary.checks).map((check) => describeCheck(vocabulary, check));
  assert.equal(new Set(names).size, names.length);
  assert.equal(describeCheck(vocabulary, 'nearestTurnip'), 'the nearest turnip');
  assert.equal(describeCheck(vocabulary, 'myBag'), 'my bag');
  assert.equal(describeCheck(vocabulary, 'bagsCompared'), 'my bag by weight');
});

test('a player with only some checks unlocked is limited to those', () => {
  const limits = duelLimits(testingSettings, ['always', 'myBag']);
  assert.deepEqual(Object.keys(limits.vocabulary.checks), ['always', 'myBag']);
  assert.equal(limits.maxRules, testingSettings.maxRules);
  assert.equal(limits.maxConditionsPerRule, testingSettings.maxConditionsPerRule);
});
