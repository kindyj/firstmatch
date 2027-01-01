import {
  checksUnlockedBy,
  createBotSchema,
  defaultDuelChallenge,
  duelLimits,
  rivals,
  type Bot,
  type BotLimits,
} from '@firstmatch/shared';
import { z } from 'zod';

const VERSION = 1;

export const themeIds = ['arcade', 'harvest', 'workbench'] as const;
export const lightings = ['dark', 'light'] as const;

export type ThemeId = (typeof themeIds)[number];
export type Lighting = (typeof lightings)[number];

/** Everything the app keeps on the device. */
export type SavedGame = {
  /** The player's bot. It may have no rules while it is being written. */
  readonly bot: Bot;
  readonly defeatedRivalIds: readonly string[];
  /** Which set of maps practice is on. It goes up by one when the player asks for new maps. */
  readonly seriesCount: number;
  readonly themeId: ThemeId;
  readonly lighting: Lighting;
  /** A bot from a friend's code, to practice against. */
  readonly friendBot: Bot | null;
};

/** One rule that never goes home: the first match shows what is missing. */
export const freshGame: SavedGame = {
  bot: [{ join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' }],
  defeatedRivalIds: [],
  seriesCount: 0,
  themeId: 'arcade',
  lighting: 'dark',
  friendBot: null,
};

/** The settings practice is played with. */
export const practiceSettings = defaultDuelChallenge.settings;
/** What any bot may be made of, with every check unlocked. */
export const wholeLimits: BotLimits = duelLimits(practiceSettings);

/** What the player's bot may be made of so far. */
export function limitsOf({ defeatedRivalIds }: Pick<SavedGame, 'defeatedRivalIds'>): BotLimits {
  return duelLimits(practiceSettings, checksUnlockedBy(defeatedRivalIds));
}

const rivalIds = rivals.map(({ id }) => id);

const headingSchema = z.looseObject({ version: z.literal(VERSION) });
const partSchemas = {
  defeatedRivalIds: z.array(z.enum(rivalIds)),
  seriesCount: z.int().min(0),
  themeId: z.enum(themeIds),
  lighting: z.enum(lightings),
};

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

export type SavedReading = {
  readonly game: SavedGame;
  /** Whether all that was saved is in the game. What is not would be lost by writing over it. */
  readonly isWhole: boolean;
};

/**
 * Reads what was saved. Text that is not a saved game of this version is a fresh start. A part that
 * cannot be read falls back alone, so a bot made illegal by an update costs no progress.
 */
export function readSavedGame(text: string | null): SavedReading {
  if (text === null) return { game: freshGame, isWhole: true };
  const heading = headingSchema.safeParse(parseJson(text));
  if (!heading.success) return { game: freshGame, isWhole: false };
  const saved = heading.data;
  let isWhole = true;

  function readPart<Part>(candidate: unknown, schema: z.ZodType<Part>, fallback: Part): Part {
    if (candidate === undefined) return fallback;
    const parsed = schema.safeParse(candidate);
    if (parsed.success) return parsed.data;
    isWhole = false;
    return fallback;
  }

  const { defeatedRivalIds, seriesCount, themeId, lighting } = partSchemas;
  const defeated = readPart(saved.defeatedRivalIds, defeatedRivalIds, freshGame.defeatedRivalIds);
  const botSchema = createBotSchema(limitsOf({ defeatedRivalIds: defeated }));
  const game: SavedGame = {
    bot: readPart(saved.bot, z.union([z.tuple([]), botSchema]), freshGame.bot),
    defeatedRivalIds: defeated,
    seriesCount: readPart(saved.seriesCount, seriesCount, freshGame.seriesCount),
    themeId: readPart(saved.themeId, themeId, freshGame.themeId),
    lighting: readPart(saved.lighting, lighting, freshGame.lighting),
    friendBot: readPart(saved.friendBot, createBotSchema(wholeLimits).nullable(), null),
  };
  return { game, isWhole };
}

export function writeSavedGame(game: SavedGame): string {
  return JSON.stringify({ version: VERSION, ...game });
}
