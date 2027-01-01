import { useEffect, useState } from 'react';

import { practiceSettings } from '@/saved';

import type { Opponent } from './opponent';
import { isWanted, runSeries, showMatch, type SeriesRun, type Wanted } from './series-run';

type Options = Wanted & {
  opponent: Opponent;
  onPlayed: (run: SeriesRun) => void;
};

/** Keeps a series of the bot in front, and plays another as soon as one is wanted. */
export function useSeries({ opponent, bot, openRuleId, mapsNumber, onPlayed }: Options) {
  const [run, setRun] = useState<SeriesRun | null>(null);
  const isRunning = isWanted(run, { bot, openRuleId, mapsNumber });

  useEffect(() => {
    if (!isRunning) return;
    // A series holds the screen until it is over, so the words "Playing" are drawn first: the
    // frame asked for here comes before that drawing, and the timer after it.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        const next = runSeries(practiceSettings, run, bot, opponent, mapsNumber);
        setRun(next);
        onPlayed(next);
      }, 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [isRunning, bot, run, opponent, mapsNumber, onPlayed]);

  return {
    run,
    isRunning,
    show: (matchIndex: number) => setRun((current) => current && showMatch(current, matchIndex)),
  };
}
