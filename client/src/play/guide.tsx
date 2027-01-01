import { StyleSheet, View } from 'react-native';

import { Icon } from '@/art';
import { useLook } from '@/theme';
import { Button, Words } from '@/ui';

import type { GuideStep } from './first-run';

const stepWords: Readonly<Record<Exclude<GuideStep, 'over'>, string>> = {
  firstBlank: 'Tap a blank to write rule 1',
  otherBlank: 'Now tap the other blank',
  done: 'Press Done to play it',
};

/** Tells a new player what is missing, and which thing to press. It never says what to pick. */
export function Guide({ step, onSkip }: { step: GuideStep; onSkip: () => void }) {
  const { colors, shape } = useLook();
  if (step === 'over') return null;
  return (
    <>
      {step === 'firstBlank' && (
        <View
          style={[
            styles.card,
            styles.row,
            {
              borderColor: colors.line,
              borderRadius: Math.min(shape.cornerRadius, 14),
              backgroundColor: colors.raised,
            },
          ]}
        >
          <Words size="small" style={styles.words}>
            Food scores only once it is carried home. This bot has no rule that takes it home.
          </Words>
          <Button isSnug label="Skip" onPress={onSkip} />
        </View>
      )}
      <View role="status" style={styles.row}>
        <Icon name="down" color={colors.danger} size={12} />
        <Words isBold size="small" style={styles.words}>
          {stepWords[step]}
        </Words>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: { padding: 8, borderWidth: 1 },
  words: { flex: 1 },
});
