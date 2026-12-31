import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { DuelSettings } from './challenge.ts';
import { mirrorOf } from './field.ts';
import { createDuelMap } from './map.ts';
import { testingSettings } from './testing-settings.ts';

const variations: Record<string, DuelSettings> = {
  'the usual field': testingSettings,
  'a small field full of rocks': { ...testingSettings, fieldSizeSquares: 7, rockPairCount: 3 },
  'a large field full of rocks': { ...testingSettings, fieldSizeSquares: 21, rockPairCount: 33 },
};

for (const [name, settings] of Object.entries(variations)) {
  const size = settings.fieldSizeSquares;
  const maps = Array.from({ length: 60 }, (_, seed) => createDuelMap(settings, seed));

  test(`${name}: each map is the same seen from either home`, () => {
    for (const map of maps) {
      assert.equal(mirrorOf(map.homes.left, size), map.homes.right);
      for (const squares of [map.rocks, map.turnips, map.gold]) {
        const mirrored = squares.map((square) => mirrorOf(square, size));
        assert.deepEqual(new Set(mirrored), new Set(squares));
      }
    }
  });

  test(`${name}: every open square can be reached by both bots`, () => {
    for (const map of maps) {
      for (let square = 0; square < size * size; square++) {
        if (map.rocks.includes(square)) continue;
        for (const [side, rivalSide] of [
          ['left', 'right'],
          ['right', 'left'],
        ] as const) {
          const steps = map.routes[side].stepsBetween(map.homes[side], square);
          assert.equal(steps === null, square === map.homes[rivalSide], `square ${square}`);
        }
      }
    }
  });

  test(`${name}: it holds as many rocks and items as asked, each on its own square`, () => {
    for (const map of maps) {
      assert.equal(map.rocks.length, settings.rockPairCount * 2);
      assert.equal(map.turnips.length, settings.turnipPairCount * 2);
      assert.equal(map.gold.length, settings.goldPairCount * 2);
      const used = [...map.rocks, ...map.turnips, ...map.gold, map.homes.left, map.homes.right];
      assert.equal(new Set(used).size, used.length);
    }
  });
}

test('the same seed gives the same map and another seed gives another', () => {
  const layout = (seed: number) => {
    const { rocks, turnips, gold } = createDuelMap(testingSettings, seed);
    return { rocks, turnips, gold };
  };
  assert.deepEqual(layout(5), layout(5));
  assert.notDeepEqual(layout(5), layout(6));
});
