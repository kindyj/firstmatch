import { createRandom } from '../random/index.ts';
import type { DuelSettings } from './challenge.ts';
import { centerOf, mirrorOf, neighborsOf, squareAt, type Side } from './field.ts';
import { createRoutes, type Routes } from './routes.ts';

/** A field before its match begins. It is never changed, so many matches can share one. */
export type DuelMap = {
  readonly seed: number;
  readonly homes: Readonly<Record<Side, number>>;
  readonly rocks: readonly number[];
  readonly turnips: readonly number[];
  readonly gold: readonly number[];
  /** Each side's ways around the field, which never enter the rival's home. */
  readonly routes: Readonly<Record<Side, Routes>>;
};

/** One square of each mirrored pair. The center has no pair. */
function firstSquaresOfPairs(fieldSizeSquares: number): number[] {
  return Array.from({ length: centerOf(fieldSizeSquares) }, (_, square) => square);
}

/** With the rival's home shut, can a bot still reach every other open square? */
function isAllReachable(size: number, home: number, rivalHome: number, rocks: readonly number[]) {
  const blocked = [...rocks, rivalHome];
  const routes = createRoutes(size, blocked);
  for (let square = 0; square < size ** 2; square++) {
    if (routes.stepsBetween(home, square) === null && !blocked.includes(square)) return false;
  }
  return true;
}

export function createDuelMap(settings: DuelSettings, seed: number): DuelMap {
  const size = settings.fieldSizeSquares;
  const random = createRandom(seed);
  const homes = { left: squareAt(size - 2, 1, size), right: squareAt(1, size - 2, size) };
  const withMirror = (square: number) => [square, mirrorOf(square, size)];

  const besideHome = new Set([homes.right, ...neighborsOf(homes.right, size)]);
  const freeSquares = random.shuffle(firstSquaresOfPairs(size)).filter((s) => s !== homes.right);

  let rocks: number[] = [];
  for (const square of freeSquares.filter((candidate) => !besideHome.has(candidate))) {
    if (rocks.length >= settings.rockPairCount * 2) break;
    const moreRocks = [...rocks, ...withMirror(square)];
    if (isAllReachable(size, homes.left, homes.right, moreRocks)) rocks = moreRocks;
  }

  const itemSquares = random.shuffle(freeSquares.filter((square) => !rocks.includes(square)));
  const gold = itemSquares.splice(0, settings.goldPairCount).flatMap(withMirror);
  const turnips = itemSquares.splice(0, settings.turnipPairCount).flatMap(withMirror);

  return {
    seed,
    homes,
    rocks,
    turnips,
    gold,
    routes: {
      left: createRoutes(size, [...rocks, homes.right]),
      right: createRoutes(size, [...rocks, homes.left]),
    },
  };
}
