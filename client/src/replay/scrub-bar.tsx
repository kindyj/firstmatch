import type { Replay } from '@firstmatch/shared';
import { useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { useLook } from '@/theme';

import { frameAt } from './playback';

type Props = { replay: Replay; frameIndex: number; onSeek: (frameIndex: number) => void };

/** A bar of the whole match. A mark stands where someone banked or was knocked over. */
export function ScrubBar({ replay, frameIndex, onSeek }: Props) {
  const { colors } = useLook();
  const [width, setWidth] = useState(0);
  const lastFrameIndex = replay.frames.length - 1;
  const percentOf = (index: number) => `${(index / lastFrameIndex) * 100}%` as const;
  const seekTo = ({ nativeEvent }: GestureResponderEvent) =>
    onSeek(frameAt(nativeEvent.locationX, width, lastFrameIndex));

  return (
    <View
      role="slider"
      aria-label="Turn"
      aria-valuemin={0}
      aria-valuemax={lastFrameIndex}
      aria-valuenow={frameIndex}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        onSeek(frameIndex + (nativeEvent.actionName === 'increment' ? 1 : -1))
      }
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      // The screen does not scroll away with a finger that began on the bar.
      onResponderTerminationRequest={() => false}
      onResponderGrant={seekTo}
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
          <View
            key={`${index}-${kind}-${side}`}
            style={[
              styles.mark,
              kind === 'knockedOver' ? styles.low : styles.high,
              {
                left: percentOf(index),
                backgroundColor: side === 'left' ? colors.mine : colors.rival,
              },
            ]}
          />
        )),
      )}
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

const styles = StyleSheet.create({
  bar: { height: 44, justifyContent: 'center', cursor: 'pointer' },
  track: { height: 12, borderWidth: 1, pointerEvents: 'none' },
  done: { height: '100%' },
  mark: { position: 'absolute', width: 3, height: 9, marginLeft: -1, pointerEvents: 'none' },
  high: { top: 4 },
  low: { bottom: 4 },
  thumb: {
    position: 'absolute',
    top: 7,
    width: 14,
    height: 30,
    marginLeft: -7,
    borderWidth: 2,
    pointerEvents: 'none',
  },
});
