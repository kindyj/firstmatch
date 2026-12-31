/** A seeded source of whole numbers. The same seed gives the same numbers on every machine. */
export type Random = {
  /** A whole number from 0 up to, and not including, the limit. */
  nextBelow: (limit: number) => number;
  /** True the given percentage of the time. */
  isHit: (chancePercent: number) => boolean;
  pick: <Entry>(entries: readonly Entry[]) => Entry;
  shuffle: <Entry>(entries: readonly Entry[]) => Entry[];
};

const SEED_STEP = 0x6d2b79f5;

/** Scrambles 32 bits, so that neighbouring inputs give unrelated outputs. */
function scramble(bits: number): number {
  let mixed = Math.imul(bits ^ (bits >>> 15), 1 | bits);
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
  return (mixed ^ (mixed >>> 14)) >>> 0;
}

/** Makes one seed from two, such as a series' seed and a match's place in it. */
export function mixSeeds(seed: number, index: number): number {
  return scramble((scramble((seed + SEED_STEP) | 0) + Math.imul(index + 1, 0x9e3779b1)) | 0);
}

export function createRandom(seed: number): Random {
  let state = seed | 0;

  function nextBelow(limit: number): number {
    state = (state + SEED_STEP) | 0;
    return scramble(state) % limit;
  }

  function pick<Entry>(entries: readonly Entry[]): Entry {
    if (entries.length === 0) throw new RangeError('Cannot pick from an empty list.');
    return entries[nextBelow(entries.length)] as Entry;
  }

  function shuffle<Entry>(entries: readonly Entry[]): Entry[] {
    const remaining = [...entries];
    const shuffled: Entry[] = [];
    while (remaining.length > 0) shuffled.push(...remaining.splice(nextBelow(remaining.length), 1));
    return shuffled;
  }

  return { nextBelow, isHit: (chancePercent) => nextBelow(100) < chancePercent, pick, shuffle };
}
