import type { SeriesMatch } from '@firstmatch/shared';

export type WatchOffer = {
  readonly matchIndex: number;
  readonly kind: 'worstLoss' | 'closest';
};

/** The match a player learns the most from: the worst loss, or the closest match if none was lost. */
export function matchToWatch(matches: readonly SeriesMatch[]): WatchOffer | null {
  const byLead = matches
    .map(({ score, rivalScore }, matchIndex) => ({ matchIndex, lead: score - rivalScore }))
    .sort((one, other) => one.lead - other.lead);
  const [worst] = byLead;
  if (worst === undefined) return null;
  // With no loss, the smallest lead is the closest match.
  return { matchIndex: worst.matchIndex, kind: worst.lead < 0 ? 'worstLoss' : 'closest' };
}
