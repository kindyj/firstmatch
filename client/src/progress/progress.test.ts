import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rivals } from '@firstmatch/shared';

import { isBeaten, isRivalOpen, nextRival, recordSeries } from './progress.ts';

const [first, second, third] = rivals.map(({ id }) => id) as [string, string, string];
const won = { winCount: 11, lossCount: 10 };
const lost = { winCount: 10, lossCount: 11 };
const start = { defeatedRivalIds: [], seriesCount: 0 };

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
  const recorded = recordSeries(start, first, won);
  assert.deepEqual(recorded.progress, { defeatedRivalIds: [first], seriesCount: 1 });
  assert.deepEqual(recorded.unlockedChecks, rivals[0]?.unlocks);

  const again = recordSeries(recorded.progress, first, won);
  assert.deepEqual(again.progress, { defeatedRivalIds: [first], seriesCount: 2 });
  assert.deepEqual(again.unlockedChecks, []);
});

test('a loss counts the series and unlocks nothing', () => {
  assert.deepEqual(recordSeries(start, first, lost), {
    progress: { defeatedRivalIds: [], seriesCount: 1 },
    isNewlyBeaten: false,
    unlockedChecks: [],
  });
});

test("beating a friend's bot is no progress against the rivals", () => {
  const { progress, isNewlyBeaten } = recordSeries(start, 'friend', won);
  assert.deepEqual(progress, { defeatedRivalIds: [], seriesCount: 1 });
  assert.ok(!isNewlyBeaten);
});

test('the next rival is the first one not beaten', () => {
  assert.equal(nextRival([])?.id, first);
  assert.equal(nextRival([first])?.id, second);
  assert.equal(nextRival(rivals.map(({ id }) => id)), null);
});
