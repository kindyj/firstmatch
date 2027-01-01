import assert from 'node:assert/strict';
import { test } from 'node:test';

import { describeSeries } from './series-words.ts';

const told = (winCount: number, lossCount: number, previousWinCount: number | null) => {
  const matches = Array.from({ length: 21 }, (_, seed) => ({ seed, score: 0, rivalScore: 0 }));
  const outcome = { winCount, lossCount, matches };
  const { count, verdict } = describeSeries({ outcome, previousWinCount, rivalName: 'Mugger' });
  return `${count}. ${verdict}`;
};

test('a first series says whether the rival is beaten, and a tie is not', () => {
  assert.equal(told(8, 12, null), '8 of 21 won. Mugger not beaten');
  assert.equal(told(12, 8, null), '12 of 21 won. Mugger is beaten');
  assert.equal(told(10, 10, null), '10 of 21 won. Mugger not beaten');
});

test('after a change it says how many were won before', () => {
  assert.equal(told(15, 6, 8), '15 of 21 won. Was 8. Beaten!');
  assert.equal(told(5, 16, 8), '5 of 21 won. Was 8.');
});
