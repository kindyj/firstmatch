import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import {
  BotColumn,
  Controls,
  describeField,
  Field,
  ScrubBar,
  sentencesOf,
  type Told,
  type usePlayback,
} from '@/replay';
import { practiceSettings } from '@/saved';
import { Words } from '@/ui';

import { SeriesBars } from './series-bars';
import type { SeriesRun } from './series-run';

export type StageProps = {
  told: Told;
  playback: ReturnType<typeof usePlayback>;
  moments: readonly number[];
  run: SeriesRun;
  onShow: (matchIndex: number) => void;
};

/** The 21 matches of the series, above the field. */
export function StageTop({ run, onShow }: Pick<StageProps, 'run' | 'onShow'>) {
  return <SeriesBars matches={run.outcome.matches} matchIndex={run.matchIndex} onShow={onShow} />;
}

/** The field, with each bot's score and bag beside it. */
export function StageField({ told, playback, size }: StageProps & { size: number }) {
  const { frameIndex, stepDurationMs } = playback;
  const { replay, rivalName } = told;
  const frame = replay.frames[frameIndex];
  if (frame === undefined) return null;
  const read = replay.frames[Math.max(0, frameIndex - 1)] ?? frame;
  const column = { capacity: practiceSettings.bagCapacityWeight, height: size };
  return (
    <View style={styles.field}>
      <BotColumn side="left" bot={frame.bots.left} bag={read.bots.left.bag} {...column} />
      <Field
        replay={replay}
        frameIndex={frameIndex}
        size={size}
        stepDurationMs={stepDurationMs}
        words={describeField(frame, rivalName)}
      />
      <BotColumn side="right" bot={frame.bots.right} bag={read.bots.right.bag} {...column} />
    </View>
  );
}

const SENTENCE_LINES = 2;
const LINE_HEIGHT = 19;
/** The sentence takes this much at the normal text size, or more when its match needs more. */
export const SENTENCE_HEIGHT = SENTENCE_LINES * LINE_HEIGHT;

/**
 * What happened this turn. It is as high as the longest sentence of the match needs, so that it is
 * read whole and nothing under it moves as the match plays.
 */
function TurnSentence({ told, frameIndex }: { told: Told; frameIndex: number }) {
  const { fontScale } = useWindowDimensions();
  const [longestHeight, setLongestHeight] = useState(0);
  const sentences = sentencesOf(told);
  const longest = sentences.reduce((one, other) => (other.length > one.length ? other : one), '');
  const minHeight = Math.max(SENTENCE_HEIGHT * fontScale, longestHeight);
  return (
    <View style={[styles.sentence, { minHeight }]}>
      <Words isBold isCentered size="small">
        {sentences[frameIndex] ?? ''}
      </Words>
      <View
        aria-hidden
        onLayout={({ nativeEvent }) => setLongestHeight(nativeEvent.layout.height)}
        style={styles.measure}
      >
        <Words isBold isCentered size="small">
          {longest}
        </Words>
      </View>
    </View>
  );
}

/** What happened this turn, the whole match as a bar, and the controls. */
export function StageControls({ told, playback, moments }: StageProps) {
  const { frameIndex, goTo } = playback;
  return (
    <>
      <TurnSentence told={told} frameIndex={frameIndex} />
      <ScrubBar
        replay={told.replay}
        frameIndex={frameIndex}
        markedFrameIndex={told.marked.frameIndex}
        moments={moments}
        onSeek={goTo}
      />
      <Controls playback={playback} />
    </>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  sentence: { justifyContent: 'center' },
  measure: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0, pointerEvents: 'none' },
});
