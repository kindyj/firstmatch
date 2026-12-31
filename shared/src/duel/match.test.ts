import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Bot } from '../rules/index.ts';
import { mirrorOf } from './field.ts';
import { createDuelMap } from './map.ts';
import { playMatch, recordMatch } from './match.ts';
import { testingSettings } from './testing-settings.ts';

const hauler: Bot = [
  {
    join: 'and',
    conditions: [{ check: 'myBag', comparison: 'atLeast', number: 3 }],
    action: 'goHome',
  },
  {
    join: 'and',
    conditions: [{ check: 'nearestGold', comparison: 'atMost', number: 4 }],
    action: 'goToGold',
  },
  { join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' },
];
const mugger: Bot = [
  {
    join: 'and',
    conditions: [{ check: 'rivalBag', comparison: 'atLeast', number: 2 }],
    action: 'chaseRival',
  },
  ...hauler,
];
const record = (seed: number) =>
  recordMatch(testingSettings, createDuelMap(testingSettings, seed), {
    left: hauler,
    right: mugger,
  });

test('the same seed and bots give the same replay, byte for byte', () => {
  for (let seed = 0; seed < 20; seed++) {
    assert.equal(JSON.stringify(record(seed)), JSON.stringify(record(seed)));
  }
  assert.notEqual(JSON.stringify(record(1)), JSON.stringify(record(2)));
});

test('a map that already hosted a match gives the next one the same field', () => {
  const map = createDuelMap(testingSettings, 9);
  const bots = { left: hauler, right: mugger };
  assert.deepEqual(playMatch(testingSettings, map, bots), playMatch(testingSettings, map, bots));
});

test('a match that is only played ends as the recorded one does', () => {
  for (let seed = 0; seed < 20; seed++) {
    const map = createDuelMap(testingSettings, seed);
    const { outcome } = record(seed);
    assert.deepEqual(playMatch(testingSettings, map, { left: hauler, right: mugger }), outcome);
  }
});

test('a replay holds the start and every turn, and its last frame holds the final score', () => {
  const { replay, outcome } = record(4);
  assert.equal(replay.frames.length, testingSettings.turnCount + 1);
  const start = replay.frames[0];
  assert.equal(start?.bots.left.square, replay.homes.left);
  assert.equal(start?.bots.left.firedRuleIndex, null);
  const end = replay.frames.at(-1);
  assert.equal(end?.bots.left.score, outcome.score.left);
  assert.equal(end?.bots.right.score, outcome.score.right);
});

test('a replay obeys the rules of the field on every turn', () => {
  const size = testingSettings.fieldSizeSquares;
  for (let seed = 0; seed < 30; seed++) {
    const { replay } = record(seed);
    for (const [turn, frame] of replay.frames.entries()) {
      const { left, right } = frame.bots;
      assert.notEqual(left.square, right.square);
      assert.notEqual(left.square, replay.homes.right);
      assert.ok(!replay.rocks.includes(left.square) && !replay.rocks.includes(right.square));
      const before = replay.frames[turn - 1]?.bots.left.square ?? left.square;
      const stepSquares =
        Math.abs((before % size) - (left.square % size)) +
        Math.abs(Math.floor(before / size) - Math.floor(left.square / size));
      assert.ok(stepSquares <= 1);
    }
  }
});

test('what a match counts agrees with its replay', () => {
  const { replay, outcome } = record(7);
  const turns = replay.frames.slice(1);
  for (const side of ['left', 'right'] as const) {
    const fired = turns.map((frame) => frame.bots[side].firedRuleIndex);
    const { ruleFireCounts, noRuleTurnCount, stunnedTurnCount, bankCount } = outcome.tallies[side];
    for (const [ruleIndex, fireCount] of ruleFireCounts.entries()) {
      assert.equal(fireCount, fired.filter((index) => index === ruleIndex).length);
    }
    const ruledTurnCount = ruleFireCounts.reduce((sum, fireCount) => sum + fireCount, 0);
    assert.equal(ruledTurnCount + noRuleTurnCount + stunnedTurnCount, testingSettings.turnCount);
    const banked = turns
      .flatMap((frame) => frame.events)
      .filter((event) => event.kind === 'banked' && event.side === side);
    assert.equal(bankCount, banked.length);
  }
});

test('changing sides turns the start of the match half round', () => {
  const map = createDuelMap(testingSettings, 11);
  const first = recordMatch(testingSettings, map, { left: hauler, right: mugger }).replay;
  const second = recordMatch(testingSettings, map, { left: mugger, right: hauler }).replay;
  for (let turn = 0; turn < 6; turn++) {
    const square = first.frames[turn]?.bots.left.square ?? -1;
    assert.equal(second.frames[turn]?.bots.right.square, mirrorOf(square, 11));
  }
});
