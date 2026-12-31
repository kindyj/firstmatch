import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeCondition, describeRule } from './describe-rule.ts';
import { lighthouseVocabulary as vocabulary } from './lighthouse-vocabulary.ts';

test('a rule reads as a plain sentence', () => {
  assert.equal(
    describeRule(vocabulary, {
      join: 'and',
      conditions: [{ check: 'ship', comparison: 'atMost', number: 4 }],
      action: 'shine',
    }),
    'If the nearest ship is within 4 miles, shine the lamp',
  );
});

test('a number of one takes the singular unit, and a check without a unit has none', () => {
  assert.equal(
    describeCondition(vocabulary, { check: 'ship', comparison: 'moreThan', number: 1 }),
    'the nearest ship is not within 1 mile',
  );
  assert.equal(
    describeCondition(vocabulary, { check: 'oil', comparison: 'exactly', number: 5 }),
    'my oil is exactly 5',
  );
});

test('several conditions are joined by the word the rule uses', () => {
  assert.equal(
    describeRule(vocabulary, {
      join: 'or',
      conditions: [
        { check: 'tide', comparison: 'lessThan' },
        { check: 'oil', comparison: 'lessThan', number: 10 },
      ],
      action: 'refill',
    }),
    'If the tide is going out or my oil is under 10, refill the lamp',
  );
});

test('a rule that always fits says so', () => {
  assert.equal(
    describeRule(vocabulary, { join: 'and', conditions: [{ check: 'always' }], action: 'sleep' }),
    'Always sleep',
  );
});

test('a word the vocabulary does not have is refused', () => {
  assert.throws(
    () =>
      describeRule(vocabulary, { join: 'and', conditions: [{ check: 'moon' }], action: 'sleep' }),
    /moon/,
  );
  assert.throws(
    () =>
      describeRule(vocabulary, {
        join: 'and',
        conditions: [{ check: 'always' }],
        action: 'toString',
      }),
    /toString/,
  );
});
