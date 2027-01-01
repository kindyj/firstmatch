import type { DuelSettings, ItemKind, Replay, Side } from '@firstmatch/shared';

/** Why a turn is the one that decided a match. */
export type MarkReason =
  | 'knockedOver'
  | 'leftInBag'
  | 'stoodStill'
  | 'fellBehind'
  | 'knockedRivalOver'
  | 'wentAhead'
  | 'madeLevel'
  | 'nobodyScored';

export type MarkedTurn = { readonly frameIndex: number; readonly reason: MarkReason };

/** Something else worth a look: the player knocked over, or the rival bringing items home. */
export type Moment = { readonly frameIndex: number; readonly points: number };

/** Standing still for fewer turns than this decides nothing. */
const LONG_STILL_TURNS = 10;
const MOST_MOMENTS = 3;

type Scoring = Pick<DuelSettings, 'turnipPoints' | 'goldPoints'>;

export function pointsIn(bag: readonly ItemKind[], settings: Scoring): number {
  const pointsOf = { turnip: settings.turnipPoints, gold: settings.goldPoints };
  return bag.reduce((sum, item) => sum + pointsOf[item], 0);
}

/** What a bot dropped when it was knocked over on this turn: all it carried the turn before. */
export function spilledPoints(
  { frames }: Replay,
  frameIndex: number,
  side: Side,
  settings: Scoring,
): number {
  return pointsIn(frames[frameIndex - 1]?.bots[side].bag ?? [], settings);
}

/** Every time this bot was knocked over, with the points it dropped. */
function spillsOf(replay: Replay, side: Side, settings: Scoring): Moment[] {
  return replay.frames.flatMap(({ events }, frameIndex) =>
    events.some((event) => event.kind === 'knockedOver' && event.side === side)
      ? [{ frameIndex, points: spilledPoints(replay, frameIndex, side, settings) }]
      : [],
  );
}

/** The one with the most points, and the earlier of two with as many. */
function largestOf(moments: readonly Moment[]): Moment | undefined {
  return moments.toSorted((one, other) => other.points - one.points)[0];
}

const isStill = ({ bots }: Replay['frames'][number]) =>
  bots.left.firedRuleIndex === null && !bots.left.wasStunned;

/** On how many turns in a row, from this one on, no rule could be followed. */
export function stillTurnCount({ frames }: Replay, frameIndex: number): number {
  const rest = frames.slice(frameIndex);
  const end = rest.findIndex((frame) => !isStill(frame));
  return end === -1 ? rest.length : end;
}

/** The start of the longest run of turns on which no rule could be followed. */
function longestStill(replay: Replay): { frameIndex: number; turnCount: number } {
  let longest = { frameIndex: 0, turnCount: 0 };
  // Frame 0 is the start, on which no bot has decided anything yet.
  for (let frameIndex = 1; frameIndex < replay.frames.length; frameIndex++) {
    const turnCount = stillTurnCount(replay, frameIndex);
    if (turnCount > longest.turnCount) longest = { frameIndex, turnCount };
    frameIndex += turnCount;
  }
  return longest;
}

/** The turn a side took a lead that it kept to the end. */
function leadForGood({ frames }: Replay, side: Side): number {
  const isAhead = ({ bots }: Replay['frames'][number]) =>
    side === 'left' ? bots.left.score > bots.right.score : bots.right.score > bots.left.score;
  return frames.findLastIndex((frame) => !isAhead(frame)) + 1;
}

function lastMadeLevel({ frames }: Replay): number {
  return frames.findLastIndex(
    ({ bots, events }) =>
      bots.left.score === bots.right.score && events.some(({ kind }) => kind === 'banked'),
  );
}

/**
 * The turn that decided the match, by the first line that holds. It is a judgement and not a
 * proof: nothing shows that the match would have ended otherwise without it.
 */
export function markedTurnOf(replay: Replay, settings: Scoring): MarkedTurn {
  const lastFrameIndex = replay.frames.length - 1;
  const end = replay.frames[lastFrameIndex]?.bots;
  if (end === undefined) return { frameIndex: 0, reason: 'nobodyScored' };
  const gap = Math.abs(end.left.score - end.right.score);
  const ownSpill = largestOf(spillsOf(replay, 'left', settings));

  if (end.left.score < end.right.score) {
    // Twice, because the rival can pick up what was dropped.
    if (ownSpill !== undefined && ownSpill.points * 2 >= gap) {
      return { frameIndex: ownSpill.frameIndex, reason: 'knockedOver' };
    }
    if (pointsIn(end.left.bag, settings) >= gap) {
      return { frameIndex: lastFrameIndex, reason: 'leftInBag' };
    }
    const still = longestStill(replay);
    if (still.turnCount >= LONG_STILL_TURNS) {
      return { frameIndex: still.frameIndex, reason: 'stoodStill' };
    }
    return { frameIndex: leadForGood(replay, 'right'), reason: 'fellBehind' };
  }

  if (end.left.score > end.right.score) {
    const rivalSpill = largestOf(spillsOf(replay, 'right', settings));
    return rivalSpill !== undefined && rivalSpill.points * 2 >= gap
      ? { frameIndex: rivalSpill.frameIndex, reason: 'knockedRivalOver' }
      : { frameIndex: leadForGood(replay, 'left'), reason: 'wentAhead' };
  }

  if (ownSpill !== undefined) return { frameIndex: ownSpill.frameIndex, reason: 'knockedOver' };
  const levelIndex = lastMadeLevel(replay);
  if (levelIndex !== -1) return { frameIndex: levelIndex, reason: 'madeLevel' };
  const still = longestStill(replay);
  return still.turnCount > 0
    ? { frameIndex: still.frameIndex, reason: 'stoodStill' }
    : { frameIndex: 0, reason: 'nobodyScored' };
}

/** The player's spills and the rival's banks with the most points, in the order of the match. */
export function momentsOf(
  replay: Replay,
  settings: Scoring,
  markedFrameIndex: number,
): readonly Moment[] {
  const banks = replay.frames.flatMap(({ events }, frameIndex) =>
    events.flatMap((event) =>
      event.kind === 'banked' && event.side === 'right'
        ? [{ frameIndex, points: event.points }]
        : [],
    ),
  );
  return [...spillsOf(replay, 'left', settings), ...banks]
    .filter(({ frameIndex }) => frameIndex !== markedFrameIndex)
    .toSorted((one, other) => other.points - one.points || one.frameIndex - other.frameIndex)
    .slice(0, MOST_MOMENTS)
    .toSorted((one, other) => one.frameIndex - other.frameIndex);
}
