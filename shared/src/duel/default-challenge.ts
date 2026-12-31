import type { DuelChallenge } from './challenge.ts';

/** The duel that practice is played on. Every number is a starting value, open to playtesting. */
export const defaultDuelChallenge: DuelChallenge = {
  kind: 'duel',
  name: 'Night harvest',
  description:
    'Food is scarce. A few turnips lie about at first, and a little more grows all night.',
  settings: {
    fieldSizeSquares: 9,
    turnCount: 120,
    mapCount: 21,
    maxRules: 8,
    maxConditionsPerRule: 3,
    bagCapacityWeight: 8,
    rockPairCount: 5,
    turnipPairCount: 4,
    goldPairCount: 0,
    turnipPoints: 1,
    turnipWeight: 1,
    goldPoints: 3,
    goldWeight: 1,
    regrowthPercentPerTurn: 10,
    goldPercentOfRegrowth: 20,
    stunTurns: 5,
    shieldTurns: 3,
  },
};
