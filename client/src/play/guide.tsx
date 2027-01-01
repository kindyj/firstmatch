import { StyleSheet, View } from 'react-native';

import { Icon, PieceTile } from '@/art';
import { useLook } from '@/theme';
import { Button, Card, Words } from '@/ui';

import type { GuideStep } from './first-run';

const stepWords: Readonly<Record<Exclude<GuideStep, 'over'>, string>> = {
  firstBlank: 'Tap a blank to write rule 1',
  otherBlank: 'Now tap the other blank',
  done: 'Press Done to play it',
};

/** Tells a new player what is missing, and which thing to press. It never says what to pick. */
export function Guide({ step, onSkip }: { step: GuideStep; onSkip: () => void }) {
  const { colors } = useLook();
  if (step === 'over') return null;
  return (
    <>
      {step === 'firstBlank' && (
        <Card>
          <View style={styles.row}>
            <View aria-hidden style={styles.pieces}>
              <PieceTile name="turnip" size={20} />
              <Icon name="forward" color={colors.quiet} size={12} />
              <PieceTile name="myHome" size={20} />
            </View>
            <View style={styles.words} />
            <Button isSnug label="Skip" onPress={onSkip} />
          </View>
          <Words size="small">
            Food scores only once it is carried home. This bot has no rule that takes it home.
          </Words>
        </Card>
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
  pieces: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  words: { flex: 1 },
});
