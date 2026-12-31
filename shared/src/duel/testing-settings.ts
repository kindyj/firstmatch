import type { DuelSettings } from './challenge.ts';

/** Settings the duel's tests are written against, apart from the ones players get. */
export const testingSettings: DuelSettings = {
  fieldSizeSquares: 11,
  turnCount: 60,
  mapCount: 5,
  maxRules: 6,
  maxConditionsPerRule: 3,
  bagCapacityWeight: 5,
  rockPairCount: 5,
  turnipPairCount: 8,
  goldPairCount: 1,
  turnipPoints: 1,
  turnipWeight: 1,
  goldPoints: 3,
  goldWeight: 2,
  regrowthPercentPerTurn: 20,
  goldPercentOfRegrowth: 15,
  stunTurns: 2,
  shieldTurns: 4,
};

/** An empty field: no rocks, no items, and nothing grows. */
export const bareSettings: DuelSettings = {
  ...testingSettings,
  rockPairCount: 0,
  turnipPairCount: 0,
  goldPairCount: 0,
  regrowthPercentPerTurn: 0,
};
