import type { SeriesMatch } from '@firstmatch/shared';

/** The match whose bar is at a place along the bars. */
export function barAt(offset: number, width: number, matchCount: number): number {
  if (width <= 0) return 0;
  return Math.max(0, Math.min(Math.floor((offset / width) * matchCount), matchCount - 1));
}

/** How long a match's bar is, as a share of the longest: the one won or lost by the most. */
export function barShare(matches: readonly SeriesMatch[], matchIndex: number): number {
  const gaps = matches.map(({ score, rivalScore }) => Math.abs(score - rivalScore));
  const largest = Math.max(0, ...gaps);
  return largest === 0 ? 0 : (gaps[matchIndex] ?? 0) / largest;
}
