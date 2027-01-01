import type { SeriesOutcome } from '@firstmatch/shared';

import { isBeaten } from '../progress/index.ts';

type Told = {
  readonly outcome: Pick<SeriesOutcome, 'winCount' | 'lossCount' | 'matches'>;
  readonly previousWinCount: number | null;
  readonly rivalName: string;
};

/** The series in one line, and under it the comparison or the verdict. */
export function describeSeries({ outcome, previousWinCount, rivalName }: Told) {
  const isWon = isBeaten(outcome);
  const verdict =
    previousWinCount === null
      ? `${rivalName} ${isWon ? 'is' : 'not'} beaten`
      : `Was ${previousWinCount}.${isWon ? ' Beaten!' : ''}`;
  return { count: `${outcome.winCount} of ${outcome.matches.length} won`, verdict };
}
