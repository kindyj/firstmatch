import type { Replay } from '@firstmatch/shared';
import { useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { useLook } from '@/theme';

import { Diamond, EventMark } from './event-mark';
import { frameAt, pressedFrame } from './playback';

type Props = {
  replay: Replay;
  frameIndex: number;
  markedFrameIndex: number;
  /** Other turns worth a look. */
  moments: readonly number[];
  onSeek: (frameIndex: number) => void;
};

/** A bar of the whole match. A mark stands where someone banked or was knocked over. */
export function ScrubBar({ replay, frameIndex, markedFrameIndex, moments, onSeek }: Props) {
  const { colors } = useLook();
  const [width, setWidth] = useState(0);
  const lastFrameIndex = replay.frames.length - 1;
  const percentOf = (index: number) => `${(index / lastFrameIndex) * 100}%` as const;
  const diamonds = [...moments, markedFrameIndex];
  const press = ({ nativeEvent }: GestureResponderEvent) =>
    onSeek(pressedFrame(nativeEvent.locationX, width, lastFrameIndex, diamonds));
  const seekTo = ({ nativeEvent }: GestureResponderEvent) =>
    onSeek(frameAt(nativeEvent.locationX, width, lastFrameIndex));

  return (
    <View
      accessible
      role="slider"
      aria-label="Turn"
      aria-valuemin={0}
      aria-valuemax={lastFrameIndex}
      aria-valuenow={frameIndex}
      aria-valuetext={`${frameIndex} of ${lastFrameIndex}`}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        onSeek(frameIndex + (nativeEvent.actionName === 'increment' ? 1 : -1))
      }
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      // The screen does not scroll away with a finger that began on the bar.
      onResponderTerminationRequest={() => false}
      onResponderGrant={press}
      onResponderMove={seekTo}
      style={styles.bar}
    >
      <View style={[styles.track, { backgroundColor: colors.raised, borderColor: colors.line }]}>
        <View
          style={[styles.done, { width: percentOf(frameIndex), backgroundColor: colors.line }]}
        />
      </View>
      {replay.frames.flatMap(({ events }, index) =>
        events.map(({ kind, side }) => (
          <View key={`${index}-${kind}-${side}`} style={[styles.mark, { left: percentOf(index) }]}>
            <EventMark kind={kind} side={side} />
          </View>
        )),
      )}
      {diamonds.map((index) => {
        const size = index === markedFrameIndex ? 18 : 10;
        return (
          <View
            key={`diamond ${index}`}
            style={[
              styles.diamond,
              { left: percentOf(index), top: (BAR_HEIGHT - size) / 2, marginLeft: -size / 2 },
            ]}
          >
            <Diamond size={size} />
          </View>
        );
      })}
      <View
        style={[
          styles.thumb,
          {
            left: percentOf(frameIndex),
            backgroundColor: colors.text,
            borderColor: colors.ground,
          },
        ]}
      />
    </View>
  );
}

const BAR_HEIGHT = 44;

const styles = StyleSheet.create({
  diamond: { position: 'absolute', pointerEvents: 'none' },
  bar: { height: BAR_HEIGHT, justifyContent: 'center', cursor: 'pointer' },
  track: { height: 12, borderWidth: 1, pointerEvents: 'none' },
  done: { height: '100%' },
  mark: { position: 'absolute', top: 4, marginLeft: -1, pointerEvents: 'none' },
  thumb: {
    position: 'absolute',
    top: 7,
    width: 6,
    height: 30,
    marginLeft: -3,
    borderWidth: 1,
    pointerEvents: 'none',
  },
});
