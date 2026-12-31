import { rivals, type DuelCheck, type Rival, type SeriesOutcome } from '@firstmatch/shared';

type Counts = Pick<SeriesOutcome, 'winCount' | 'lossCount'>;

export type Progress = {
  readonly defeatedRivalIds: readonly string[];
  readonly seriesCount: number;
};

export type RecordedSeries = {
  readonly progress: Progress;
  readonly isNewlyBeaten: boolean;
  readonly unlockedChecks: readonly DuelCheck[];
};

export function isBeaten({ winCount, lossCount }: Counts): boolean {
  return winCount > lossCount;
}

/** Rivals are met in order: one opens when the one before it is beaten. */
export function isRivalOpen(defeatedRivalIds: readonly string[], rivalId: string): boolean {
  const index = rivals.findIndex(({ id }) => id === rivalId);
  if (index === -1) return false;
  const before = rivals[index - 1];
  return (
    before === undefined ||
    defeatedRivalIds.includes(before.id) ||
    defeatedRivalIds.includes(rivalId)
  );
}

export function nextRival(defeatedRivalIds: readonly string[]): Rival | null {
  return rivals.find(({ id }) => !defeatedRivalIds.includes(id)) ?? null;
}

/** What a finished series changes. Only the first win against a built-in rival unlocks anything. */
export function recordSeries(
  { defeatedRivalIds, seriesCount }: Progress,
  rivalId: string,
  counts: Counts,
): RecordedSeries {
  const rival = rivals.find(({ id }) => id === rivalId);
  const isNewlyBeaten =
    rival !== undefined && isBeaten(counts) && !defeatedRivalIds.includes(rivalId);
  return {
    progress: {
      defeatedRivalIds: isNewlyBeaten ? [...defeatedRivalIds, rivalId] : defeatedRivalIds,
      seriesCount: seriesCount + 1,
    },
    isNewlyBeaten,
    unlockedChecks: isNewlyBeaten ? rival.unlocks : [],
  };
}
