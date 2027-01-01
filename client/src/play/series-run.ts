import {
  mixSeeds,
  playSeries,
  type Bot,
  type DuelSettings,
  type SeriesOutcome,
} from '@firstmatch/shared';

import { matchToWatch } from './match-to-watch.ts';
import type { Opponent } from './opponent.ts';

/** A series that was played, and the match of it in front. */
export type SeriesRun = {
  readonly bot: Bot;
  readonly outcome: SeriesOutcome;
  /** Which set of maps it was played on. */
  readonly mapsNumber: number;
  /** How many the bot before won on the same maps, or null when there is nothing to compare. */
  readonly previousWinCount: number | null;
  readonly matchIndex: number;
  /** Goes up with every match put in front, so that the same one can play again. */
  readonly showingNumber: number;
};

/** A rival beaten for the first time: what that unlocked, and the match that was in front then. */
export type News = {
  readonly unlockedChecks: readonly string[];
  readonly showingNumber: number;
};

const PRACTICE_SEED = 1;

/** The seed of a set of practice maps. Every device gets the same sets in the same order. */
export function practiceSeed(mapsNumber: number): number {
  return mixSeeds(PRACTICE_SEED, mapsNumber);
}

/**
 * Plays a bot over a set of maps. After a change of rules on the same maps, the same match stays in
 * front and the wins can be compared. Otherwise the match with the most to learn from is put there.
 */
export function runSeries(
  settings: DuelSettings,
  before: SeriesRun | null,
  bot: Bot,
  opponent: Opponent,
  mapsNumber: number,
): SeriesRun {
  const outcome = playSeries(settings, practiceSeed(mapsNumber), { bot, rival: opponent.bot });
  const isSameMaps = before?.mapsNumber === mapsNumber;
  return {
    bot,
    outcome,
    mapsNumber,
    previousWinCount: isSameMaps ? before.outcome.winCount : null,
    matchIndex: isSameMaps ? before.matchIndex : (matchToWatch(outcome.matches)?.matchIndex ?? 0),
    showingNumber: (before?.showingNumber ?? 0) + 1,
  };
}

export function showMatch(run: SeriesRun, matchIndex: number): SeriesRun {
  return { ...run, matchIndex, showingNumber: run.showingNumber + 1 };
}
