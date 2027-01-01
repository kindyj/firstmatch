import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useLook } from '@/theme';
import { THUMB, Words } from '@/ui';

import type { Sentence } from './sentence';

/** What is said beside a rule about the turn in front. */
export type RuleNote = {
  readonly kind: 'fired' | 'notRead' | 'doesNotFit' | 'cannotBeDone' | 'unfinished';
  readonly words: string;
  readonly found: string;
};

type Props = {
  ruleNumber: number;
  isFired: boolean;
  isFaded: boolean;
  isOpen: boolean;
  /** Stands at the right of the rule. */
  beside: ReactNode;
  children: ReactNode;
};

/** One rule of the list: its number, what it says, and what stands beside it. */
export function RuleRow({ ruleNumber, isFired, isFaded, isOpen, beside, children }: Props) {
  const { colors, shape } = useLook();
  return (
    <View style={styles.row}>
      <View
        style={[
          styles.rule,
          {
            borderRadius: Math.min(shape.cornerRadius, 12),
            borderWidth: Math.max(shape.borderWidth, 1),
            borderColor: isFired || isOpen ? colors.highlight : colors.line,
            backgroundColor: isFired ? colors.highlight : colors.raised,
          },
          isFaded && styles.faded,
        ]}
      >
        <Words isBold size="heading" tone={isFired ? 'on_highlight' : 'text'} style={styles.number}>
          {ruleNumber}
        </Words>
        {children}
      </View>
      {beside}
    </View>
  );
}

type ClosedProps = { sentence: Sentence; isFired: boolean; label: string; onPress: () => void };

export function ClosedRule({
  sentence: { lead, when, then },
  isFired,
  label,
  onPress,
}: ClosedProps) {
  const tone = isFired ? 'on_highlight' : 'text';
  return (
    <Pressable role="button" aria-label={label} onPress={onPress} style={styles.sentence}>
      <Words size="tiny" tone={isFired ? 'on_highlight' : 'quiet'}>
        {lead}
        <Words size="tiny" tone={tone}>
          {when}
        </Words>
        <Words isBold size="tiny" tone={tone}>
          {then}
        </Words>
      </Words>
    </Pressable>
  );
}

export function Note({ note, width }: { note: RuleNote | null; width: number }) {
  const tone =
    note === null || note.kind === 'notRead' || note.kind === 'unfinished'
      ? 'quiet'
      : note.kind === 'fired'
        ? 'mine'
        : 'rival';
  return (
    <View style={[styles.note, { width }]}>
      {note !== null && (
        <>
          <Words isBold size="tiny" tone={tone}>
            {note.words}
          </Words>
          {note.found !== '' && (
            <Words size="tiny" tone="quiet">
              {note.found}
            </Words>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch', gap: 4 },
  rule: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 8,
    paddingRight: 4,
  },
  faded: { opacity: 0.75 },
  number: { minWidth: 16 },
  sentence: {
    flex: 1,
    minHeight: THUMB,
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingVertical: 5,
  },
  note: { justifyContent: 'center' },
});
