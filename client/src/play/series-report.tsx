import { describeRule } from '@firstmatch/shared';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { isBeaten } from '@/progress';
import { wholeLimits } from '@/saved';
import { useLook } from '@/theme';
import { Button, Card, Words } from '@/ui';

import { replayAddress } from './match-address';
import { matchToWatch } from './match-to-watch';
import type { PlayedSeries } from './play-series';

/** How a series went: the count, what to watch, and what each rule did. */
export function SeriesReport({ series }: { series: PlayedSeries }) {
  const router = useRouter();
  const { opponent, outcome } = series;
  const offer = matchToWatch(outcome.matches);
  const offered = offer === null ? undefined : outcome.matches[offer.matchIndex];
  const watch = (matchIndex: number) => router.push(replayAddress(series, matchIndex));

  return (
    <>
      <Card>
        <Words role="status" isCentered size="heading">
          {isBeaten(outcome) ? `You beat ${opponent.name}` : `${opponent.name} was not beaten`}
        </Words>
        <View style={styles.counts}>
          <Count label="won" count={outcome.winCount} tone="mine" />
          <Count label="lost" count={outcome.lossCount} tone="rival" />
          <Count label="tied" count={outcome.tieCount} tone="text" />
        </View>
      </Card>
      {offer !== null && offered !== undefined && (
        <Button
          kind="main"
          icon="play"
          label={`${offer.kind === 'worstLoss' ? 'Watch your worst loss' : 'Watch the closest match'}, ${offered.score} to ${offered.rivalScore}`}
          onPress={() => watch(offer.matchIndex)}
        />
      )}
      <RuleReport series={series} />
      <Words role="heading" size="heading">
        Every match
      </Words>
      <View style={styles.matches}>
        {outcome.matches.map(({ seed, score, rivalScore }, index) => (
          <MatchCell
            key={seed}
            matchNumber={index + 1}
            score={score}
            rivalScore={rivalScore}
            onPress={() => watch(index)}
          />
        ))}
      </View>
    </>
  );
}

type CountProps = { label: string; count: number; tone: 'mine' | 'rival' | 'text' };

function Count({ label, count, tone }: CountProps) {
  return (
    <View style={styles.count}>
      <Words size="score" tone={tone}>
        {count}
      </Words>
      <Words tone="quiet">{label}</Words>
    </View>
  );
}

/** How often each rule fired, over all turns of all matches. */
function RuleReport({ series: { bot, outcome } }: { series: PlayedSeries }) {
  const { ruleFireCounts, noRuleTurnCount, stunnedTurnCount } = outcome.bot;
  const share = (turnCount: number) => turnCount / outcome.turnCount;
  return (
    <>
      <Words role="heading" size="heading">
        What your rules did
      </Words>
      <Words size="small" tone="quiet">
        {`Turns on which each rule fired, of ${outcome.turnCount}.`}
      </Words>
      {bot.map((rule, index) => {
        const count = ruleFireCounts[index] ?? 0;
        return (
          <Tally
            key={index}
            words={`${index + 1}. ${describeRule(wholeLimits.vocabulary, rule)}`}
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

type MatchCellProps = {
  matchNumber: number;
  score: number;
  rivalScore: number;
  onPress: () => void;
};

function MatchCell({ matchNumber, score, rivalScore, onPress }: MatchCellProps) {
  const { colors, shape } = useLook();
  const tone = score > rivalScore ? 'mine' : score < rivalScore ? 'rival' : 'text';
  const ending = score > rivalScore ? 'won' : score < rivalScore ? 'lost' : 'tied';
  return (
    <Pressable
      role="button"
      aria-label={`Watch match ${matchNumber}, ${ending} ${score} to ${rivalScore}`}
      onPress={onPress}
      style={[
        styles.match,
        {
          borderColor: colors.line,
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

const styles = StyleSheet.create({
  counts: { flexDirection: 'row', justifyContent: 'space-around' },
  count: { alignItems: 'center' },
  tally: { gap: 5 },
  tallyWords: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  sentence: { flex: 1 },
  bar: { height: 8 },
  matches: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  match: { width: 64, minHeight: 50, justifyContent: 'center', borderWidth: 1 },
});
