import type { SeriesMatch } from '@firstmatch/shared';
import { useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { useLook } from '@/theme';
import { THUMB } from '@/ui';

import { barAt, barShare } from './bar-place';

type Props = {
  matches: readonly SeriesMatch[];
  matchIndex: number;
  onShow: (matchIndex: number) => void;
};

/** Every match as a bar: up for a win, down for a loss. Drag across them to put one in front. */
export function SeriesBars({ matches, matchIndex, onShow }: Props) {
  const { colors } = useLook();
  const [width, setWidth] = useState(0);
  const shown = matches[matchIndex];
  const show = (index: number) => {
    if (index !== matchIndex && index >= 0 && index < matches.length) onShow(index);
  };
  const showAt = ({ nativeEvent }: GestureResponderEvent) =>
    show(barAt(nativeEvent.locationX, width, matches.length));
  const words =
    shown === undefined
      ? ''
      : `Match ${matchIndex + 1} of ${matches.length}, ${shown.score} to ${shown.rivalScore}`;
  return (
    <View
      accessible
      role="slider"
      aria-label="Match on the field"
      aria-valuemin={1}
      aria-valuemax={matches.length}
      aria-valuenow={matchIndex + 1}
      aria-valuetext={words}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        show(matchIndex + (nativeEvent.actionName === 'increment' ? 1 : -1))
      }
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={showAt}
      onResponderMove={showAt}
      style={styles.bars}
    >
      <View style={[styles.middle, { backgroundColor: colors.line }]} />
      {matches.map(({ seed, score, rivalScore }, index) => {
        const isTied = score === rivalScore;
        const isWon = score > rivalScore;
        const height = isTied ? 3 : 3 + barShare(matches, index) * (THUMB / 2 - 6);
        return (
          <View
            key={seed}
            style={[
              styles.slot,
              index === matchIndex && {
                borderColor: colors.accent,
                backgroundColor: colors.raised,
              },
            ]}
          >
            <View
              style={[
                styles.bar,
                {
                  height,
                  top: isTied ? SLOT_MIDDLE - 1.5 : isWon ? SLOT_MIDDLE - height : SLOT_MIDDLE,
                  backgroundColor: isTied ? colors.text : isWon ? colors.mine : colors.rival,
                },
              ]}
            />
          </View>
        );
      })}
    </View>
  );
}

const SLOT_BORDER = 2;
const SLOT_MIDDLE = THUMB / 2 - SLOT_BORDER;

const styles = StyleSheet.create({
  bars: { height: THUMB, flexDirection: 'row', cursor: 'pointer' },
  middle: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: THUMB / 2,
    height: 1,
    pointerEvents: 'none',
  },
  slot: {
    flex: 1,
    borderWidth: SLOT_BORDER,
    borderColor: 'transparent',
    pointerEvents: 'none',
  },
  bar: { position: 'absolute', left: 1, right: 1 },
});
