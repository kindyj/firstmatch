import assert from 'node:assert/strict';
import { test } from 'node:test';

import { barAt, barShare } from './bar-place.ts';

test('a place along the bars is a match, and a place beyond them the nearest', () => {
  assert.equal(barAt(0, 210, 21), 0);
  assert.equal(barAt(85, 210, 21), 8);
  assert.equal(barAt(210, 210, 21), 20);
  assert.equal(barAt(-20, 210, 21), 0);
  assert.equal(barAt(5, 0, 21), 0);
});

test('the longest bar is the match with the largest gap', () => {
  const matches = [
    { seed: 1, score: 9, rivalScore: 1 },
    { seed: 2, score: 3, rivalScore: 5 },
    { seed: 3, score: 4, rivalScore: 4 },
  ];
  assert.deepEqual(
    [0, 1, 2].map((index) => barShare(matches, index)),
    [1, 0.25, 0],
  );
  assert.equal(barShare(matches.slice(2), 0), 0);
});
