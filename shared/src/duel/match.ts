import { createRandom, mixSeeds } from '../random/index.ts';
import type { Bot } from '../rules/index.ts';
import type { DuelSettings } from './challenge.ts';
import { SIDES, type Side } from './field.ts';
import type { DuelMap } from './map.ts';
import { captureFrame, createReplay, type Replay, type ReplayFrame } from './replay.ts';
import { createDuelState, type BotState, type DuelState } from './state.ts';
import { playTurn, type TurnReport } from './turn.ts';

/** What one bot did, counted over a match or a series. */
export type BotTally = {
  /** How many turns each rule was followed on, in the order of the bot's list. */
  readonly ruleFireCounts: readonly number[];
  /** Turns on which no rule fitted or could be done, so the bot stood still. */
  readonly noRuleTurnCount: number;
  readonly stunnedTurnCount: number;
  readonly bankCount: number;
  readonly knockedOverCount: number;
  /** Items still in the bag at the end, worth nothing. */
  readonly unbankedItemCount: number;
};

export type MatchOutcome = {
  readonly score: Readonly<Record<Side, number>>;
  readonly tallies: Readonly<Record<Side, BotTally>>;
};

export type MatchBots = Readonly<Record<Side, Bot>>;

/** Keeps what grows during a match unrelated to how its map was laid out. */
const GROWTH_SEED_INDEX = 1;

function createTally(side: Side, bot: Bot) {
  const ruleFireCounts = bot.map(() => 0);
  let noRuleTurnCount = 0;
  let stunnedTurnCount = 0;
  let bankCount = 0;
  let knockedOverCount = 0;

  function add({ decisions, events }: TurnReport): void {
    const { firedRuleIndex, wasStunned } = decisions[side];
    if (wasStunned) stunnedTurnCount++;
    else if (firedRuleIndex === null) noRuleTurnCount++;
    else ruleFireCounts[firedRuleIndex] = (ruleFireCounts[firedRuleIndex] ?? 0) + 1;
    for (const event of events) {
      if (event.side !== side) continue;
      if (event.kind === 'banked') bankCount++;
      else knockedOverCount++;
    }
  }

  function finish({ bag }: BotState): BotTally {
    return {
      ruleFireCounts,
      noRuleTurnCount,
      stunnedTurnCount,
      bankCount,
      knockedOverCount,
      unbankedItemCount: bag.length,
    };
  }

  return { add, finish };
}

function runMatch(
  settings: DuelSettings,
  map: DuelMap,
  bots: MatchBots,
  watch: (state: DuelState, report?: TurnReport) => void,
): MatchOutcome {
  const random = createRandom(mixSeeds(map.seed, GROWTH_SEED_INDEX));
  const state = createDuelState(map, settings);
  const tallies = { left: createTally('left', bots.left), right: createTally('right', bots.right) };
  watch(state);
  while (state.turnsLeft > 0) {
    const report = playTurn(state, bots, settings, random);
    for (const side of SIDES) tallies[side].add(report);
    watch(state, report);
  }
  const { left, right } = state.bots;
  return {
    score: { left: left.score, right: right.score },
    tallies: { left: tallies.left.finish(left), right: tallies.right.finish(right) },
  };
}

/** Plays a match for its outcome alone, which is quicker than recording it. */
export function playMatch(settings: DuelSettings, map: DuelMap, bots: MatchBots): MatchOutcome {
  return runMatch(settings, map, bots, () => {});
}

/** Plays the same match and keeps every turn of it. */
export function recordMatch(
  settings: DuelSettings,
  map: DuelMap,
  bots: MatchBots,
): { outcome: MatchOutcome; replay: Replay } {
  const frames: ReplayFrame[] = [];
  const outcome = runMatch(settings, map, bots, (state, report) => {
    frames.push(captureFrame(state, report));
  });
  return { outcome, replay: createReplay(map, settings.fieldSizeSquares, frames) };
}
