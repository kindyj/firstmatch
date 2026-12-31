import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeBot, encodeBot } from './bot-code.ts';
import type { BotLimits } from './check-bot.ts';
import { lighthouseVocabulary as vocabulary } from './lighthouse-vocabulary.ts';
import type { Bot } from './rule.ts';

const limits: BotLimits = { vocabulary, maxRules: 4, maxConditionsPerRule: 3 };
const bot: Bot = [
  {
    join: 'or',
    conditions: [
      { check: 'ship', comparison: 'moreThan', number: 12 },
      { check: 'oil', comparison: 'exactly', number: 0 },
      { check: 'tide', comparison: 'moreThan' },
    ],
    action: 'refill',
  },
  {
    join: 'and',
    conditions: [{ check: 'oil', comparison: 'atLeast', number: 100 }],
    action: 'shine',
  },
  { join: 'and', conditions: [{ check: 'always' }], action: 'sleep' },
];
const code = encodeBot(vocabulary, bot);

test('a bot comes back from its code unchanged', () => {
  assert.deepEqual(decodeBot(code, limits), { isAccepted: true, bot });
});

test('a code is short, and safe to paste in a message', () => {
  assert.match(code, /^L1(-[A-Z0-9]+)+$/);
  assert.ok(code.length < 50, code);
});

test('space around a pasted code and small letters are forgiven', () => {
  assert.deepEqual(decodeBot(`  ${code.toLowerCase()}\n`, limits), { isAccepted: true, bot });
});

test('changing, dropping or swapping any character is refused', () => {
  for (let index = 0; index < code.length; index++) {
    const replacement = code[index] === 'A' ? 'B' : 'A';
    const changed = code.slice(0, index) + replacement + code.slice(index + 1);
    assert.equal(decodeBot(changed, limits).isAccepted, false, changed);
    const dropped = code.slice(0, index) + code.slice(index + 1);
    assert.equal(decodeBot(dropped, limits).isAccepted, false, dropped);
    const next = code[index + 1];
    if (next === undefined || next === code[index]) continue;
    const swapped = code.slice(0, index) + next + code[index] + code.slice(index + 2);
    assert.equal(decodeBot(swapped, limits).isAccepted, false, swapped);
  }
});

test('garbage is refused', () => {
  const garbage = [
    '',
    ' ',
    '-',
    'L1',
    'L1-',
    'L1--',
    'hello',
    'D1-AZA000-00',
    'L2' + code.slice(2),
    `${code}-${code}`,
  ];
  for (const text of [...garbage, 'L1-'.repeat(100_000)]) {
    assert.equal(decodeBot(text, limits).isAccepted, false, text.slice(0, 40));
  }
});

test('a code for a bot the challenge does not allow is refused', () => {
  assert.equal(decodeBot(code, { ...limits, maxRules: 2 }).isAccepted, false);
  assert.equal(decodeBot(code, { ...limits, maxConditionsPerRule: 2 }).isAccepted, false);
});

test('a bot with a word the vocabulary does not have cannot be made into a code', () => {
  assert.throws(
    () =>
      encodeBot(vocabulary, [{ join: 'and', conditions: [{ check: 'moon' }], action: 'sleep' }]),
    /moon/,
  );
});

test('one bot has one code: another spelling is refused whatever its checksum', () => {
  const bodies = ['L1-AZA005', 'L1-AZT0G00', 'L1-AZTG07', 'L1-AZTX00'];
  for (const body of bodies) {
    for (let sum = 0; sum < 36 ** 2; sum++) {
      const spelling = `${body}-${sum.toString(36).toUpperCase().padStart(2, '0')}`;
      assert.equal(decodeBot(spelling, limits).isAccepted, false, spelling);
    }
  }
});

test('something other than text is refused as a code', () => {
  for (const pasted of [undefined, null, 7, true, [code], { code }, Object(code)]) {
    assert.equal(decodeBot(pasted, limits).isAccepted, false, typeof pasted);
  }
});
