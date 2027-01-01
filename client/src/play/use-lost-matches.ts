import { replayMatch } from '@firstmatch/shared';
import { useEffect, useState } from 'react';

import { markedTurnOf } from '@/replay';
import { practiceSettings } from '@/saved';

import type { LostMatch } from './lost-matches';
import type { Opponent } from './opponent';
import type { SeriesRun } from './series-run';

/**
 * The lost matches of a series with the turn that decided each. Each is played again to find it, one
 * between two drawings, so that the match in front goes on moving. Null until all are known.
 */
export function useLostMatches(run: SeriesRun, opponent: Opponent): readonly LostMatch[] | null {
  const { bot, outcome } = run;
  const [found, setFound] = useState<{ of: typeof outcome; lost: LostMatch[] } | null>(null);

  useEffect(() => {
    const toPlay = outcome.matches.flatMap(({ seed, score, rivalScore }, matchIndex) =>
      score < rivalScore ? [{ seed, matchIndex, gap: rivalScore - score }] : [],
    );
    const lost: LostMatch[] = [];
    let frame = 0;
    const playNext = () => {
      const match = toPlay[lost.length];
      if (match === undefined) {
        setFound({ of: outcome, lost });
        return;
      }
      const { seed, ...known } = match;
      const replay = replayMatch(practiceSettings, seed, { bot, rival: opponent.bot });
      const { frameIndex } = markedTurnOf(replay, practiceSettings);
      const deciding = replay.frames[frameIndex]?.bots.left;
      lost.push({ ...known, deciding: deciding ?? { firedRuleIndex: null, wasStunned: false } });
      frame = requestAnimationFrame(playNext);
    };
    frame = requestAnimationFrame(playNext);
    return () => cancelAnimationFrame(frame);
  }, [bot, outcome, opponent]);

  return found?.of === outcome ? found.lost : null;
}
