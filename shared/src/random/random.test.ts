import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRandom, mixSeeds } from './random.ts';

test('the same seed gives the same numbers', () => {
  const first = createRandom(42);
  const second = createRandom(42);
  const draw = (random: ReturnType<typeof createRandom>) =>
    Array.from({ length: 50 }, () => random.nextBelow(1000));
  assert.deepEqual(draw(first), draw(second));
  assert.notDeepEqual(draw(createRandom(43)), draw(createRandom(42)));
});

test('every number is a whole number from 0 up to the limit, and all are reached', () => {
  const random = createRandom(7);
  const seen = new Set(Array.from({ length: 500 }, () => random.nextBelow(6)));
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4, 5]);
});

test('a chance of 0 percent never happens and 100 percent always does', () => {
  const random = createRandom(7);
  for (let draw = 0; draw < 200; draw++) {
    assert.equal(random.isHit(0), false);
    assert.equal(random.isHit(100), true);
  }
});

test('shuffling keeps every entry and leaves the list it was given alone', () => {
  const entries = [1, 2, 3, 4, 5, 6, 7, 8];
  const shuffled = createRandom(3).shuffle(entries);
  assert.deepEqual(entries, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.notDeepEqual(shuffled, entries);
  assert.deepEqual([...shuffled].sort(), entries);
});

test('picking from an empty list is refused', () => {
  assert.throws(() => createRandom(1).pick([]), /empty/);
});

test('mixing a seed with neighbouring numbers gives seeds that do not collide', () => {
  const seeds = new Set<number>();
  for (let seed = 0; seed < 40; seed++) {
    for (let index = 0; index < 40; index++) seeds.add(mixSeeds(seed, index));
  }
  assert.equal(seeds.size, 1600);
});
