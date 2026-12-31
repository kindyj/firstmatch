import type { DuelEvent } from '@firstmatch/shared';
import { StyleSheet, View } from 'react-native';

import { useLook } from '@/theme';

/** The mark of an event on the scrub bar: high for items banked, low for a bot knocked over. */
export function EventMark({ kind, side }: Pick<DuelEvent, 'kind' | 'side'>) {
  const { colors } = useLook();
  const color = side === 'left' ? colors.mine : colors.rival;
  return (
    <View style={styles.space}>
      <View
        style={[
          styles.mark,
          kind === 'knockedOver' ? styles.low : styles.high,
          { backgroundColor: color },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  space: { width: 3, height: 36 },
  mark: { position: 'absolute', width: 3, height: 9 },
  high: { top: 0 },
  low: { bottom: 0 },
});
