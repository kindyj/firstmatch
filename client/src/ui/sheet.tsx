import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLook } from '@/theme';

import { Button } from './button';
import { useReducedMotion } from './use-reduced-motion';
import { Words } from './words';

type Props = {
  title: string;
  /** The most of the screen it may take, so that what is above it stays in sight. */
  maxHeight: number;
  onClose: () => void;
  children: ReactNode;
};

/** Choices that rise from the bottom of the screen. A press above them closes it. */
export function Sheet({ title, maxHeight, onClose, children }: Props) {
  const { colors, shape } = useLook();
  const { bottom } = useSafeAreaInsets();
  const isStill = useReducedMotion() !== false;
  const radius = Math.min(shape.cornerRadius, 20);
  return (
    <Modal
      transparent
      animationType={isStill ? 'none' : 'slide'}
      onRequestClose={onClose}
      aria-label={title}
    >
      <View style={styles.screen}>
        <View
          style={[
            styles.sheet,
            {
              maxHeight,
              paddingBottom: bottom,
              backgroundColor: colors.ground,
              borderTopColor: colors.highlight,
              borderTopLeftRadius: radius,
              borderTopRightRadius: radius,
            },
          ]}
        >
          <View style={styles.heading}>
            <Words role="heading" size="heading" style={styles.title}>
              {title}
            </Words>
            <Button label="Done" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
        </View>
        {/* After the sheet, and drawn above it, so that the first thing in reach is in the sheet. */}
        <Pressable role="button" aria-label="Close" onPress={onClose} style={styles.above} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, flexDirection: 'column-reverse' },
  above: { flex: 1, cursor: 'auto' },
  sheet: { width: '100%', maxWidth: 560, alignSelf: 'center', borderTopWidth: 4 },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  title: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 16, gap: 8 },
});
