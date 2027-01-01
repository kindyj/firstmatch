import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/art';
import { useLook } from '@/theme';

import { Words } from './words';

/** The least a thumb hits without aiming, by Apple's guidelines. */
export const THUMB = 44;

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** The one thing to do on a screen is `main`. */
  kind?: 'main' | 'plain';
  icon?: IconName;
  isDisabled?: boolean;
  /** Less room at its sides, for a row of several. */
  isSnug?: boolean;
};

export function Button({
  label,
  onPress,
  kind = 'plain',
  icon,
  isDisabled = false,
  isSnug = false,
}: ButtonProps) {
  const { colors, shape } = useLook();
  const isMain = kind === 'main';
  const color = isMain ? colors.on_accent : colors.text;
  return (
    <Pressable
      role="button"
      disabled={isDisabled}
      aria-disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isMain ? styles.main : styles.plain,
        isSnug && styles.snug,
        {
          borderRadius: shape.buttonRadius,
          backgroundColor: isMain ? colors.accent : 'transparent',
          borderColor: isMain ? colors.accent : colors.line,
          borderWidth: Math.max(shape.borderWidth, 1),
        },
        isMain && { borderBottomColor: colors.line, borderBottomWidth: shape.buttonDepth },
        (pressed || isDisabled) && styles.faded,
      ]}
    >
      {icon && <Icon name={icon} color={color} size={isMain ? 20 : 14} />}
      <Words
        isBold
        isCentered
        size={isMain ? 'heading' : 'body'}
        tone={isMain ? 'on_accent' : 'text'}
        style={styles.label}
      >
        {label}
      </Words>
    </Pressable>
  );
}

type IconButtonProps = {
  icon: IconName;
  /** What a screen reader says. */
  label: string;
  onPress: () => void;
  isDisabled?: boolean;
  isMain?: boolean;
  /** No larger than a thumb needs. */
  isSnug?: boolean;
};

export function IconButton({
  icon,
  label,
  onPress,
  isDisabled = false,
  isMain = false,
  isSnug = false,
}: IconButtonProps) {
  const { colors, shape } = useLook();
  return (
    <Pressable
      role="button"
      aria-label={label}
      disabled={isDisabled}
      aria-disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.icon,
        isMain && styles.wide,
        isSnug && styles.small,
        {
          borderRadius: shape.buttonRadius,
          backgroundColor: isMain ? colors.accent : colors.raised,
          borderColor: colors.line,
          borderWidth: shape.borderWidth,
        },
        (pressed || isDisabled) && styles.faded,
      ]}
    >
      <Icon name={icon} color={isMain ? colors.on_accent : colors.text} size={isMain ? 22 : 16} />
    </Pressable>
  );
}

/** A framed part of a screen. */
export function Card({ children }: { children: ReactNode }) {
  const { colors, shape } = useLook();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.raised,
          borderColor: colors.line,
          borderRadius: shape.cornerRadius,
          borderWidth: shape.borderWidth,
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  main: { minHeight: 58 },
  plain: { minHeight: THUMB },
  snug: { minWidth: THUMB, paddingHorizontal: 9, paddingVertical: 0 },
  label: { flexShrink: 1 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  wide: { width: 76 },
  small: { width: THUMB, height: THUMB },
  faded: { opacity: 0.45 },
  card: { padding: 14, gap: 10 },
});
