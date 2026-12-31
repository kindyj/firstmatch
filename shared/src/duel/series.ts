import { mixSeeds } from '../random/index.ts';
import type { Bot } from '../rules/index.ts';
import type { DuelSettings } from './challenge.ts';
import { createDuelMap, type DuelMap } from './map.ts';
import { playMatch, recordMatch, type BotTally } from './match.ts';
import type { Replay } from './replay.ts';

export type SeriesBots = { readonly bot: Bot; readonly rival: Bot };

export type SeriesMatch = {
  /** Gives the match's map again, for its replay. */
  readonly seed: number;
  readonly score: number;
  readonly rivalScore: number;
};

/** A series as the bot saw it. The bot plays from the left home, and the rival from the right. */
export type SeriesOutcome = {
  readonly winCount: number;
  readonly lossCount: number;
  readonly tieCount: number;
  readonly matches: readonly SeriesMatch[];
  /** All turns of all matches: what the tallies' turn counts are a share of. */
  readonly turnCount: number;
  readonly bot: BotTally;
  readonly rival: BotTally;
};

export function matchSeeds(settings: DuelSettings, seriesSeed: number): number[] {
  return Array.from({ length: settings.mapCount }, (_, index) => mixSeeds(seriesSeed, index));
}

/** The maps of a series, to be shared by every pair of bots that plays it. */
export function createSeriesMaps(settings: DuelSettings, seriesSeed: number): DuelMap[] {
  return matchSeeds(settings, seriesSeed).map((seed) => createDuelMap(settings, seed));
}

function addTallies(tallies: readonly BotTally[]): BotTally {
  const total = (pick: (tally: BotTally) => number) =>
    tallies.reduce((sum, tally) => sum + pick(tally), 0);
  return {
    ruleFireCounts: (tallies[0]?.ruleFireCounts ?? []).map((_, ruleIndex) =>
      total((tally) => tally.ruleFireCounts[ruleIndex] ?? 0),
    ),
    noRuleTurnCount: total((tally) => tally.noRuleTurnCount),
    stunnedTurnCount: total((tally) => tally.stunnedTurnCount),
    bankCount: total((tally) => tally.bankCount),
    knockedOverCount: total((tally) => tally.knockedOverCount),
    unbankedItemCount: total((tally) => tally.unbankedItemCount),
  };
}

export function playSeriesOn(
  maps: readonly DuelMap[],
  settings: DuelSettings,
  { bot, rival }: SeriesBots,
): SeriesOutcome {
  const played = maps.map((map) => playMatch(settings, map, { left: bot, right: rival }));
  const matches = played.map(({ score }, index) => ({
    seed: maps[index]?.seed ?? 0,
    score: score.left,
    rivalScore: score.right,
  }));
  return {
    winCount: matches.filter(({ score, rivalScore }) => score > rivalScore).length,
    lossCount: matches.filter(({ score, rivalScore }) => score < rivalScore).length,
    tieCount: matches.filter(({ score, rivalScore }) => score === rivalScore).length,
    matches,
    turnCount: maps.length * settings.turnCount,
    bot: addTallies(played.map(({ tallies }) => tallies.left)),
    rival: addTallies(played.map(({ tallies }) => tallies.right)),
  };
}

/** Plays two bots over the maps that a seed gives. */
export function playSeries(
  settings: DuelSettings,
  seriesSeed: number,
  bots: SeriesBots,
): SeriesOutcome {
  return playSeriesOn(createSeriesMaps(settings, seriesSeed), settings, bots);
}

/** The replay of one match of a series, from the seed the series gave for it. */
export function replayMatch(settings: DuelSettings, matchSeed: number, bots: SeriesBots): Replay {
  const map = createDuelMap(settings, matchSeed);
  return recordMatch(settings, map, { left: bots.bot, right: bots.rival }).replay;
}
