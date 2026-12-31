import {
  decodeBot,
  defaultDuelChallenge,
  duelLimits,
  encodeBot,
  type Bot,
} from '@firstmatch/shared';

import { findOpponent, FRIEND_ID, type Opponent } from './opponent.ts';
import type { PlayedSeries } from './play-series.ts';

const { settings } = defaultDuelChallenge;
const limits = duelLimits(settings);
const LARGEST_SEED = 2 ** 32 - 1;

/** One match with all it takes to play it again. */
export type OpenedMatch = {
  readonly matchNumber: number;
  readonly seed: number;
  readonly bot: Bot;
  readonly opponent: Opponent;
};

/**
 * The replay's address for one match of a series. It holds the seed and both bots, so it always
 * opens that match: not one of a later series, and not one played with rules changed since.
 */
export function replayAddress({ bot, opponent, outcome }: PlayedSeries, matchIndex: number) {
  const match = outcome.matches[matchIndex];
  if (match === undefined) throw new RangeError(`The series has no match ${matchIndex}.`);
  return {
    pathname: '/replay',
    params: {
      match: String(matchIndex + 1),
      seed: String(match.seed),
      bot: encodeBot(limits.vocabulary, bot),
      rival: opponent.id,
      ...(opponent.id === FRIEND_ID && { rivalBot: encodeBot(limits.vocabulary, opponent.bot) }),
    },
  } as const;
}

type Parameters = Readonly<Record<string, string | string[] | undefined>>;

function readNumber(text: unknown, minimum: number, maximum: number): number | null {
  if (typeof text !== 'string' || !/^\d{1,10}$/.test(text)) return null;
  const number = Number(text);
  return number >= minimum && number <= maximum ? number : null;
}

function readBot(code: unknown): Bot | null {
  const verdict = decodeBot(code, limits);
  return verdict.isAccepted ? verdict.bot : null;
}

/** The match an address names, or null when it names none. */
export function matchToOpen(params: Parameters): OpenedMatch | null {
  const matchNumber = readNumber(params.match, 1, settings.mapCount);
  const seed = readNumber(params.seed, 0, LARGEST_SEED);
  const bot = readBot(params.bot);
  const opponent =
    typeof params.rival === 'string' ? findOpponent(params.rival, readBot(params.rivalBot)) : null;
  if (matchNumber === null || seed === null || bot === null || opponent === null) return null;
  return { matchNumber, seed, bot, opponent };
}
