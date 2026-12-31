import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/art';
import { useLook } from '@/theme';

import { THUMB } from './button';
import { Words } from './words';

export type Option<Id> = { readonly id: Id; readonly label: string };

type PickerProps<Id> = {
  label: string;
  options: readonly Option<Id>[];
  chosen: Id;
  onChoose: (id: Id) => void;
};

/** One choice from a list, which opens under the field and closes once something is chosen. */
export function Picker<Id extends string | number>({
  label,
  options,
  chosen,
  onChoose,
}: PickerProps<Id>) {
  const { colors, shape } = useLook();
  const [isOpen, setIsOpen] = useState(false);
  const frame = {
    borderColor: colors.line,
    borderWidth: Math.max(shape.borderWidth, 1),
    borderRadius: Math.min(shape.cornerRadius, 12),
    backgroundColor: colors.ground,
  };
  const chosenLabel = options.find(({ id }) => id === chosen)?.label ?? '';
  return (
    <View style={styles.picker}>
      <Words size="small" tone="quiet">
        {label}
      </Words>
      <Pressable
        role="button"
        aria-label={`${label}: ${chosenLabel}`}
        aria-expanded={isOpen}
        onPress={() => setIsOpen(!isOpen)}
        style={[styles.field, frame]}
      >
        <Words isBold style={styles.words}>
          {chosenLabel}
        </Words>
        <Icon name={isOpen ? 'up' : 'down'} color={colors.text} size={14} />
      </Pressable>
      {isOpen && (
        <View role="radiogroup" aria-label={label} style={[styles.list, frame]}>
          {options.map(({ id, label: words }) => (
            <Pressable
              key={id}
              role="radio"
              aria-checked={id === chosen}
              onPress={() => {
                onChoose(id);
                setIsOpen(false);
              }}
              style={[styles.option, id === chosen && { backgroundColor: colors.highlight }]}
            >
              <Words isBold={id === chosen} tone={id === chosen ? 'on_highlight' : 'text'}>
                {words}
              </Words>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

/** A few choices side by side, all in sight. */
export function Choice<Id extends string | number>({
  label,
  options,
  chosen,
  onChoose,
}: PickerProps<Id>) {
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
  picker: { gap: 4 },
  field: {
    minHeight: THUMB,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  words: { flex: 1 },
  list: { overflow: 'hidden' },
  option: { minHeight: THUMB, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  choice: { flexDirection: 'row', overflow: 'hidden' },
  part: { flex: 1, minHeight: THUMB, justifyContent: 'center', paddingHorizontal: 6 },
});
