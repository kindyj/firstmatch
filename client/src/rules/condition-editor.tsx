import { describeCondition, type BotLimits, type Rule } from '@firstmatch/shared';
import { StyleSheet, View } from 'react-native';

import { Button, IconButton, Picker } from '@/ui';

import {
  comparisonsOf,
  deleteCondition,
  describeCheck,
  numbersFor,
  offersOf,
  setCheck,
  setComparison,
  setNumber,
} from './edit-bot';

type Props = {
  rule: Rule;
  conditionIndex: number;
  limits: BotLimits;
  onChange: (rule: Rule) => void;
};

/** What to check, how to compare it, and the number: each picked from what is on offer. */
export function ConditionEditor({ rule, conditionIndex, limits, onChange }: Props) {
  const { vocabulary } = limits;
  const condition = rule.conditions[conditionIndex];
  if (condition === undefined) return null;
  const { check, comparison, number } = condition;
  const { comparisons, numbers } = vocabulary.checks[check] ?? {};
  const choices = numbersFor(vocabulary, check);
  const position = number === undefined ? -1 : choices.indexOf(number);
  const step = (change: 1 | -1) => {
    const next = choices[position + change];
    if (next !== undefined) onChange(setNumber(rule, conditionIndex, next));
  };
  const wordsOf = (amount: number) =>
    numbers?.unit
      ? `${amount} ${amount === 1 ? numbers.unit.one : numbers.unit.many}`
      : `${amount}`;

  return (
    <View style={styles.condition}>
      <Picker
        label="Check"
        options={offersOf(rule, vocabulary).map((id) => ({
          id,
          label:
            id === check ? describeCondition(vocabulary, condition) : describeCheck(vocabulary, id),
        }))}
        chosen={check}
        onChoose={(id) => onChange(setCheck(rule, conditionIndex, id, vocabulary))}
      />
      {comparison !== undefined && (
        <Picker
          label="Compare"
          options={comparisonsOf(vocabulary, check).map((id) => ({
            id,
            label: comparisons?.[id] ?? id,
          }))}
          chosen={comparison}
          onChoose={(id) => onChange(setComparison(rule, conditionIndex, id))}
        />
      )}
      {number !== undefined && (
        <View style={styles.number}>
          <IconButton
            icon="less"
            label="A lower number"
            isDisabled={position <= 0}
            onPress={() => step(-1)}
          />
          <View style={styles.numbers}>
            <Picker
              label="Number"
              options={choices.map((id) => ({ id, label: wordsOf(id) }))}
              chosen={number}
              onChoose={(id) => onChange(setNumber(rule, conditionIndex, id))}
            />
          </View>
          <IconButton
            icon="more"
            label="A higher number"
            isDisabled={position >= choices.length - 1}
            onPress={() => step(1)}
          />
        </View>
      )}
      {rule.conditions.length > 1 && (
        <Button
          label="Delete this condition"
          onPress={() => onChange(deleteCondition(rule, conditionIndex))}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  condition: { gap: 10 },
  number: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  numbers: { flex: 1 },
});
