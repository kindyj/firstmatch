import { createContext, use, useState, type PropsWithChildren } from 'react';

import type { PlayedSeries } from './play-series';

type LastSeries = {
  /** Null until a series was played since the app opened. */
  readonly series: PlayedSeries | null;
  readonly setSeries: (series: PlayedSeries) => void;
};

const SeriesContext = createContext<LastSeries | null>(null);

/** Keeps the last series while the app is open, so that a replay can be drawn from it. */
export function SeriesProvider({ children }: PropsWithChildren) {
  const [series, setSeries] = useState<PlayedSeries | null>(null);
  return <SeriesContext value={{ series, setSeries }}>{children}</SeriesContext>;
}

export function useLastSeries(): LastSeries {
  const last = use(SeriesContext);
  if (last === null) throw new Error('There is no SeriesProvider around this.');
  return last;
}
