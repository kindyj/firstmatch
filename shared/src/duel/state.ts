import type { DuelSettings } from './challenge.ts';
import type { Side } from './field.ts';
import type { DuelMap } from './map.ts';

export type ItemKind = 'turnip' | 'gold';

export type BotState = {
  readonly homeSquare: number;
  square: number;
  bag: ItemKind[];
  bagWeight: number;
  score: number;
  stunnedTurnsLeft: number;
  /** While shielded, a bot can neither be knocked over nor knock the rival over. */
  shieldedTurnsLeft: number;
};

/** A duel under way. Playing a turn changes it. */
export type DuelState = {
  readonly map: DuelMap;
  /** What lies on each square. */
  readonly items: (ItemKind | null)[];
  readonly bots: Readonly<Record<Side, BotState>>;
  turnsLeft: number;
};

function botAt(homeSquare: number): BotState {
  return {
    homeSquare,
    square: homeSquare,
    bag: [],
    bagWeight: 0,
    score: 0,
    stunnedTurnsLeft: 0,
    shieldedTurnsLeft: 0,
  };
}

export function createDuelState(map: DuelMap, settings: DuelSettings): DuelState {
  const items = new Array<ItemKind | null>(settings.fieldSizeSquares ** 2).fill(null);
  for (const square of map.turnips) items[square] = 'turnip';
  for (const square of map.gold) items[square] = 'gold';
  return {
    map,
    items,
    bots: { left: botAt(map.homes.left), right: botAt(map.homes.right) },
    turnsLeft: settings.turnCount,
  };
}

export function weightOf(item: ItemKind, settings: DuelSettings): number {
  return item === 'gold' ? settings.goldWeight : settings.turnipWeight;
}

export function pointsOf(item: ItemKind, settings: DuelSettings): number {
  return item === 'gold' ? settings.goldPoints : settings.turnipPoints;
}
