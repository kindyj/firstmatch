import { createSeriesMaps, type DuelSettings } from '../duel/index.ts';
import { createRandom, mixSeeds } from '../random/index.ts';
import type { Bot, BotLimits, Rule } from '../rules/index.ts';
import { createBotMaker } from './bot-maker.ts';
import { winShareAgainst, withoutIdleRules } from './tournament.ts';

/** A separate line of search: a population that never mixes with another's. */
export type Island = {
  readonly settings: DuelSettings;
  readonly limits: BotLimits;
  /** What its bots are measured against from the start. */
  readonly rivals: readonly Bot[];
  /** Bots to start from, each with changed copies. With none, it starts from nothing known. */
  readonly ancestors: readonly Bot[];
  readonly generationCount: number;
  readonly populationSize: number;
  readonly mapsPerSeries: number;
  readonly finalistCount: number;
  readonly seed: number;
};

export type RatedBot = { readonly bot: Bot; readonly winShare: number };

export type IslandFind = {
  /** The best of the last generation, no two of them alike but for their numbers. */
  readonly finalists: readonly Bot[];
  /** Some of what was tried along the way, weak bots included. */
  readonly tried: readonly RatedBot[];
};

/** A generation also plays this many of the latest leaders, so that a leader must be beaten. */
const REMEMBERED_LEADERS = 5;
const SURVIVING_SHARE = 0.25;
const TRIED_KEPT_PER_GENERATION = 6;

/** What a bot looks like with its numbers left out: two bots alike in this play much the same. */
export function shapeOf(bot: Bot): string {
  const ruleShape = ({ join, conditions, action }: Rule) => {
    const parts = conditions.map(({ check, comparison = '' }) => check + comparison).sort();
    return `${parts.join(join)}>${action}`;
  };
  return bot.map(ruleShape).join('|');
}

export function searchIsland(island: Island): IslandFind {
  const { settings, limits, rivals, ancestors, generationCount, populationSize, seed } = island;
  const random = createRandom(seed);
  const maker = createBotMaker(limits, random);
  const survivorCount = Math.max(2, Math.floor(populationSize * SURVIVING_SHARE));
  const tried: RatedBot[] = [];
  let leaders: Bot[] = [];
  let ranked: RatedBot[] = [];
  let population: Bot[] = Array.from({ length: populationSize }, (_, index) => {
    const ancestor = ancestors[index % Math.max(1, ancestors.length)];
    if (ancestor === undefined) return maker.invent();
    return index < ancestors.length ? ancestor : maker.change(ancestor);
  });

  function breed(): Bot {
    const parent = random.pick(ranked.slice(0, survivorCount)).bot;
    const kind = random.nextBelow(10);
    if (kind === 0) return maker.invent();
    if (kind <= 2) return maker.cross(parent, random.pick(ranked).bot);
    return maker.change(parent);
  }

  function mapsOf(generation: number) {
    const mapCount = island.mapsPerSeries;
    return createSeriesMaps({ ...settings, mapCount }, mixSeeds(seed, generation));
  }

  for (let generation = 0; generation < generationCount; generation++) {
    const maps = mapsOf(generation);
    const measuredAgainst = [...rivals, ...leaders];
    ranked = population
      .map((bot) => ({ bot, winShare: winShareAgainst(settings, maps, bot, measuredAgainst) }))
      .sort((a, b) => b.winShare - a.winShare);
    const spacing = Math.max(1, Math.floor(ranked.length / TRIED_KEPT_PER_GENERATION));
    tried.push(...ranked.filter((_, place) => place % spacing === 0));

    const leader = ranked[0]?.bot;
    if (leader) leaders = [leader, ...leaders].slice(0, REMEMBERED_LEADERS);
    const survivors = ranked.slice(0, survivorCount).map(({ bot }) => bot);
    const children = Array.from({ length: populationSize - survivorCount }, breed);
    population = [...survivors, ...children];
  }

  const finalists = new Map<string, Bot>();
  const finalMaps = mapsOf(generationCount);
  for (const { bot } of ranked) {
    if (finalists.size >= island.finalistCount) break;
    const trimmed = withoutIdleRules(settings, finalMaps, bot, [...rivals, ...leaders]);
    const shape = shapeOf(trimmed);
    if (!finalists.has(shape)) finalists.set(shape, trimmed);
  }
  return { finalists: [...finalists.values()], tried };
}
