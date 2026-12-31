import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkBot, type BotLimits } from './check-bot.ts';
import { lighthouseVocabulary } from './lighthouse-vocabulary.ts';
import { restrictVocabulary } from './vocabulary.ts';

const limits: BotLimits = {
  vocabulary: lighthouseVocabulary,
  maxRules: 3,
  maxConditionsPerRule: 2,
};
const shipNear = { check: 'ship', comparison: 'atMost', number: 4 };
const sleepAlways = { join: 'and', conditions: [{ check: 'always' }], action: 'sleep' };
const withCondition = (condition: unknown) => [
  { join: 'and', conditions: [condition], action: 'shine' },
];

test('a legal bot is accepted and comes back unchanged', () => {
  const bot = [
    {
      join: 'or',
      conditions: [shipNear, { check: 'tide', comparison: 'moreThan' }],
      action: 'shine',
    },
    sleepAlways,
  ];
  assert.deepEqual(checkBot(bot, limits), { isAccepted: true, bot });
});

const refusals: Record<string, unknown> = {
  'nothing at all': undefined,
  'text in place of rules': 'If the nearest ship is within 4 miles, shine the lamp',
  'one rule that is not in a list': sleepAlways,
  'no rules': [],
  'more rules than the challenge allows': [sleepAlways, sleepAlways, sleepAlways, sleepAlways],
  'more conditions than the challenge allows': [
    { join: 'and', conditions: [shipNear, shipNear, shipNear], action: 'shine' },
  ],
  'a rule without conditions': [{ join: 'and', conditions: [], action: 'shine' }],
  'an unknown action': [{ ...sleepAlways, action: 'explode' }],
  'an action named after something every object has': [{ ...sleepAlways, action: 'constructor' }],
  'an unknown join': [{ ...sleepAlways, join: 'xor' }],
  'a missing join': [{ conditions: [shipNear], action: 'shine' }],
  'an extra key on a rule': [{ ...sleepAlways, comment: 'a note' }],
  'an extra key on a condition': withCondition({ ...shipNear, note: 'a note' }),
  'an unknown check': withCondition({ ...shipNear, check: 'moon' }),
  'a check named after something every object has': withCondition({ check: '__proto__' }),
  'a comparison the check does not have': withCondition({ ...shipNear, comparison: 'exactly' }),
  'a missing comparison': withCondition({ check: 'ship', number: 4 }),
  'a missing number': withCondition({ check: 'ship', comparison: 'atMost' }),
  'a number under the range': withCondition({ ...shipNear, number: 0 }),
  'a number over the range': withCondition({ ...shipNear, number: 13 }),
  'a fraction': withCondition({ ...shipNear, number: 4.5 }),
  'a number written as text': withCondition({ ...shipNear, number: '4' }),
  'not a number': withCondition({ ...shipNear, number: Number.NaN }),
  'a number between two steps': withCondition({ check: 'oil', comparison: 'atLeast', number: 7 }),
  'a number on a check that takes none': withCondition({
    check: 'tide',
    comparison: 'moreThan',
    number: 1,
  }),
  'a comparison on "always"': withCondition({ check: 'always', comparison: 'atMost' }),
  '"always" beside another condition': [
    { join: 'and', conditions: [{ check: 'always' }, shipNear], action: 'shine' },
  ],
};

for (const [name, candidate] of Object.entries(refusals)) {
  test(`refused: ${name}`, () => {
    const verdict = checkBot(candidate, limits);
    assert.equal(verdict.isAccepted, false);
    assert.ok(!verdict.isAccepted && verdict.problems.length > 0);
  });
}

test('a problem names the rule and the condition it is in, counted from 1', () => {
  const verdict = checkBot([sleepAlways, withCondition({ ...shipNear, number: 13 })[0]], limits);
  assert.ok(!verdict.isAccepted);
  assert.match(verdict.problems[0] ?? '', /^Rule 2, condition 1: /);
});

test('a condition a player has not unlocked is refused, and the rest still pass', () => {
  const starting = {
    ...limits,
    vocabulary: restrictVocabulary(lighthouseVocabulary, ['always', 'oil']),
  };
  assert.equal(checkBot(withCondition(shipNear), starting).isAccepted, false);
  assert.equal(checkBot([sleepAlways], starting).isAccepted, true);
});

test('restricting a vocabulary to a check it does not have is refused', () => {
  assert.throws(() => restrictVocabulary(lighthouseVocabulary, ['moon']), /moon/);
});

const hugeCandidates: Record<string, () => unknown> = {
  'unknown keys': () => [
    {
      ...sleepAlways,
      ...Object.fromEntries(Array.from({ length: 50_000 }, (_, index) => [`key ${index}`, index])),
    },
  ],
  'one very long key': () => [{ ...sleepAlways, ['x'.repeat(1_000_000)]: 1 }],
  'wrong rules': () => Array.from({ length: 50_000 }, () => ({})),
};

for (const [name, createCandidate] of Object.entries(hugeCandidates)) {
  test(`a refusal stays short whatever was sent: ${name}`, () => {
    const verdict = checkBot(createCandidate(), limits);
    assert.ok(!verdict.isAccepted && verdict.problems.length > 0);
    assert.ok(JSON.stringify(verdict).length < 5000);
  });
}

test('a refusal still names one unknown key', () => {
  const verdict = checkBot([{ ...sleepAlways, comment: 'a note' }], limits);
  assert.ok(!verdict.isAccepted);
  assert.match(verdict.problems.join(), /comment/);
});
