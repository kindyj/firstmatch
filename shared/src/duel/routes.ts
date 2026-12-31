import { neighborsOf, type Side } from './field.ts';

/** The shortest ways around a field. Where two are as short, each side takes the other's mirror. */
export type Routes = {
  /** Null when there is no way there. */
  stepsBetween: (from: number, to: number) => number | null;
  /** The next square on a shortest way, or null when already there or there is none. */
  nextStep: (from: number, to: number, side: Side) => number | null;
  /** A neighboring square farther from the one given, or null when there is none. */
  stepAway: (from: number, awayFrom: number, side: Side) => number | null;
};

const NO_ROUTE = -1;

export function createRoutes(fieldSizeSquares: number, blockedSquares: readonly number[]): Routes {
  const squareCount = fieldSizeSquares ** 2;
  const blocked = new Set(blockedSquares);
  const leftNeighbors = Array.from({ length: squareCount }, (_, square) =>
    neighborsOf(square, fieldSizeSquares).filter((neighbor) => !blocked.has(neighbor)),
  );
  const neighbors: Readonly<Record<Side, number[][]>> = {
    left: leftNeighbors,
    right: leftNeighbors.map((squares) => squares.toReversed()),
  };
  // Worked out for a square the first time it is asked about, and kept: a match asks many times.
  const stepsFrom = new Map<number, Int16Array>();

  function measureFrom(start: number): Int16Array {
    const steps = new Int16Array(squareCount).fill(NO_ROUTE);
    if (blocked.has(start)) return steps;
    steps[start] = 0;
    const reached = [start];
    for (const square of reached) {
      for (const neighbor of leftNeighbors[square] ?? []) {
        if (steps[neighbor] !== NO_ROUTE) continue;
        steps[neighbor] = (steps[square] ?? 0) + 1;
        reached.push(neighbor);
      }
    }
    return steps;
  }

  function stepsBetween(from: number, to: number): number | null {
    let steps = stepsFrom.get(from);
    if (steps === undefined) {
      steps = measureFrom(from);
      stepsFrom.set(from, steps);
    }
    const count = steps[to] ?? NO_ROUTE;
    return count === NO_ROUTE ? null : count;
  }

  function neighborAtSteps(from: number, target: number, change: 1 | -1, side: Side) {
    const steps = stepsBetween(target, from);
    if (steps === null) return null;
    const isWanted = (neighbor: number) => stepsBetween(target, neighbor) === steps + change;
    return neighbors[side][from]?.find(isWanted) ?? null;
  }

  return {
    stepsBetween,
    nextStep: (from, to, side) => neighborAtSteps(from, to, -1, side),
    stepAway: (from, awayFrom, side) => neighborAtSteps(from, awayFrom, 1, side),
  };
}
