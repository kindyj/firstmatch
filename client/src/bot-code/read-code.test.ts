import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  checksUnlockedBy,
  defaultDuelChallenge,
  duelLimits,
  encodeBot,
  rivals,
} from '@firstmatch/shared';

import { readCode } from './read-code.ts';

const { settings } = defaultDuelChallenge;
const whole = duelLimits(settings);
const starting = duelLimits(settings, checksUnlockedBy([]));
const [plodder] = rivals;
const banker = rivals.at(-1);

test('a code of unlocked checks can be used and played against', () => {
  assert.ok(plodder);
  const code = encodeBot(whole.vocabulary, plodder.bot);
  assert.deepEqual(readCode(` ${code.toLowerCase()} `, starting, whole), {
    kind: 'usable',
    bot: plodder.bot,
  });
});

test('a code with a locked check can only be played against, and the check is named', () => {
  assert.ok(banker);
  const read = readCode(encodeBot(whole.vocabulary, banker.bot), starting, whole);
  assert.equal(read.kind, 'locked');
  assert.deepEqual(read.kind === 'locked' && read.bot, banker.bot);
  assert.deepEqual(read.kind === 'locked' && read.lockedChecks, [
    'turnsLeft',
    'bagsCompared',
    'rival',
  ]);
});

test('anything else is refused', () => {
  assert.ok(plodder);
  const code = encodeBot(whole.vocabulary, plodder.bot);
  for (const text of ['', 'hello', `${code}X`, code.replace('A', 'B'), 'x'.repeat(5000)]) {
    assert.deepEqual(readCode(text, starting, whole), { kind: 'refused' }, text.slice(0, 40));
  }
});
