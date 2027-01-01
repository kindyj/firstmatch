import { describeRule } from '@firstmatch/shared';
import { Pressable, StyleSheet, View } from 'react-native';

import { wholeLimits } from '@/saved';
import { useLook } from '@/theme';
import { THUMB, Words } from '@/ui';

import { groupLost, type LostGroup } from './lost-matches';
import type { Opponent } from './opponent';
import type { SeriesRun } from './series-run';
import { useLostMatches } from './use-lost-matches';

type Props = {
  run: SeriesRun;
  opponent: Opponent;
  /** Where each rule of the bot stands on the screen, counted from 1. */
  ruleNumbers: readonly number[];
  onShow: (matchIndex: number) => void;
};

/** More on the series under the rules: where it was lost, every match, and what each rule did. */
export function SeriesReport(props: Props) {
  return (
    <>
      <LostReport {...props} />
      <EveryMatch {...props} />
      <RuleReport {...props} />
    </>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <Words role="heading" size="heading" style={styles.heading}>
      {children}
    </Words>
  );
}

function LostReport({ run, opponent, ruleNumbers, onShow }: Props) {
  const { colors, shape } = useLook();
  const lost = useLostMatches(run, opponent);
  const { lossCount } = run.outcome;
  if (lossCount === 0) return null;
  const nameOf = (by: LostGroup['by']) =>
    by === 'noRule'
      ? 'No rule could be followed'
      : by === 'stunned'
        ? 'Sitting out, knocked over'
        : `Rule ${ruleNumbers[by] ?? by + 1}`;
  return (
    <>
      <Heading>
        {lossCount === 1 ? 'Where the 1 was lost' : `Where the ${lossCount} were lost`}
      </Heading>
      <Words size="small" tone="quiet">
        The rule that fired on the turn that lost each match. Press one to watch its worst.
      </Words>
      {lost === null && <Words size="small">Looking through them…</Words>}
      {groupLost(lost ?? []).map(({ by, matchCount, worstMatchIndex }) => (
        <Pressable
          key={by}
          role="button"
          onPress={() => onShow(worstMatchIndex)}
          style={[
            styles.lost,
            {
              borderColor: colors.rival,
              borderRadius: Math.min(shape.cornerRadius, 10),
              backgroundColor: colors.raised,
            },
          ]}
        >
          <Words isBold size="small" style={styles.sentence}>
            {nameOf(by)}
          </Words>
          <Words isBold size="small" tone="rival">
            {matchCount === 1 ? '1 match' : `${matchCount} matches`}
          </Words>
        </Pressable>
      ))}
    </>
  );
}

function EveryMatch({ run, onShow }: Props) {
  return (
    <>
      <Heading>Every match</Heading>
      <View style={styles.matches}>
        {run.outcome.matches.map(({ seed, score, rivalScore }, index) => (
          <MatchCell
            key={seed}
            matchNumber={index + 1}
            score={score}
            rivalScore={rivalScore}
            isInFront={index === run.matchIndex}
            onPress={() => onShow(index)}
          />
        ))}
      </View>
    </>
  );
}

type MatchCellProps = {
  matchNumber: number;
  score: number;
  rivalScore: number;
  isInFront: boolean;
  onPress: () => void;
};

function MatchCell({ matchNumber, score, rivalScore, isInFront, onPress }: MatchCellProps) {
  const { colors, shape } = useLook();
  const tone = score > rivalScore ? 'mine' : score < rivalScore ? 'rival' : 'text';
  const ending = score > rivalScore ? 'won' : score < rivalScore ? 'lost' : 'tied';
  return (
    <Pressable
      role="button"
      aria-label={`Watch match ${matchNumber}, ${ending} ${score} to ${rivalScore}`}
      aria-pressed={isInFront}
      onPress={onPress}
      style={[
        styles.match,
        {
          borderWidth: isInFront ? 3 : 1,
          borderColor: isInFront ? colors.accent : colors.line,
          borderRadius: Math.min(shape.cornerRadius, 10),
          backgroundColor: colors.raised,
        },
      ]}
    >
      <Words isBold isCentered tone={tone}>
        {`${score}:${rivalScore}`}
      </Words>
      <Words isCentered size="small" tone="quiet">
        {ending}
      </Words>
    </Pressable>
  );
}

/** How often each rule fired, over all turns of all matches. */
function RuleReport({ run: { bot, outcome }, ruleNumbers }: Props) {
  const { ruleFireCounts, noRuleTurnCount, stunnedTurnCount } = outcome.bot;
  const share = (turnCount: number) => turnCount / outcome.turnCount;
  return (
    <>
      <Heading>What your rules did</Heading>
      <Words size="small" tone="quiet">
        {`Turns on which each rule fired, of ${outcome.turnCount}.`}
      </Words>
      {bot.map((rule, index) => {
        const count = ruleFireCounts[index] ?? 0;
        return (
          <Tally
            key={index}
            words={`${ruleNumbers[index] ?? index + 1}. ${describeRule(wholeLimits.vocabulary, rule)}`}
            count={count}
            share={share(count)}
          />
        );
      })}
      <Tally
        words="No rule could be followed, so it stood still"
        count={noRuleTurnCount}
        share={share(noRuleTurnCount)}
      />
      <Tally
        words="Knocked over, so it sat out"
        count={stunnedTurnCount}
        share={share(stunnedTurnCount)}
      />
    </>
  );
}

function Tally({ words, count, share }: { words: string; count: number; share: number }) {
  const { colors } = useLook();
  return (
    <View style={styles.tally}>
      <View style={styles.tallyWords}>
        <Words style={styles.sentence}>{words}</Words>
        <Words isBold>{count}</Words>
      </View>
      <View style={[styles.bar, { backgroundColor: colors.raised }]}>
        <View
          style={[styles.bar, { width: `${share * 100}%`, backgroundColor: colors.highlight }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { marginTop: 14 },
  lost: {
    minHeight: THUMB,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderWidth: 2,
  },
  tally: { gap: 5 },
  tallyWords: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  sentence: { flex: 1 },
  bar: { height: 8 },
  matches: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  match: { width: 64, minHeight: 50, justifyContent: 'center' },
});
