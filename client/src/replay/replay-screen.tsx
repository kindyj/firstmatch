import { describeRule, replayMatch, SITE } from '@firstmatch/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Piece, PieceTile } from '@/art';
import { useLastSeries, type PlayedSeries } from '@/play';
import { RuleLine } from '@/rules';
import { practiceSettings, wholeLimits } from '@/saved';
import { useLook } from '@/theme';
import { Button, IconButton, Screen, Words } from '@/ui';

import { describeEvent, describeTurn } from './describe-turn';
import { Field } from './field';
import { ScrubBar } from './scrub-bar';
import { usePlayback } from './use-playback';

export const replayMetadata = () => ({ title: `Replay | ${SITE.name}` });

const SIDE_MARGIN = 16;
const LARGEST_FIELD = 480;

/** One match of the last series, to watch. */
export function ReplayScreen() {
  const router = useRouter();
  const { match = '1' } = useLocalSearchParams<{ match?: string }>();
  const { series } = useLastSeries();
  const played = series?.outcome.matches[Number(match) - 1];
  if (series === null || played === undefined) {
    return (
      <Screen title="Replay">
        <Words>There is no match to watch. Replays last until the app is closed.</Words>
        <Button label="Your rivals" onPress={() => router.replace('/home')} />
      </Screen>
    );
  }
  return (
    <Screen title={`Match ${match}`}>
      <Match key={played.seed} series={series} seed={played.seed} />
    </Screen>
  );
}

function Match({ series, seed }: { series: PlayedSeries; seed: number }) {
  const router = useRouter();
  const window = useWindowDimensions();
  const { bot, opponent } = series;
  const replay = replayMatch(practiceSettings, seed, { bot, rival: opponent.bot });
  const playback = usePlayback(replay.frames.length);
  const { frameIndex, lastFrameIndex, isPlaying, speed, stepDurationMs } = playback;
  const frame = replay.frames[frameIndex];
  if (frame === undefined) return null;

  const { left, right } = frame.bots;
  const { vocabulary } = wholeLimits;
  const turn = describeTurn(left, frameIndex, bot, vocabulary);
  const fired = turn.ruleNumber;
  const happened = frame.events.map((event) => describeEvent(event, opponent.name)).join('. ');
  return (
    <>
      <View style={styles.scores}>
        <Score name="You" score={left.score} side="mine" />
        <View style={styles.turn}>
          <Words isCentered size="heading">
            {frameIndex}
          </Words>
          <Words isCentered size="small" tone="quiet">
            {`of ${lastFrameIndex} turns`}
          </Words>
        </View>
        <Score name={opponent.name} score={right.score} side="rival" />
      </View>
      <Field
        replay={replay}
        frameIndex={frameIndex}
        size={Math.min(window.width - SIDE_MARGIN * 2, LARGEST_FIELD)}
        stepDurationMs={stepDurationMs}
      />
      <TurnBanner ruleNumber={fired} words={turn.words} happened={happened} />
      <ScrubBar replay={replay} frameIndex={frameIndex} onSeek={playback.goTo} />
      <View style={styles.controls}>
        <IconButton icon="start" label="To the start" onPress={() => playback.goTo(0)} />
        <IconButton
          icon="back"
          label="One turn back"
          onPress={() => playback.goTo(frameIndex - 1)}
        />
        <IconButton
          isMain
          icon={isPlaying ? 'pause' : 'play'}
          label={isPlaying ? 'Pause' : 'Play'}
          onPress={playback.toggle}
        />
        <IconButton
          icon="forward"
          label="One turn on"
          onPress={() => playback.goTo(frameIndex + 1)}
        />
        <Button label={`${speed}x`} onPress={playback.changeSpeed} />
      </View>
      <Legend />
      <Words role="heading" size="heading">
        Your rules
      </Words>
      {bot.map((rule, index) => (
        <RuleLine
          key={index}
          ruleNumber={index + 1}
          sentence={describeRule(vocabulary, rule)}
          isFired={fired === index + 1}
        />
      ))}
      <Button
        label="Change your rules"
        onPress={() =>
          router.push({ pathname: '/rules', params: fired === null ? {} : { rule: String(fired) } })
        }
      />
    </>
  );
}

function Score({ name, score, side }: { name: string; score: number; side: 'mine' | 'rival' }) {
  const isMine = side === 'mine';
  return (
    <View style={[styles.score, !isMine && styles.mirrored]}>
      <Piece name={side} size={40} />
      <View style={styles.name}>
        <Words size="title" tone={side} style={isMine ? styles.start : styles.end}>
          {score}
        </Words>
        <Words numberOfLines={1} size="small" style={isMine ? styles.start : styles.end}>
          {name}
        </Words>
      </View>
    </View>
  );
}

type BannerProps = { ruleNumber: number | null; words: string; happened: string };

/** Why the player's bot did what it did this turn, and what came of it. */
function TurnBanner({ ruleNumber, words, happened }: BannerProps) {
  const { colors, shape } = useLook();
  const hasFired = ruleNumber !== null;
  const tone = hasFired ? 'on_highlight' : 'text';
  return (
    <View
      style={[
        styles.banner,
        {
          borderRadius: Math.min(shape.cornerRadius, 14),
          backgroundColor: hasFired ? colors.highlight : colors.raised,
        },
      ]}
    >
      <Words isBold numberOfLines={3} size="small" tone={tone}>
        {hasFired ? `Rule ${ruleNumber}: ${words}` : words}
      </Words>
      <Words numberOfLines={1} size="small" tone={tone}>
        {happened}
      </Words>
    </View>
  );
}

function Legend() {
  const { turnipPoints, goldPoints } = practiceSettings;
  const wordsOf = (points: number) => (points === 1 ? '1 point' : `${points} points`);
  return (
    <View style={styles.legend}>
      {(
        [
          ['turnip', `turnip, ${wordsOf(turnipPoints)}`],
          ['gold', `gold, ${wordsOf(goldPoints)}`],
          ['myHome', 'your home'],
          ['rivalHome', "rival's home"],
        ] as const
      ).map(([name, words]) => (
        <View key={name} style={styles.entry}>
          <PieceTile name={name} size={18} />
          <Words size="small" tone="quiet">
            {words}
          </Words>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scores: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  score: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  mirrored: { flexDirection: 'row-reverse' },
  name: { flexShrink: 1 },
  start: { textAlign: 'left' },
  end: { textAlign: 'right' },
  turn: { alignItems: 'center' },
  banner: { height: 94, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 6 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
