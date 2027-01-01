import { Pressable, StyleSheet, View } from 'react-native';

import { useLook } from '@/theme';

import { THUMB } from './button';
import { Words } from './words';

export type Option<Id> = { readonly id: Id; readonly label: string };

type ChoiceProps<Id> = {
  label: string;
  options: readonly Option<Id>[];
  chosen: Id;
  onChoose: (id: Id) => void;
};

/** A few choices side by side, all in sight. */
export function Choice<Id extends string | number>({
  label,
  options,
  chosen,
  onChoose,
}: ChoiceProps<Id>) {
  const { colors, shape } = useLook();
  return (
    <View
      role="radiogroup"
      aria-label={label}
      style={[
        styles.choice,
        {
          borderColor: colors.line,
          borderWidth: Math.max(shape.borderWidth, 1),
          borderRadius: Math.min(shape.cornerRadius, 12),
        },
      ]}
    >
      {options.map(({ id, label: words }) => (
        <Pressable
          key={id}
          role="radio"
          aria-checked={id === chosen}
          onPress={() => onChoose(id)}
          style={[styles.part, id === chosen && { backgroundColor: colors.highlight }]}
        >
          <Words isCentered isBold={id === chosen} tone={id === chosen ? 'on_highlight' : 'text'}>
            {words}
          </Words>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { flexDirection: 'row', overflow: 'hidden' },
  part: { flex: 1, minHeight: THUMB, justifyContent: 'center', paddingHorizontal: 6 },
});
