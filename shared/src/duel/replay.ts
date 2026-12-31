import type { DuelEvent } from './event.ts';
import type { Side } from './field.ts';
import type { DuelMap } from './map.ts';
import type { DuelState, ItemKind } from './state.ts';
import type { TurnReport } from './turn.ts';

export type BotFrame = {
  readonly square: number;
  readonly bag: readonly ItemKind[];
  readonly bagWeight: number;
  readonly score: number;
  readonly state: 'ready' | 'stunned' | 'shielded';
  /** The rule that led to this frame, counted from 0, or null when none did. */
  readonly firedRuleIndex: number | null;
  /** Whether it sat this turn out after being knocked over. */
  readonly wasStunned: boolean;
};

/** The field after a turn. Frame 0 is the start, before anything moves. */
export type ReplayFrame = {
  readonly bots: Readonly<Record<Side, BotFrame>>;
  readonly turnips: readonly number[];
  readonly gold: readonly number[];
  readonly events: readonly DuelEvent[];
};

/** A whole match as plain data: enough to draw it without running it again. */
export type Replay = {
  readonly kind: 'duel';
  readonly seed: number;
  readonly fieldSizeSquares: number;
  readonly homes: Readonly<Record<Side, number>>;
  readonly rocks: readonly number[];
  readonly frames: readonly ReplayFrame[];
};

const START: TurnReport = {
  decisions: {
    left: { firedRuleIndex: null, wasStunned: false },
    right: { firedRuleIndex: null, wasStunned: false },
  },
  events: [],
};

function squaresHolding(state: DuelState, kind: ItemKind): number[] {
  return state.items.flatMap((item, square) => (item === kind ? [square] : []));
}

function captureBot(state: DuelState, side: Side, report: TurnReport): BotFrame {
  const { square, bag, bagWeight, score, stunnedTurnsLeft, shieldedTurnsLeft } = state.bots[side];
  const isShielded = shieldedTurnsLeft > 0;
  return {
    square,
    bag: [...bag],
    bagWeight,
    score,
    state: stunnedTurnsLeft > 0 ? 'stunned' : isShielded ? 'shielded' : 'ready',
    ...report.decisions[side],
  };
}

export function captureFrame(state: DuelState, report: TurnReport = START): ReplayFrame {
  return {
    bots: { left: captureBot(state, 'left', report), right: captureBot(state, 'right', report) },
    turnips: squaresHolding(state, 'turnip'),
    gold: squaresHolding(state, 'gold'),
    events: report.events,
  };
}

export function createReplay(
  map: DuelMap,
  fieldSizeSquares: number,
  frames: readonly ReplayFrame[],
): Replay {
  const { seed, homes, rocks } = map;
  return { kind: 'duel', seed, fieldSizeSquares, homes, rocks, frames };
}
