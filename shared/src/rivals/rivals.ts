import type { DuelAction, DuelCheck } from '../duel/index.ts';
import type { Bot, Comparison, Condition, Rule } from '../rules/index.ts';

/** A built-in bot to practice against. Beating it unlocks checks for the player's own rules. */
export type Rival = {
  readonly id: string;
  readonly name: string;
  readonly bot: Bot;
  readonly unlocks: readonly DuelCheck[];
};

export const startingChecks: readonly DuelCheck[] = ['always', 'myBag', 'nearestGold'];

const when = (check: DuelCheck, comparison: Comparison, number?: number): Condition => ({
  check,
  comparison,
  ...(number !== undefined && { number }),
});
const rule = (action: DuelAction, ...conditions: Condition[]): Rule => ({
  join: 'and',
  conditions: conditions.length > 0 ? conditions : [{ check: 'always' }],
  action,
});

/**
 * In the order a player meets them, from the simplest to the strongest. The last three go round in
 * a ring: Heckler robs Hoarder, Hoarder outcollects Banker, and Banker never lets Heckler near.
 */
export const rivals: readonly Rival[] = [
  {
    id: 'plodder',
    name: 'Plodder',
    bot: [rule('goHome', when('myBag', 'atLeast', 8)), rule('goToTurnip')],
    unlocks: ['nearestTurnip'],
  },
  {
    id: 'nibbler',
    name: 'Nibbler',
    bot: [rule('goHome', when('myBag', 'atLeast', 1)), rule('goToTurnip')],
    unlocks: ['myHome'],
  },
  {
    id: 'magpie',
    name: 'Magpie',
    bot: [rule('goHome', when('myBag', 'atLeast', 1)), rule('goToGold'), rule('goToCenter')],
    unlocks: ['rival'],
  },
  {
    id: 'nervy',
    name: 'Nervy',
    bot: [
      rule('runFromRival', when('rival', 'atMost', 2), when('myBag', 'atLeast', 2)),
      rule('goHome', when('myBag', 'atLeast', 4)),
      rule('goToGold', when('nearestGold', 'atMost', 4)),
      rule('goToTurnip'),
    ],
    unlocks: ['bagsCompared'],
  },
  {
    id: 'mugger',
    name: 'Mugger',
    bot: [
      rule('chaseRival', when('bagsCompared', 'lessThan'), when('rival', 'atMost', 4)),
      rule('goHome', when('myBag', 'atLeast', 3)),
      rule('goToTurnip'),
    ],
    unlocks: ['rivalBag'],
  },
  {
    id: 'heckler',
    name: 'Heckler',
    bot: [
      rule('chaseRival', when('rivalBag', 'atLeast', 3), when('myBag', 'lessThan', 2)),
      rule('goHome', when('myBag', 'atLeast', 3)),
      rule('goToGold', when('nearestGold', 'atMost', 5)),
      rule('goToTurnip'),
    ],
    unlocks: ['turnsLeft'],
  },
  {
    id: 'hoarder',
    name: 'Hoarder',
    bot: [
      rule('goHome', when('turnsLeft', 'lessThan', 15), when('myBag', 'atLeast', 1)),
      rule('goToGold'),
      rule('goToTurnip'),
      rule('goHome', when('myBag', 'atLeast', 1)),
    ],
    unlocks: ['myLead', 'rivalLead'],
  },
  {
    id: 'banker',
    name: 'Banker',
    bot: [
      rule('goHome', when('turnsLeft', 'lessThan', 15), when('myBag', 'atLeast', 1)),
      rule('goHome', when('bagsCompared', 'moreThan'), when('rival', 'atMost', 3)),
      rule('goHome', when('myBag', 'atLeast', 3)),
      rule('goToGold', when('nearestGold', 'atMost', 5)),
      rule('goToTurnip'),
    ],
    unlocks: [],
  },
];

/** What a player may use after beating these rivals, on top of what everyone starts with. */
export function checksUnlockedBy(defeatedRivalIds: readonly string[]): readonly DuelCheck[] {
  const defeated = rivals.filter(({ id }) => defeatedRivalIds.includes(id));
  return [...startingChecks, ...defeated.flatMap(({ unlocks }) => unlocks)];
}
