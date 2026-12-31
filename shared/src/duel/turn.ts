import type { Random } from '../random/index.ts';
import { type Bot, followRules } from '../rules/index.ts';
import type { DuelSettings } from './challenge.ts';
import { moveBots } from './collision.ts';
import type { DuelEvent } from './event.ts';
import { centerOf, mirrorOf, SIDES, type Side } from './field.ts';
import { createSituation } from './situation.ts';
import { pointsOf, weightOf, type DuelState } from './state.ts';

export type Decision = {
  /** The place in the bot's list of the rule it followed, counted from 0, or null for none. */
  readonly firedRuleIndex: number | null;
  readonly wasStunned: boolean;
};

export type TurnReport = {
  readonly decisions: Readonly<Record<Side, Decision>>;
  readonly events: readonly DuelEvent[];
};

function decide(state: DuelState, side: Side, bot: Bot, settings: DuelSettings) {
  const { square, stunnedTurnsLeft } = state.bots[side];
  if (stunnedTurnsLeft > 0) {
    return { target: square, decision: { firedRuleIndex: null, wasStunned: true } };
  }
  const followed = followRules(bot, createSituation(state, side, settings));
  return {
    target: followed?.move ?? square,
    decision: { firedRuleIndex: followed?.ruleIndex ?? null, wasStunned: false },
  };
}

function pickUp(state: DuelState, side: Side, settings: DuelSettings): void {
  const bot = state.bots[side];
  const item = state.items[bot.square] ?? null;
  if (item === null || bot.stunnedTurnsLeft > 0) return;
  const weight = weightOf(item, settings);
  if (bot.bagWeight + weight > settings.bagCapacityWeight) return;
  bot.bag.push(item);
  bot.bagWeight += weight;
  state.items[bot.square] = null;
}

function bank(state: DuelState, side: Side, settings: DuelSettings): DuelEvent[] {
  const bot = state.bots[side];
  if (bot.square !== bot.homeSquare || bot.bag.length === 0) return [];
  const points = bot.bag.reduce((sum, item) => sum + pointsOf(item, settings), 0);
  bot.score += points;
  bot.bag = [];
  bot.bagWeight = 0;
  return [{ kind: 'banked', side, points }];
}

function regrow(state: DuelState, settings: DuelSettings, random: Random): void {
  if (!random.isHit(settings.regrowthPercentPerTurn)) return;
  const kind = random.isHit(settings.goldPercentOfRegrowth) ? 'gold' : 'turnip';
  const size = settings.fieldSizeSquares;
  const taken = new Set([
    ...state.map.rocks,
    ...SIDES.flatMap((side) => [state.bots[side].square, state.bots[side].homeSquare]),
  ]);
  const isFree = (square: number) => state.items[square] === null && !taken.has(square);
  const freePairs: number[] = [];
  for (let square = 0; square < centerOf(size); square++) {
    if (isFree(square) && isFree(mirrorOf(square, size))) freePairs.push(square);
  }
  if (freePairs.length === 0) return;
  const square = random.pick(freePairs);
  state.items[square] = kind;
  state.items[mirrorOf(square, size)] = kind;
}

/** Both bots decide from the same moment, then move, pick up and bank, and then items grow. */
export function playTurn(
  state: DuelState,
  bots: Readonly<Record<Side, Bot>>,
  settings: DuelSettings,
  random: Random,
): TurnReport {
  const left = decide(state, 'left', bots.left, settings);
  const right = decide(state, 'right', bots.right, settings);
  const isEitherShielded = SIDES.some((side) => state.bots[side].shieldedTurnsLeft > 0);
  for (const bot of [state.bots.left, state.bots.right]) {
    bot.stunnedTurnsLeft = Math.max(0, bot.stunnedTurnsLeft - 1);
    bot.shieldedTurnsLeft = Math.max(0, bot.shieldedTurnsLeft - 1);
  }

  const targets = { left: left.target, right: right.target };
  const events = moveBots(state, targets, isEitherShielded, settings, random);
  for (const side of SIDES) {
    pickUp(state, side, settings);
    events.push(...bank(state, side, settings));
  }
  regrow(state, settings, random);
  state.turnsLeft--;
  return { decisions: { left: left.decision, right: right.decision }, events };
}
