import type { SeriesOutcome } from '@firstmatch/shared';

import { isBeaten } from '../progress/index.ts';

type Told = {
  readonly outcome: Pick<SeriesOutcome, 'winCount' | 'lossCount' | 'matches'>;
  readonly previousWinCount: number | null;
  /** Whether this rival was beaten in any series, this one or an earlier one. */
  readonly wasBeaten: boolean;
  readonly rivalName: string;
};

/** The series in one line, and under it the comparison or the verdict. */
export function describeSeries({ outcome, previousWinCount, wasBeaten, rivalName }: Told) {
  const isWon = isBeaten(outcome);
  const count = `${outcome.winCount} of ${outcome.matches.length} won`;
  if (previousWinCount !== null) {
    return { count, verdict: `Was ${previousWinCount}.${isWon ? ' Beaten!' : ''}` };
  }
  if (isWon) return { count, verdict: `${rivalName} is beaten` };
  return { count, verdict: wasBeaten ? `Beat ${rivalName} before` : `${rivalName} not beaten` };
}
