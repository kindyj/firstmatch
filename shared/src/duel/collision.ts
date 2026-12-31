import type { Random } from '../random/index.ts';
import type { DuelSettings } from './challenge.ts';
import type { DuelEvent } from './event.ts';
import { otherSide, type Side } from './field.ts';
import type { DuelState } from './state.ts';

/** The free squares around a bot, nearest first. */
function freeSquaresNear(state: DuelState, side: Side): number[] {
  const { bots, items, map } = state;
  const { square, homeSquare } = bots[side];
  const kept = [square, homeSquare, bots[otherSide(side)].square];
  const stepsTo = (candidate: number) => map.routes[side].stepsBetween(square, candidate);
  const free = items.flatMap((item, candidate) => {
    const steps = stepsTo(candidate);
    return item === null && steps !== null && !kept.includes(candidate)
      ? [{ candidate, steps }]
      : [];
  });
  // Of two as near, each side takes the other's mirror image.
  const tieOrder = side === 'left' ? 1 : -1;
  free.sort((a, b) => a.steps - b.steps || (a.candidate - b.candidate) * tieOrder);
  return free.map(({ candidate }) => candidate);
}

/** Empties the bot's bag on the squares around it. What finds no free square is lost. */
function knockOver(state: DuelState, side: Side, settings: DuelSettings): DuelEvent {
  const bot = state.bots[side];
  const squares = freeSquaresNear(state, side);
  for (const [index, item] of bot.bag.entries()) {
    const square = squares[index];
    if (square !== undefined) state.items[square] = item;
  }
  const spilledItemCount = bot.bag.length;
  bot.bag = [];
  bot.bagWeight = 0;
  bot.stunnedTurnsLeft = settings.stunTurns;
  bot.shieldedTurnsLeft = settings.stunTurns + settings.shieldTurns;
  return { kind: 'knockedOver', side, spilledItemCount };
}

/**
 * Moves both bots to their targets at once. They collide when they want the same square or each
 * other's: the one carrying less moves on and the other is knocked over where it stood. When
 * neither can be, they pass each other, and chance gives one of them a square both wanted.
 */
export function moveBots(
  state: DuelState,
  targets: Readonly<Record<Side, number>>,
  isEitherShielded: boolean,
  settings: DuelSettings,
  random: Random,
): DuelEvent[] {
  const { left, right } = state.bots;
  const isSwap = targets.left === right.square && targets.right === left.square;
  const isSameSquare = targets.left === targets.right;

  if ((isSwap || isSameSquare) && !isEitherShielded && left.bagWeight !== right.bagWeight) {
    const heavier: Side = left.bagWeight > right.bagWeight ? 'left' : 'right';
    const lighter = otherSide(heavier);
    if (targets[lighter] !== state.bots[heavier].square) {
      state.bots[lighter].square = targets[lighter];
    }
    return [knockOver(state, heavier, settings)];
  }

  if (!isSameSquare) {
    left.square = targets.left;
    right.square = targets.right;
    return [];
  }
  const isEitherStandingThere = targets.left === left.square || targets.right === right.square;
  if (!isEitherStandingThere) {
    const side = random.pick(['left', 'right'] as const);
    state.bots[side].square = targets[side];
  }
  return [];
}
