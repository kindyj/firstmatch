import { StyleSheet, View } from 'react-native';

import { Button, IconButton, Words } from '@/ui';

import { moveDraft } from './draft';
import type { RuleEditing } from './use-editing';

/** What can be done with the open rule as a whole. */
export function RuleActions({ editing }: { editing: RuleEditing }) {
  const { drafts, openId } = editing;
  const index = drafts.findIndex(({ id }) => id === openId);
  if (openId === null || index === -1) return null;
  const move = (toIndex: number) => editing.changeList(moveDraft(drafts, openId, toIndex));
  return (
    <View style={styles.row}>
      <Words isBold numberOfLines={1} style={styles.name}>
        {`Rule ${index + 1}`}
      </Words>
      <IconButton
        isSnug
        icon="up"
        label="Move this rule up"
        isDisabled={index === 0}
        onPress={() => move(index - 1)}
      />
      <IconButton
        isSnug
        icon="down"
        label="Move this rule down"
        isDisabled={index === drafts.length - 1}
        onPress={() => move(index + 1)}
      />
      <Button isSnug label="Delete" onPress={() => editing.remove(openId)} />
      <Button isSnug label="Done" onPress={() => editing.open(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flex: 1 },
});
