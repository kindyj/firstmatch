import { useState } from 'react';

import { isBeaten, recordSeries } from '@/progress';
import { useEditing } from '@/rules';
import { freshGame, limitsOf, practiceSettings, useGame } from '@/saved';
import { Words } from '@/ui';

import { guideStep, isNewPlayer } from './first-run';
import { MatchView } from './match-view';
import { FRIEND_ID, type Opponent } from './opponent';
import { SeriesHeader } from './series-header';
import { describeSeries } from './series-words';
import { nextMapsNumber, type News, type SeriesRun } from './series-run';
import { useSeries } from './use-series';

type Props = { opponent: Opponent; isInFront: boolean };

/** One rival: a match that plays by itself over the rules, and plays again once they have changed. */
export function Duel({ opponent, isInFront }: Props) {
  const { game, update } = useGame();
  const limits = limitsOf(game);
  const [isGuided, setIsGuided] = useState(
    () => opponent.id !== FRIEND_ID && isNewPlayer(game, freshGame.bot),
  );
  const [news, setNews] = useState<News | null>(null);
  const editing = useEditing({
    bot: game.bot,
    vocabulary: limits.vocabulary,
    hasBlank: isGuided,
    onSave: (bot) => update((current) => ({ ...current, bot })),
  });
  const isNew = isNewPlayer(game, freshGame.bot);
  const step = isGuided ? guideStep(editing.drafts, editing.openId, isNew) : 'over';
  // For good: undoing the first rule, or adding another, does not bring it back.
  if (isGuided && step === 'over') setIsGuided(false);
  const { run, isRunning, show } = useSeries({
    opponent,
    bot: game.bot,
    openRuleId: editing.openId,
    mapsNumber: game.seriesCount,
    onPlayed: ({ outcome, showingNumber }: SeriesRun) => {
      const recorded = recordSeries(game.defeatedRivalIds, opponent.id, outcome);
      if (!recorded.isNewlyBeaten) return;
      const { defeatedRivalIds } = recorded;
      update((current) => ({ ...current, defeatedRivalIds }));
      setNews({ unlockedChecks: recorded.unlockedChecks, showingNumber });
    },
  });

  const told =
    run === null || isRunning
      ? { count: `Playing ${practiceSettings.mapCount} matches`, verdict: opponent.name }
      : describeSeries({
          ...run,
          wasBeaten: game.defeatedRivalIds.includes(opponent.id),
          rivalName: opponent.name,
        });
  const headerOver = (isUnseen: boolean) => (
    <SeriesHeader
      {...told}
      isWon={run !== null && !isRunning && isBeaten(run.outcome)}
      isEditing={editing.openId !== null}
      onUndo={editing.canUndo ? editing.undo : null}
      onNewMaps={() => {
        if (run === null) return;
        update((current) => ({ ...current, seriesCount: nextMapsNumber(run, isUnseen) }));
      }}
    />
  );
  if (run === null) {
    return (
      <>
        {headerOver(true)}
        <Words role="status" isCentered>
          {`Your bot plays ${opponent.name}`}
        </Words>
      </>
    );
  }
  return (
    <MatchView
      header={headerOver}
      run={run}
      opponent={opponent}
      limits={limits}
      editing={editing}
      isHeld={editing.openId !== null || isRunning || !isInFront}
      isStale={isRunning}
      news={news}
      guide={{
        step,
        onSkip: () => {
          const blank = editing.drafts.find(({ action }) => action === null);
          if (blank !== undefined) editing.forget(blank.id);
          setIsGuided(false);
        },
      }}
      onShow={show}
    />
  );
}
