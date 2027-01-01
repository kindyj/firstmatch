import type { BotLimits } from '@firstmatch/shared';
import { Pressable, StyleSheet, View } from 'react-native';

import { useLook } from '@/theme';
import { THUMB, Words } from '@/ui';

import { canAddCondition, finishedRule, type DraftRule } from './draft';
import type { RulePart } from './editing';
import { RuleActions } from './rule-actions';
import { wordsOf, type SentenceWord } from './sentence';
import type { RuleEditing } from './use-editing';

type Props = {
  draft: DraftRule;
  index: number;
  limits: BotLimits;
  editing: RuleEditing;
  hasActionsInRule: boolean;
};

/** A rule whose words are buttons. Each opens the choices for that part alone. */
export function OpenRule({ draft, index, limits, editing, hasActionsInRule }: Props) {
  const isOpen = draft.id === editing.openId;
  const canAdd = isOpen && canAddCondition(draft, limits);
  return (
    <View style={styles.rule}>
      <View style={styles.words}>
        {wordsOf(draft, index === 0, canAdd, limits.vocabulary).map((word, place) => (
          <Word key={place} word={word} onPress={(part) => editing.open(draft.id, part)} />
        ))}
      </View>
      {isOpen && hasActionsInRule && <RuleActions editing={editing} />}
      {isOpen && finishedRule(draft) === null && (
        <Words size="small" tone="quiet">
          Unfinished: it is not saved and does not play until both blanks are filled.
        </Words>
      )}
    </View>
  );
}

function Word({ word, onPress }: { word: SentenceWord; onPress: (part: RulePart) => void }) {
  const { colors, shape } = useLook();
  const { words, part, look } = word;
  if (part === undefined) return <Words style={styles.plain}>{words}</Words>;
  return (
    <Pressable
      role="button"
      onPress={() => onPress(part)}
      style={({ pressed }) => [
        styles.word,
        {
          borderStyle: look === undefined ? 'solid' : 'dashed',
          borderColor: look === undefined ? colors.line : colors.mine,
          borderRadius: Math.min(shape.cornerRadius, 10),
          backgroundColor: colors.ground,
        },
        pressed && styles.pressed,
      ]}
    >
      <Words isBold tone={look === undefined ? 'text' : 'mine'}>
        {words}
      </Words>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rule: { flex: 1, gap: 8, paddingVertical: 6 },
  words: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 6, columnGap: 5 },
  plain: { paddingVertical: 4 },
  word: {
    minWidth: THUMB,
    minHeight: THUMB,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 2,
  },
  pressed: { opacity: 0.45 },
});
