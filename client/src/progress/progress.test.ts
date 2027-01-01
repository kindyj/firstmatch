import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rivals } from '@firstmatch/shared';

import { isBeaten, isRivalOpen, nextRival, recordSeries } from './progress.ts';

const [first, second, third] = rivals.map(({ id }) => id) as [string, string, string];
const won = { winCount: 11, lossCount: 10 };
const lost = { winCount: 10, lossCount: 11 };

test('a rival is beaten by winning more matches than are lost', () => {
  assert.ok(isBeaten(won));
  assert.ok(!isBeaten(lost));
  assert.ok(!isBeaten({ winCount: 5, lossCount: 5 }));
  assert.ok(isBeaten({ winCount: 1, lossCount: 0 }));
});

test('only the first rival is open at the start, and each one beaten opens the next', () => {
  assert.ok(isRivalOpen([], first));
  assert.ok(!isRivalOpen([], second));
  assert.ok(isRivalOpen([first], second));
  assert.ok(!isRivalOpen([first], third));
  assert.ok(!isRivalOpen([first], 'nobody'));
});

test('a rival once beaten stays open', () => {
  assert.ok(isRivalOpen([second], second));
});

test('a win is recorded once, with what it unlocks', () => {
  const recorded = recordSeries([], first, won);
  assert.deepEqual(recorded.defeatedRivalIds, [first]);
  assert.deepEqual(recorded.unlockedChecks, rivals[0]?.unlocks);

  const again = recordSeries(recorded.defeatedRivalIds, first, won);
  assert.deepEqual(again.defeatedRivalIds, [first]);
  assert.ok(!again.isNewlyBeaten);
  assert.deepEqual(again.unlockedChecks, []);
});

test('a loss unlocks nothing, and takes back nothing', () => {
  const nothing = { isNewlyBeaten: false, unlockedChecks: [] };
  assert.deepEqual(recordSeries([], first, lost), { defeatedRivalIds: [], ...nothing });
  assert.deepEqual(recordSeries([first], first, lost), { defeatedRivalIds: [first], ...nothing });
});

test("beating a friend's bot is no progress against the rivals", () => {
  const { defeatedRivalIds, isNewlyBeaten } = recordSeries([], 'friend', won);
  assert.deepEqual(defeatedRivalIds, []);
  assert.ok(!isNewlyBeaten);
});

test('the next rival is the first one not beaten', () => {
  assert.equal(nextRival([])?.id, first);
  assert.equal(nextRival([first])?.id, second);
  assert.equal(nextRival(rivals.map(({ id }) => id)), null);
});
