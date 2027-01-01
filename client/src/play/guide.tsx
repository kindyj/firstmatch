import { StyleSheet, View } from 'react-native';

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
  const hint = (
    <Words isBold size="small">
      {stepWords[step]}
    </Words>
  );
  if (step !== 'firstBlank') return <View role="status">{hint}</View>;
  return (
    <View
      style={[
        styles.card,
        {
          borderColor: colors.line,
          borderRadius: Math.min(shape.cornerRadius, 14),
          backgroundColor: colors.raised,
        },
      ]}
    >
      <View role="status" style={styles.words}>
        {/* Short, so that both blanks of the rule under it are in sight on a small phone. */}
        <Words size="tiny">
          Food scores only at home. This bot has no rule that takes it there.
        </Words>
        {hint}
      </View>
      <Button isSnug label="Skip" onPress={onSkip} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderWidth: 1,
  },
  words: { flex: 1 },
});
