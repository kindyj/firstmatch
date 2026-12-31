import { describeRule, replayMatch, SITE, type Bot, type Vocabulary } from '@firstmatch/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { Piece } from '@/art';
import { matchToOpen, type OpenedMatch } from '@/play';
import { RuleLine } from '@/rules';
import { practiceSettings, useGame, wholeLimits } from '@/saved';
import { Button, IconButton, Screen, useVisibleHeight, Words } from '@/ui';

import { describeEvent, describeField, describeTurn, stillWords } from './describe-turn';
import { Field } from './field';
import { fieldSizeFor } from './field-size';
import { Legend } from './legend';
import { ruleToOpen } from './rule-to-open';
import { ScrubBar } from './scrub-bar';
import { TurnBanner } from './turn-banner';
import { usePlayback } from './use-playback';

export const replayMetadata = () => ({ title: `Replay | ${SITE.name}` });

const GAP = 8;
const { vocabulary } = wholeLimits;

/** The match its address names, to watch. */
export function ReplayScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const opened = matchToOpen(params);
  if (opened === null) {
    return (
      <Screen title="Replay">
        <Words>This address names no match. Play a series, and pick a match from its report.</Words>
        <Button label="Your rivals" onPress={() => router.replace('/home')} />
      </Screen>
    );
  }
  return (
    <Screen title={`Match ${opened.matchNumber}`}>
      <Match key={JSON.stringify(params)} opened={opened} />
    </Screen>
  );
}

function Match({ opened: { seed, bot, opponent } }: { opened: OpenedMatch }) {
  const router = useRouter();
  const { game } = useGame();
  const visibleHeight = useVisibleHeight();
  const [above, setAbove] = useState({ width: 0, height: 0 });
  const [below, setBelow] = useState({ width: 0, height: 0 });
  const replay = replayMatch(practiceSettings, seed, { bot, rival: opponent.bot });
  const playback = usePlayback(replay.frames.length);
  const { frameIndex, lastFrameIndex, isPlaying, speed, stepDurationMs } = playback;
  const frame = replay.frames[frameIndex];
  if (frame === undefined) return null;

  const turn = describeTurn(frame.bots.left, frameIndex, bot, vocabulary);
  const happened = frame.events.map((event) => describeEvent(event, opponent.name)).join('. ');
  // Until all around it was measured, there is no telling how much room the field has.
  const isMeasured = visibleHeight > 0 && above.height > 0 && below.height > 0;
  const size = fieldSizeFor({
    width: above.width,
    height: visibleHeight,
    otherHeight: above.height + below.height + GAP * 3,
  });
  const fired = ruleToOpen(bot, turn.ruleNumber, game.bot);
  return (
    <>
      <View style={styles.stage}>
        <View onLayout={(event) => setAbove(sizeOf(event))} style={styles.scores}>
          <Score name="You" score={frame.bots.left.score} side="mine" />
          <View style={styles.turn}>
            <Words isCentered size="heading">
              {frameIndex}
            </Words>
            <Words isCentered size="small" tone="quiet">
              {`of ${lastFrameIndex} turns`}
            </Words>
          </View>
          <Score name={opponent.name} score={frame.bots.right.score} side="rival" />
        </View>
        {isMeasured && (
          <Field
            replay={replay}
            frameIndex={frameIndex}
            size={size}
            stepDurationMs={stepDurationMs}
            words={describeField(frame, opponent.name)}
          />
        )}
        <View onLayout={(event) => setBelow(sizeOf(event))} style={styles.below}>
          <TurnBanner
            turn={turn}
            happened={happened}
            all={allWords(bot, vocabulary, opponent.name)}
          />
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
        </View>
      </View>
      <Words role="heading" size="heading">
        Your rules in this match
      </Words>
      {bot.map((rule, index) => (
        <RuleLine
          key={index}
          ruleNumber={index + 1}
          sentence={describeRule(vocabulary, rule)}
          isFired={turn.ruleNumber === index + 1}
        />
      ))}
      <Button
        label="Change your rules"
        onPress={() =>
          router.push({ pathname: '/rules', params: fired === null ? {} : { rule: String(fired) } })
        }
      />
      <Legend />
    </>
  );
}

function sizeOf({ nativeEvent }: LayoutChangeEvent) {
  const { width, height } = nativeEvent.layout;
  return { width, height };
}

/** Every turn the banner may have to tell, each with the longest thing that can happen in one. */
function allWords(bot: Bot, words: Vocabulary, rivalName: string) {
  const happened = [
    describeEvent(
      { kind: 'knockedOver', side: 'left', spilledItemCount: practiceSettings.bagCapacityWeight },
      rivalName,
    ),
    describeEvent({ kind: 'banked', side: 'right', points: 10 }, rivalName),
  ].join('. ');
  const rules = bot.map((rule, index) => ({
    ruleNumber: index + 1,
    words: describeRule(words, rule),
  }));
  const still = Object.values(stillWords).map((said) => ({ ruleNumber: null, words: said }));
  return [...rules, ...still].map((turn) => ({ turn, happened }));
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

const styles = StyleSheet.create({
  stage: { gap: GAP },
  below: { gap: 2 },
  scores: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  score: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  mirrored: { flexDirection: 'row-reverse' },
  name: { flexShrink: 1 },
  start: { textAlign: 'left' },
  end: { textAlign: 'right' },
  turn: { alignItems: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
});
