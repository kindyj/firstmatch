import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchToWatch } from './match-to-watch.ts';

const matches = (...scores: [number, number][]) =>
  scores.map(([score, rivalScore], seed) => ({ seed, score, rivalScore }));

test('the worst loss is the one lost by the most', () => {
  assert.deepEqual(matchToWatch(matches([9, 1], [3, 5], [2, 8], [4, 4])), {
    matchIndex: 2,
    kind: 'worstLoss',
  });
});

test('of two losses as bad, the first is taken', () => {
  assert.equal(matchToWatch(matches([5, 1], [3, 5], [2, 4]))?.matchIndex, 1);
});

test('without a loss it is the closest match', () => {
  assert.deepEqual(matchToWatch(matches([9, 1], [6, 5], [8, 2])), {
    matchIndex: 1,
    kind: 'closest',
  });
  assert.equal(matchToWatch(matches([9, 1], [6, 5], [4, 4]))?.matchIndex, 2);
});

test('there is nothing to watch without a match', () => {
  assert.equal(matchToWatch([]), null);
});
