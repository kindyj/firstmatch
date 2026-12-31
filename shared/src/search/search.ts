import { createSeriesMaps, type DuelChallenge, duelLimits } from '../duel/index.ts';
import { mixSeeds } from '../random/index.ts';
import { type Bot, type BotLimits, checkBot } from '../rules/index.ts';
import { searchIsland, shapeOf, type IslandFind, type RatedBot } from './island.ts';
import { chooseSpread } from './spread.ts';
import { playTournament, type NamedBot, type Standing } from './tournament.ts';

/** How much work a search may do. More finds stronger bots and takes longer. */
export type SearchBudget = {
  /** How many separate searches run, each also measured against the finds of the ones before. */
  readonly islandCount: number;
  readonly generationCount: number;
  readonly populationSize: number;
  /** Maps in each series while searching. */
  readonly mapsPerSeries: number;
  readonly finalistsPerIsland: number;
  /**
   * Maps in each series of the final tournament. A gate needs many: chance alone moves a win share
   * by about 8 points either way on 41 maps, and by about 4 on 151.
   */
  readonly finalMapCount: number;
  /** How many bots to return in the spread from weak to strong. */
  readonly spreadCount: number;
};

export type SearchOptions = {
  /** Bots to measure against, such as the built-in rivals. */
  readonly pool: readonly NamedBot[];
  readonly budget: SearchBudget;
  readonly seed: number;
};

export type SearchReport = {
  readonly strongest: Standing;
  /** The final tournament of the pool and every search's finds, best first. */
  readonly standings: readonly Standing[];
  /** Bots from weak to strong, for a board that needs entries at every strength. */
  readonly spread: readonly RatedBot[];
  /** Pool bots the challenge does not allow, which took no part. */
  readonly refusedPoolNames: readonly string[];
};

/** Parts of a search that need their own random numbers, numbered past any island. */
const FINAL_SEED_INDEX = 1000;
const TWO_RULE_SEED_INDEX = 1001;
const COUNTER_SEED_INDEX = 1002;
const KNOWN_SEED_INDEX = 1003;

/** How many of the strongest bots known the counter search is set against. */
const COUNTERED_BOTS = 5;

const FOUND = 'Found';
const COUNTER = 'Counter';
const TWO_RULE = 'Two-rule';

/** Names finds and leaves out any that look like one already among the contenders. */
function addFinds(contenders: NamedBot[], label: string, bots: readonly Bot[]): void {
  const shapes = new Set(contenders.map(({ bot }) => shapeOf(bot)));
  let number = contenders.filter(({ name }) => name.startsWith(label)).length;
  for (const bot of bots) {
    const shape = shapeOf(bot);
    if (shapes.has(shape)) continue;
    shapes.add(shape);
    number++;
    contenders.push({ name: `${label} ${number}`, bot });
  }
}

/**
 * Searches a challenge for strong bots. Several islands look on their own, one more starts from
 * everything known and looks for a way to beat the best of it, and one is held to two rules. All
 * they find then meets in a tournament.
 */
export function searchChallenge(
  challenge: DuelChallenge,
  { pool, budget, seed }: SearchOptions,
): SearchReport {
  const { settings } = challenge;
  const limits = duelLimits(settings);
  const isLegal = ({ bot }: NamedBot) => checkBot(bot, limits).isAccepted;
  const contenders = pool.filter(isLegal);
  const refusedPoolNames = pool.filter((entry) => !isLegal(entry)).map(({ name }) => name);
  const tried: RatedBot[] = [];

  const mapsOf = (mapCount: number, seedIndex: number) =>
    createSeriesMaps({ ...settings, mapCount }, mixSeeds(seed, seedIndex));

  function explore(
    seedIndex: number,
    islandLimits: BotLimits,
    rivals: readonly Bot[],
    ancestors: readonly Bot[] = [],
  ): IslandFind {
    const { generationCount, populationSize, mapsPerSeries, finalistsPerIsland } = budget;
    const find = searchIsland({
      settings,
      limits: islandLimits,
      rivals,
      ancestors,
      generationCount,
      populationSize,
      mapsPerSeries,
      finalistCount: finalistsPerIsland,
      seed: mixSeeds(seed, seedIndex),
    });
    tried.push(...find.tried);
    return find;
  }

  const poolBots = contenders.map(({ bot }) => bot);
  const islandBests: Bot[] = [];
  for (let index = 0; index < budget.islandCount; index++) {
    const { finalists } = explore(index, limits, [...poolBots, ...islandBests]);
    islandBests.push(...finalists.slice(0, 1));
    addFinds(contenders, FOUND, finalists);
  }
  const known = playTournament(
    settings,
    mapsOf(budget.mapsPerSeries, KNOWN_SEED_INDEX),
    contenders,
  );
  const knownBots = known.map(({ bot }) => bot);
  const strongest = knownBots.slice(0, COUNTERED_BOTS);
  const counters = explore(COUNTER_SEED_INDEX, limits, strongest, knownBots).finalists;
  addFinds(contenders, COUNTER, counters);

  const twoRuleLimits = { ...limits, maxRules: Math.min(2, limits.maxRules) };
  const twoRuleRivals = [...poolBots, ...islandBests];
  const twoRuleFinds = explore(TWO_RULE_SEED_INDEX, twoRuleLimits, twoRuleRivals).finalists;
  addFinds(contenders, TWO_RULE, twoRuleFinds);

  const finalMaps = mapsOf(budget.finalMapCount, FINAL_SEED_INDEX);
  const standings = playTournament(settings, finalMaps, contenders);
  const [winner] = standings;
  if (winner === undefined) throw new Error('The search found no bots: its budget is empty.');

  return {
    strongest: winner,
    standings,
    spread: chooseSpread(
      settings,
      finalMaps,
      tried,
      standings.map(({ bot }) => bot),
      budget.spreadCount,
    ),
    refusedPoolNames,
  };
}
