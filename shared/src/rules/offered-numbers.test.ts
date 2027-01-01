import assert from 'node:assert/strict';
import { test } from 'node:test';

import { defaultDuelChallenge, duelLimits } from '../duel/index.ts';
import { checkBot } from './check-bot.ts';
import { numbersOf, offeredNumbers } from './vocabulary.ts';

const { settings } = defaultDuelChallenge;
const limits = duelLimits(settings);
const numbersFor = (check: string) => {
  const numbers = limits.vocabulary.checks[check]?.numbers;
  assert.ok(numbers, check);
  return numbers;
};

test('a number that always or never fits is not offered, and "exactly 0" is', () => {
  const bag = numbersFor('myBag');
  assert.equal(offeredNumbers(bag, 'atLeast')[0], 1);
  assert.equal(offeredNumbers(bag, 'lessThan')[0], 1);
  assert.equal(offeredNumbers(bag, 'exactly')[0], 0);
  assert.equal(offeredNumbers(bag, 'atLeast').at(-1), settings.bagCapacityWeight);
});

test('every number of the other checks is offered', () => {
  const steps = numbersFor('rival');
  assert.deepEqual(offeredNumbers(steps, 'atMost'), numbersOf(steps));
});

test('a bot that already has such a number stays legal', () => {
  const rule = (comparison: 'atLeast' | 'lessThan') => ({
    join: 'and',
    conditions: [{ check: 'myBag', comparison, number: 0 }],
    action: 'goHome',
  });
  assert.ok(checkBot([rule('atLeast'), rule('lessThan')], limits).isAccepted);
});
