import { createRuleReader, replayMatch, type BotLimits } from '@firstmatch/shared';
import { useEffect, useMemo, type ReactNode } from 'react';

import { markedTurnOf, momentsOf, usePlayback, verdictOf, type Told } from '@/replay';
import { PartSheet, ruleNumbersOf, type RuleEditing } from '@/rules';
import { practiceSettings, wholeLimits } from '@/saved';
import { useReducedMotion } from '@/ui';

import { guideStep } from './first-run';
import { MatchLayout } from './match-layout';
import type { Opponent } from './opponent';
import { RulesPanel } from './rules-panel';
import type { News, SeriesRun } from './series-run';
import { useListScroll } from './use-list-scroll';

type Props = {
  header: ReactNode;
  run: SeriesRun;
  opponent: Opponent;
  limits: BotLimits;
  editing: RuleEditing;
  isHeld: boolean;
  /** Whether the rules are others than those that played, until the next series is over. */
  isStale: boolean;
  news: News | null;
  isGuided: boolean;
  onSkipGuide: () => void;
  onShow: (matchIndex: number) => void;
};

/** The match in front and the rules under it, both at the same turn. */
export function MatchView({ header, run, opponent, limits, editing, onShow, ...props }: Props) {
  const { isHeld, isStale, news, isGuided, onSkipGuide } = props;
  const { bot, outcome, matchIndex, showingNumber } = run;
  const seed = outcome.matches[matchIndex]?.seed ?? 0;
  const { replay, marked, moments, readRules } = useMemo(() => {
    const played = replayMatch(practiceSettings, seed, { bot, rival: opponent.bot });
    const markedTurn = markedTurnOf(played, practiceSettings);
    return {
      replay: played,
      marked: markedTurn,
      moments: momentsOf(played, practiceSettings, markedTurn.frameIndex),
      readRules: createRuleReader(practiceSettings, played, bot),
    };
  }, [seed, bot, opponent]);
  const playback = usePlayback({
    matchKey: String(showingNumber),
    course: { lastFrameIndex: replay.frames.length - 1, markedFrameIndex: marked.frameIndex },
    isMotionReduced: useReducedMotion(),
    isHeld,
  });
  const { frameIndex } = playback;
  const scroll = useListScroll();

  const isEditing = editing.openId !== null;
  const isInStep = !isEditing && !isStale;
  const verdicts = bot.flatMap((rule, index) => {
    const reading = readRules(frameIndex)[index];
    return reading ? [verdictOf(reading, rule, replay, frameIndex, practiceSettings)] : [];
  });
  const notes = isInStep && frameIndex > 0 ? verdicts : [];
  const ruleNumbers = isInStep ? ruleNumbersOf(editing.drafts) : bot.map((_, index) => index + 1);
  const firedNumber = ruleNumbers[notes.findIndex(({ kind }) => kind === 'fired')];
  const firedId = firedNumber === undefined ? undefined : editing.drafts[firedNumber - 1]?.id;
  const step = isGuided ? guideStep(editing.drafts, editing.openId, 1) : 'over';

  // The news stands above the rules, so the list stays there for the match that brought it.
  const canFollow = step === 'over' && news?.showingNumber !== showingNumber;
  const { follow, toTop } = scroll;
  useEffect(() => {
    if (firedId !== undefined && canFollow) follow(firedId);
  });
  useEffect(toTop, [showingNumber]);

  const told: Told = {
    replay,
    bot,
    rivalName: opponent.name,
    vocabulary: wholeLimits.vocabulary,
    settings: practiceSettings,
    marked,
    ruleNumbers,
  };
  return (
    <MatchLayout
      header={header}
      isEditing={isEditing}
      scroll={scroll}
      stage={{
        told,
        playback,
        moments: moments.map((moment) => moment.frameIndex),
        run,
        onShow,
      }}
      sheet={(maxHeight) => <PartSheet editing={editing} limits={limits} maxHeight={maxHeight} />}
    >
      <RulesPanel
        run={run}
        opponent={opponent}
        limits={limits}
        editing={editing}
        notes={notes}
        ruleNumbers={ruleNumbers}
        news={news}
        guide={{ step, onSkip: onSkipGuide }}
        scroll={scroll}
        onShow={onShow}
      />
    </MatchLayout>
  );
}
