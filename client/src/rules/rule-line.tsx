import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLook } from '@/theme';
import { Words } from '@/ui';

type Props = {
  ruleNumber: number;
  sentence: string;
  /** Whether it is the rule that fired, which stands out. */
  isFired?: boolean;
  children?: ReactNode;
};

/** One rule of a bot, read as a sentence. */
export function RuleLine({ ruleNumber, sentence, isFired = false, children }: Props) {
  const { colors, shape } = useLook();
  const tone = isFired ? 'on_highlight' : 'text';
  return (
    <View
      style={[
        styles.line,
        {
          borderRadius: Math.min(shape.cornerRadius, 14),
          borderWidth: Math.max(shape.borderWidth, 1),
          borderColor: isFired ? colors.highlight : colors.line,
          backgroundColor: isFired ? colors.highlight : colors.raised,
        },
      ]}
    >
      <View style={styles.row}>
        <Words size="heading" tone={tone} style={styles.number}>
          {ruleNumber}
        </Words>
        <Words tone={tone} style={styles.sentence}>
          {sentence}
        </Words>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { paddingHorizontal: 12, paddingVertical: 10, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  number: { minWidth: 22 },
  sentence: { flex: 1 },
});
