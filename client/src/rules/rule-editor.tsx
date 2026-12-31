import type { BotLimits, Rule } from '@firstmatch/shared';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Choice, IconButton, Picker, Words } from '@/ui';

import { ConditionEditor } from './condition-editor';
import { addCondition, canAddCondition } from './edit-bot';

type Props = {
  rule: Rule;
  limits: BotLimits;
  isFirst: boolean;
  isLast: boolean;
  onChange: (rule: Rule) => void;
  onMove: (direction: 'up' | 'down') => void;
  onDelete: () => void;
  onClose: () => void;
};

/** The open rule of the list. Every change is kept at once. */
export function RuleEditor({
  rule,
  limits,
  isFirst,
  isLast,
  onChange,
  onMove,
  onDelete,
  onClose,
}: Props) {
  const { vocabulary } = limits;
  const canAdd = canAddCondition(rule, limits);
  return (
    <View style={styles.editor}>
      {rule.conditions.length > 1 && (
        <Choice
          label="How the conditions are joined"
          options={[
            { id: 'and', label: 'All must fit' },
            { id: 'or', label: 'Any one is enough' },
          ]}
          chosen={rule.join}
          onChoose={(join) => onChange({ ...rule, join })}
        />
      )}
      {rule.conditions.map((_, index) => (
        <Fragment key={index}>
          {index > 0 && (
            <Words isBold isCentered>
              {rule.join}
            </Words>
          )}
          <ConditionEditor rule={rule} conditionIndex={index} limits={limits} onChange={onChange} />
        </Fragment>
      ))}
      {canAdd && (
        <Button label="Add a condition" onPress={() => onChange(addCondition(rule, limits))} />
      )}
      <Picker
        label="Then"
        options={Object.entries(vocabulary.actions).map(([id, { phrase }]) => ({
          id,
          label: phrase,
        }))}
        chosen={rule.action}
        onChoose={(action) => onChange({ ...rule, action })}
      />
      <View style={styles.row}>
        <IconButton
          icon="up"
          label="Move this rule up"
          isDisabled={isFirst}
          onPress={() => onMove('up')}
        />
        <IconButton
          icon="down"
          label="Move this rule down"
          isDisabled={isLast}
          onPress={() => onMove('down')}
        />
        <View style={styles.wide}>
          <Button label="Delete" onPress={onDelete} />
        </View>
        <View style={styles.wide}>
          <Button label="Done" onPress={onClose} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  editor: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wide: { flex: 1 },
});
