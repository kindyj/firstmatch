import type { ReactNode } from 'react';
import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { useLook, type Look } from '@/theme';

type Tone = 'text' | 'quiet' | 'mine' | 'rival' | 'danger' | 'on_accent' | 'on_highlight';

type Props = {
  children: ReactNode;
  size?: 'title' | 'heading' | 'body' | 'small' | 'tiny' | 'score';
  tone?: Tone;
  isBold?: boolean;
  isCentered?: boolean;
  numberOfLines?: number;
  allowFontScaling?: boolean;
  adjustsFontSizeToFit?: boolean;
  role?: TextProps['role'];
  style?: TextStyle;
};

/** All text of the app, in the font and the colors of the chosen theme. */
export function Words({
  children,
  size = 'body',
  tone = 'text',
  isBold = size !== 'body' && size !== 'small' && size !== 'tiny',
  isCentered = false,
  style,
  ...others
}: Props) {
  const { colors, font }: Look = useLook();
  return (
    <Text
      {...others}
      style={[
        styles[size],
        { color: colors[tone], fontFamily: font, fontWeight: isBold ? '700' : '400' },
        isCentered && styles.centered,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, lineHeight: 36 },
  heading: { fontSize: 20, lineHeight: 26 },
  body: { fontSize: 16, lineHeight: 22 },
  small: { fontSize: 14, lineHeight: 19 },
  tiny: { fontSize: 12, lineHeight: 16 },
  score: { fontSize: 40, lineHeight: 44 },
  centered: { textAlign: 'center' },
});
