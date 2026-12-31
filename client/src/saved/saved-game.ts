import {
  checkBot,
  checksUnlockedBy,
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
  /** How many series were played, which gives the next one maps of its own. */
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

// A part that cannot be read falls back alone, so a bot made illegal by an update costs no progress.
const savedSchema = z.object({
  version: z.literal(VERSION),
  bot: z.unknown().optional(),
  defeatedRivalIds: z.array(z.enum(rivalIds)).catch([]),
  seriesCount: z.int().min(0).catch(freshGame.seriesCount),
  themeId: z.enum(themeIds).catch(freshGame.themeId),
  lighting: z.enum(lightings).catch(freshGame.lighting),
  friendBot: z.unknown().optional(),
});

function readBot(candidate: unknown, limits: BotLimits): Bot | null {
  const verdict = checkBot(candidate, limits);
  return verdict.isAccepted ? verdict.bot : null;
}

function isEmptyList(candidate: unknown): boolean {
  return Array.isArray(candidate) && candidate.length === 0;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

/** Reads what was saved. Text that is not a saved game of this version is a fresh start. */
export function readSavedGame(text: string | null): SavedGame {
  const parsed = savedSchema.safeParse(text === null ? null : parseJson(text));
  if (!parsed.success) return freshGame;
  const { bot, defeatedRivalIds, seriesCount, themeId, lighting, friendBot } = parsed.data;
  return {
    bot: isEmptyList(bot) ? [] : (readBot(bot, limitsOf({ defeatedRivalIds })) ?? freshGame.bot),
    defeatedRivalIds,
    seriesCount,
    themeId,
    lighting,
    friendBot: readBot(friendBot, wholeLimits),
  };
}

export function writeSavedGame(game: SavedGame): string {
  return JSON.stringify({ version: VERSION, ...game });
}
