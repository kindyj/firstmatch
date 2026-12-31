import {
  mixSeeds,
  playSeries,
  type Bot,
  type DuelSettings,
  type SeriesOutcome,
} from '@firstmatch/shared';

import type { Opponent } from './opponent.ts';

/** A series that was played, with the bots as they were then. */
export type PlayedSeries = {
  readonly bot: Bot;
  readonly opponent: Opponent;
  readonly outcome: SeriesOutcome;
};

const PRACTICE_SEED = 1;

/** Plays the player's next series. Each one has maps of its own, given by how many came before. */
export function playPracticeSeries(
  settings: DuelSettings,
  seriesCount: number,
  bot: Bot,
  opponent: Opponent,
): PlayedSeries {
  const seed = mixSeeds(PRACTICE_SEED, seriesCount);
  return {
    bot,
    opponent,
    outcome: playSeries(settings, seed, { bot, rival: opponent.bot }),
  };
}
