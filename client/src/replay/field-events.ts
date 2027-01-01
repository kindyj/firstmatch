import type { Replay, Side } from '@firstmatch/shared';

/** How many squares of a bot's way stay drawn behind it. */
const TRAIL_SQUARES = 5;

/** The squares a bot was on, up to this frame, without those it stood still on. */
export function trailOf({ frames }: Replay, frameIndex: number, side: Side): number[] {
  const squares: number[] = [];
  for (let index = frameIndex; index >= 0 && squares.length <= TRAIL_SQUARES; index--) {
    const square = frames[index]?.bots[side].square;
    if (square !== undefined && square !== squares.at(-1)) squares.push(square);
  }
  return squares;
}

/**
 * Where the items of a bot knocked over on this turn now lie. Items can grow on the same turn, always
 * as a pair in mirrored places, so a pair is left out when there are more new items than were spilled.
 */
export function landedSquares({ frames, fieldSizeSquares }: Replay, frameIndex: number): number[] {
  const before = frames[frameIndex - 1];
  const after = frames[frameIndex];
  const spill = after?.events.find((event) => event.kind === 'knockedOver');
  if (before === undefined || after === undefined || spill?.kind !== 'knockedOver') return [];
  const lay = new Set([...before.turnips, ...before.gold]);
  const added = [...after.turnips, ...after.gold].filter((square) => !lay.has(square));
  if (added.length <= spill.spilledItemCount) return added;
  return added.filter((square) => !added.includes(fieldSizeSquares ** 2 - 1 - square));
}
