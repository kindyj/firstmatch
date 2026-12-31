import { z } from 'zod';

const count = (minimum: number, maximum: number) => z.int().min(minimum).max(maximum);

/** Everything about a duel that playtesting may change. */
export const duelSettingsSchema = z
  .strictObject({
    /** The field is this many squares on each side. An odd number, so that it has a center. */
    fieldSizeSquares: count(7, 31).refine((size) => size % 2 === 1, 'The field size must be odd'),
    turnCount: count(20, 1000),
    /** How many maps a series plays. */
    mapCount: count(1, 101),
    maxRules: count(1, 30),
    maxConditionsPerRule: count(1, 6),
    bagCapacityWeight: count(1, 30),
    /** Rocks and items come in pairs, one on each half of the field. */
    rockPairCount: count(0, 60),
    turnipPairCount: count(0, 60),
    goldPairCount: count(0, 60),
    turnipPoints: count(1, 20),
    turnipWeight: count(1, 10),
    goldPoints: count(1, 20),
    goldWeight: count(1, 10),
    /** The chance on each turn that a new pair of items grows. */
    regrowthPercentPerTurn: count(0, 100),
    /** The share of new pairs that are gold. */
    goldPercentOfRegrowth: count(0, 100),
    /** How many turns a bot sits out after it is knocked over. */
    stunTurns: count(0, 20),
    /** How many turns after that it can neither be knocked over nor knock the rival over. */
    shieldTurns: count(0, 20),
  })
  .refine(
    ({ fieldSizeSquares, rockPairCount }) => rockPairCount * 2 * 100 <= fieldSizeSquares ** 2 * 15,
    'Rocks may cover at most 15% of the field',
  )
  .refine(
    ({ fieldSizeSquares, turnipPairCount, goldPairCount }) =>
      (turnipPairCount + goldPairCount) * 2 * 2 <= fieldSizeSquares ** 2,
    'Items may cover at most half of the field',
  )
  .refine(
    ({ bagCapacityWeight, turnipWeight, goldWeight }) =>
      Math.max(turnipWeight, goldWeight) <= bagCapacityWeight,
    'Each kind of item must fit in an empty bag',
  );

export const duelChallengeSchema = z.strictObject({
  kind: z.literal('duel'),
  name: z.string().min(1).max(60),
  description: z.string().max(300),
  settings: duelSettingsSchema,
});

export type DuelSettings = Readonly<z.infer<typeof duelSettingsSchema>>;
export type DuelChallenge = Readonly<z.infer<typeof duelChallengeSchema>>;
