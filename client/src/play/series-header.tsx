import { StyleSheet, View } from 'react-native';

import { BackButton, Button, Words } from '@/ui';

type Props = {
  count: string;
  verdict: string;
  isWon: boolean;
  isEditing: boolean;
  /** Null when nothing was changed yet. */
  onUndo: (() => void) | null;
  onNewMaps: () => void;
};

/** The series in two lines, which change when it is played again. */
export function SeriesHeader({ count, verdict, isWon, isEditing, onUndo, onNewMaps }: Props) {
  return (
    <View style={styles.header}>
      <BackButton />
      <View role="status" style={styles.words}>
        <Words isBold numberOfLines={1} adjustsFontSizeToFit style={styles.count}>
          {count}
        </Words>
        <Words
          isBold={isWon}
          size="tiny"
          tone={isWon ? 'mine' : 'quiet'}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {verdict}
        </Words>
      </View>
      {(isEditing || onUndo !== null) && (
        <Button isSnug label="Undo" isDisabled={onUndo === null} onPress={() => onUndo?.()} />
      )}
      {!isEditing && (
        <View style={onUndo !== null && styles.narrow}>
          <Button isSnug label="New maps" onPress={onNewMaps} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56 },
  words: { flex: 1 },
  count: { fontSize: 18, lineHeight: 24 },
  narrow: { width: 62 },
});
