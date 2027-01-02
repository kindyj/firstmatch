import { type DuelMap, type DuelSettings, playSeriesOn } from '../duel/index.ts';
import type { Bot } from '../rules/index.ts';
import { shapeOf, type RatedBot } from './island.ts';
import { averageOf, winShareOf, withoutIdleRules } from './tournament.ts';

/** Plays a bot against each rival, or gives null for one that never scores and so is no challenge. */
function rate(
  settings: DuelSettings,
  maps: readonly DuelMap[],
  bot: Bot,
  rivals: readonly Bot[],
): RatedBot | null {
  const series = rivals.map((rival) => playSeriesOn(maps, settings, { bot, rival }));
  const canScore = series.some(({ bot: { bankCount } }) => bankCount > 0);
  return canScore ? { bot, winShare: averageOf(series.map(winShareOf)) } : null;
}

/** Takes every so many of a list, first and last included, to give as many as asked. */
function evenlyFrom<Entry>(entries: readonly Entry[], wantedCount: number): Entry[] {
  if (entries.length <= wantedCount) return [...entries];
  const gap = (entries.length - 1) / Math.max(1, wantedCount - 1);
  return Array.from({ length: wantedCount }, (_, index) => entries[Math.round(index * gap)]).filter(
    (entry) => entry !== undefined,
  );
}

/**
 * Picks bots from weak to strong. Each is measured against the same rivals, and the ones kept are
 * those nearest to evenly spaced strengths, so weak, middling and strong are all covered.
 */
export function chooseSpread(
  settings: DuelSettings,
  maps: readonly DuelMap[],
  candidates: readonly RatedBot[],
  contenders: readonly Bot[],
  wantedCount: number,
): RatedBot[] {
  const byShape = new Map<string, Bot>();
  const rivals = evenlyFrom(contenders, 6);
  // Playing a candidate out costs time, so only three for each place are.
  const sampled = evenlyFrom(
    [...candidates].sort((a, b) => a.winShare - b.winShare),
    wantedCount * 3,
  );
  for (const { bot } of sampled) {
    const trimmed = withoutIdleRules(settings, maps, bot, rivals);
    byShape.set(shapeOf(trimmed), trimmed);
  }
  const rated = [...byShape.values()]
    .map((bot) => rate(settings, maps, bot, rivals))
    .filter((entry) => entry !== null)
    .sort((a, b) => a.winShare - b.winShare);

  const weakest = rated[0]?.winShare ?? 0;
  const strongest = rated.at(-1)?.winShare ?? 0;
  const chosen: RatedBot[] = [];
  for (let place = 0; place < wantedCount && rated.length > 0; place++) {
    const wanted = weakest + ((strongest - weakest) * place) / Math.max(1, wantedCount - 1);
    const distances = rated.map(({ winShare }) => Math.abs(winShare - wanted));
    chosen.push(...rated.splice(distances.indexOf(Math.min(...distances)), 1));
  }
  return chosen.sort((a, b) => a.winShare - b.winShare);
}
