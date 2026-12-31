import { checkBot, describeCheck, describeRule, SITE, type DuelCheck } from '@firstmatch/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Piece } from '@/art';
import { recordSeries } from '@/progress';
import { RuleLine } from '@/rules';
import { limitsOf, practiceSettings, useGame } from '@/saved';
import { Button, Card, Screen, Words } from '@/ui';

import { meetOpponent, type Opponent } from './opponent';
import { playPracticeSeries, type PlayedSeries } from './play-series';
import { SeriesReport } from './series-report';

export const playMetadata = () => ({ title: `Play | ${SITE.name}` });

/** Runs a series against one opponent and shows how it went. */
export function PlayScreen() {
  const { rivalId } = useLocalSearchParams<{ rivalId: string }>();
  return (
    <Screen title="Play">
      <Opening rivalId={rivalId} />
    </Screen>
  );
}

function Opening({ rivalId }: { rivalId: string }) {
  const { game } = useGame();
  const meeting = meetOpponent(rivalId, game);
  switch (meeting.kind) {
    case 'ready':
      // A key of its own, so nothing of one opponent's series is left when another is opened.
      return <Duel key={rivalId} opponent={meeting.opponent} />;
    case 'locked':
      return (
        <NoDuel
          words={`${meeting.name} is not open yet. Beat ${meeting.nameBefore} first.`}
          address="/home"
          label="Your rivals"
        />
      );
    case 'noFriendBot':
      return (
        <NoDuel
          words="You have not loaded a friend's bot. Paste its code to play against it."
          address="/code"
          label="Load a friend's bot code"
        />
      );
    case 'unknown':
      return <NoDuel words="There is no such rival." address="/home" label="Your rivals" />;
  }
}

type NoDuelProps = { words: string; address: '/home' | '/code'; label: string };

/** Says why there is nobody to play here, and where to go instead. */
function NoDuel({ words, address, label }: NoDuelProps) {
  const router = useRouter();
  return (
    <>
      <Words>{words}</Words>
      <Button label={label} onPress={() => router.replace(address)} />
    </>
  );
}

type Finished = {
  readonly series: PlayedSeries;
  readonly isNewlyBeaten: boolean;
  readonly unlockedChecks: readonly DuelCheck[];
};

function Duel({ opponent }: { opponent: Opponent }) {
  const router = useRouter();
  const { game, update } = useGame();
  const [isRunning, setIsRunning] = useState(false);
  const [finished, setFinished] = useState<Finished | null>(null);
  const verdict = checkBot(game.bot, limitsOf(game));

  useEffect(() => {
    if (!isRunning || !verdict.isAccepted) return;
    // A series holds the screen until it is over, so the words "Playing" are drawn first: the
    // frame asked for here comes before that drawing, and the timer after it.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        const series = playPracticeSeries(
          practiceSettings,
          game.seriesCount,
          verdict.bot,
          opponent,
        );
        const { progress, ...news } = recordSeries(game, opponent.id, series.outcome);
        update((current) => ({ ...current, ...progress }));
        setFinished({ series, ...news });
        setIsRunning(false);
      }, 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [isRunning, verdict, game, opponent, update]);

  const run = () => setIsRunning(true);
  if (isRunning) {
    return (
      <Card>
        <Words role="status" isCentered size="heading">
          {`Playing ${practiceSettings.mapCount} matches`}
        </Words>
      </Card>
    );
  }
  if (finished !== null) {
    return (
      <>
        {finished.isNewlyBeaten && (
          <News name={opponent.name} unlockedChecks={finished.unlockedChecks} />
        )}
        <SeriesReport series={finished.series} />
        <Button label="Play again on new maps" isDisabled={!verdict.isAccepted} onPress={run} />
        <Button label="Change your rules" onPress={() => router.push('/rules')} />
        <Button label="Your rivals" onPress={() => router.dismissTo('/home')} />
      </>
    );
  }
  const { vocabulary } = limitsOf(game);
  return (
    <>
      <Card>
        <View style={styles.sides}>
          <Side name="You" piece="mine" />
          <Words tone="quiet">against</Words>
          <Side name={opponent.name} piece="rival" />
        </View>
      </Card>
      <Words isCentered>
        {`${practiceSettings.mapCount} matches, each on its own map. Win more than you lose.`}
      </Words>
      <Button kind="main" icon="play" label="Play" isDisabled={!verdict.isAccepted} onPress={run} />
      {!verdict.isAccepted && (
        <Words tone="danger">Your bot needs at least one rule to play.</Words>
      )}
      <Words role="heading" size="heading">
        Your rules
      </Words>
      {game.bot.map((rule, index) => (
        <RuleLine key={index} ruleNumber={index + 1} sentence={describeRule(vocabulary, rule)} />
      ))}
      <Button label="Change your rules" onPress={() => router.push('/rules')} />
    </>
  );
}

function Side({ name, piece }: { name: string; piece: 'mine' | 'rival' }) {
  return (
    <View style={styles.side}>
      <Piece name={piece} size={72} />
      <Words isBold isCentered tone={piece}>
        {name}
      </Words>
    </View>
  );
}

/** What beating a rival for the first time opened. */
function News({ name, unlockedChecks }: { name: string; unlockedChecks: readonly DuelCheck[] }) {
  const { game } = useGame();
  const { vocabulary } = limitsOf(game);
  return (
    <Card>
      <Words role="status" size="heading">
        {`${name} is beaten`}
      </Words>
      {unlockedChecks.length > 0 && <Words>Your rules can now check:</Words>}
      {unlockedChecks.map((check) => (
        <Words key={check} isBold tone="mine">
          {describeCheck(vocabulary, check)}
        </Words>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  sides: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', gap: 8 },
  side: { alignItems: 'center', gap: 6, flex: 1 },
});
