import {
  type DuelMap,
  type DuelSettings,
  playSeriesOn,
  type SeriesOutcome,
} from '../duel/index.ts';
import type { Bot } from '../rules/index.ts';

export type NamedBot = { readonly name: string; readonly bot: Bot };

export type Standing = NamedBot & {
  /** The share of all its matches that it won, from 0 to 1, with a tie as half a win. */
  readonly winShare: number;
  /** The same against each other contender, by name. */
  readonly winShares: Readonly<Record<string, number>>;
};

export function winShareOf({ winCount, tieCount, matches }: SeriesOutcome): number {
  return (winCount + tieCount / 2) / matches.length;
}

export function averageOf(numbers: readonly number[]): number {
  return numbers.reduce((sum, number) => sum + number, 0) / Math.max(1, numbers.length);
}

/** How much of its matches a bot wins against each rival, averaged. */
export function winShareAgainst(
  settings: DuelSettings,
  maps: readonly DuelMap[],
  bot: Bot,
  rivals: readonly Bot[],
): number {
  return averageOf(rivals.map((rival) => winShareOf(playSeriesOn(maps, settings, { bot, rival }))));
}

/** Every contender plays every other on the same maps. The best comes first. */
export function playTournament(
  settings: DuelSettings,
  maps: readonly DuelMap[],
  contenders: readonly NamedBot[],
): Standing[] {
  const winShares = new Map<string, Record<string, number>>();
  for (const { name } of contenders) {
    if (winShares.has(name)) throw new Error(`Two contenders are called "${name}".`);
    winShares.set(name, {});
  }
  for (const [index, first] of contenders.entries()) {
    for (const second of contenders.slice(index + 1)) {
      const bots = { bot: first.bot, rival: second.bot };
      const winShare = winShareOf(playSeriesOn(maps, settings, bots));
      Object.assign(winShares.get(first.name) ?? {}, { [second.name]: winShare });
      Object.assign(winShares.get(second.name) ?? {}, { [first.name]: 1 - winShare });
    }
  }
  return contenders
    .map(({ name, bot }) => {
      const shares = winShares.get(name) ?? {};
      return { name, bot, winShare: averageOf(Object.values(shares)), winShares: shares };
    })
    .sort((a, b) => b.winShare - a.winShare);
}

/** Drops the rules that never fire against these rivals, which only make a bot harder to read. */
export function withoutIdleRules(
  settings: DuelSettings,
  maps: readonly DuelMap[],
  bot: Bot,
  rivals: readonly Bot[],
): Bot {
  const fireCounts = bot.map(() => 0);
  for (const rival of rivals) {
    const { ruleFireCounts } = playSeriesOn(maps, settings, { bot, rival }).bot;
    for (const [index, count] of ruleFireCounts.entries()) {
      fireCounts[index] = (fireCounts[index] ?? 0) + count;
    }
  }
  const kept = bot.filter((_, index) => (fireCounts[index] ?? 0) > 0);
  return kept.length > 0 ? kept : bot.slice(0, 1);
}
