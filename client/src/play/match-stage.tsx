import { StyleSheet, useWindowDimensions, View } from 'react-native';

import {
  BotColumn,
  Controls,
  describeField,
  describeTurn,
  Field,
  ScrubBar,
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

const LINES = 2;
const LINE_HEIGHT = 19;

/** What happened this turn, the whole match as a bar, and the controls. */
export function StageControls({ told, playback, moments }: StageProps) {
  const { fontScale } = useWindowDimensions();
  const { frameIndex, goTo } = playback;
  return (
    <>
      {/* Always as high as two lines, so that the field does not move as the match plays. */}
      <View style={[styles.sentence, { height: LINES * LINE_HEIGHT * fontScale }]}>
        <Words isBold isCentered size="small" numberOfLines={LINES}>
          {describeTurn(frameIndex, told)}
        </Words>
      </View>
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
});
