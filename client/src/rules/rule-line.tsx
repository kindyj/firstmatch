import { StyleSheet, View } from 'react-native';

import { useLook } from '@/theme';
import { Words } from '@/ui';

type Props = {
  ruleNumber: number;
  sentence: string;
};

/** One rule of a bot, read as a sentence. */
export function RuleLine({ ruleNumber, sentence }: Props) {
  const { colors, shape } = useLook();
  return (
    <View
      style={[
        styles.line,
        {
          borderRadius: Math.min(shape.cornerRadius, 14),
          borderWidth: Math.max(shape.borderWidth, 1),
          borderColor: colors.line,
          backgroundColor: colors.raised,
        },
      ]}
    >
      <View style={styles.row}>
        <Words size="heading" style={styles.number}>
          {ruleNumber}
        </Words>
        <Words style={styles.sentence}>{sentence}</Words>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { paddingHorizontal: 12, paddingVertical: 10, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  number: { minWidth: 22 },
  sentence: { flex: 1 },
});
