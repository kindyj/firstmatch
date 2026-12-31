import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mirrorOf } from './field.ts';
import { createRoutes } from './routes.ts';

/*
 * A field of 5 by 5 with a wall across the middle row and a gap at its right end:
 *    0  1  2  3  4
 *    5  6  7  8  9
 *    #  #  #  # 14
 *   15 16 17 18 19
 *   20 21 22 23 24
 */
const walled = createRoutes(5, [10, 11, 12, 13]);

test('steps are counted around what is blocked', () => {
  assert.equal(walled.stepsBetween(5, 5), 0);
  assert.equal(walled.stepsBetween(5, 6), 1);
  assert.equal(walled.stepsBetween(5, 15), 10);
  assert.equal(walled.stepsBetween(15, 5), 10);
});

test('a blocked square, or one shut in, has no route', () => {
  assert.equal(walled.stepsBetween(5, 11), null);
  assert.equal(walled.nextStep(5, 11, 'left'), null);
  const cornered = createRoutes(5, [1, 5]);
  assert.equal(cornered.stepsBetween(24, 0), null);
});

test('following next steps arrives in as many steps as were counted', () => {
  let square = 5;
  let stepCount = 0;
  while (square !== 15) {
    const next = walled.nextStep(square, 15, 'left');
    assert.ok(next !== null);
    square = next;
    stepCount++;
  }
  assert.equal(stepCount, 10);
  assert.equal(walled.nextStep(15, 15, 'left'), null);
});

test('the two sides break ties as mirror images of each other', () => {
  const open = createRoutes(5, []);
  for (let from = 0; from < 25; from++) {
    for (let to = 0; to < 25; to++) {
      const left = open.nextStep(from, to, 'left');
      const right = open.nextStep(mirrorOf(from, 5), mirrorOf(to, 5), 'right');
      assert.equal(left === null ? null : mirrorOf(left, 5), right);
    }
  }
});

test('stepping away goes farther, and is impossible in a corner', () => {
  const open = createRoutes(5, []);
  const away = open.stepAway(12, 11, 'left');
  assert.ok(away !== null);
  assert.equal(open.stepsBetween(11, away), 2);
  assert.equal(open.stepAway(24, 12, 'left'), null);
});
