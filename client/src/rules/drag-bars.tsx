import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/art';
import { useLook } from '@/theme';

type Props = {
  ruleNumber: number;
  /** How far the finger has gone since it took hold. */
  onDrag: (distance: number) => void;
  onDrop: (distance: number) => void;
  /** The drag was taken away, as by a call: nothing moves. */
  onCancel: () => void;
  onStep: (direction: -1 | 1) => void;
};

/** The three bars a rule is dragged by. A screen reader gets "up" and "down" in place of a drag. */
export function DragBars({ ruleNumber, onDrag, onDrop, onCancel, onStep }: Props) {
  const { colors } = useLook();
  const startY = useRef(0);
  return (
    <View
      accessible
      role="button"
      aria-label={`Move rule ${ruleNumber}`}
      accessibilityActions={[
        { name: 'up', label: 'Move up' },
        { name: 'down', label: 'Move down' },
      ]}
      onAccessibilityAction={({ nativeEvent }) => onStep(nativeEvent.actionName === 'up' ? -1 : 1)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      // The list does not scroll away with a finger that holds a rule.
      onResponderTerminationRequest={() => false}
      onResponderGrant={({ nativeEvent }) => {
        startY.current = nativeEvent.pageY;
        onDrag(0);
      }}
      onResponderMove={({ nativeEvent }) => onDrag(nativeEvent.pageY - startY.current)}
      onResponderRelease={({ nativeEvent }) => onDrop(nativeEvent.pageY - startY.current)}
      onResponderTerminate={onCancel}
      style={styles.bars}
    >
      <Icon name="bars" color={colors.quiet} size={20} />
    </View>
  );
}

const styles = StyleSheet.create({
  bars: {
    width: 48,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
});
