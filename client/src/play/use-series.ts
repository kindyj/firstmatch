import type { Bot } from '@firstmatch/shared';
import { useEffect, useState } from 'react';

import { practiceSettings } from '@/saved';

import type { Opponent } from './opponent';
import { runSeries, showMatch, type SeriesRun } from './series-run';

type Options = {
  opponent: Opponent;
  /** The bot to play, or null while a rule is open: no series runs in the middle of a change. */
  bot: Bot | null;
  mapsNumber: number;
  onPlayed: (run: SeriesRun) => void;
};

/** Keeps a series of the bot in front. One runs when the bot or the maps are others than before. */
export function useSeries({ opponent, bot, mapsNumber, onPlayed }: Options) {
  const [run, setRun] = useState<SeriesRun | null>(null);
  const wanted = JSON.stringify([mapsNumber, bot]);
  const played = run === null ? null : JSON.stringify([run.mapsNumber, run.bot]);
  const isRunning = bot !== null && wanted !== played;

  useEffect(() => {
    if (!isRunning || bot === null) return;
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
