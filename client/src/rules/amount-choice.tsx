import {
  isMatch,
  numbersOf,
  type Comparison,
  type Condition,
  type Vocabulary,
} from '@firstmatch/shared';
import { Pressable, StyleSheet, View } from 'react-native';

import { useLook } from '@/theme';
import { THUMB, Words } from '@/ui';

import { comparisonsOf, numbersFor } from './draft';

type Props = {
  condition: Condition;
  vocabulary: Vocabulary;
  onCompare: (comparison: Comparison) => void;
  onNumber: (number: number) => void;
};

/** More numbers than this stand in narrower tiles, so that they all fit with little scrolling. */
const MANY_NUMBERS = 12;

/** How a condition compares and with which number: both change what it means, so both are here. */
export function AmountChoice({ condition, vocabulary, onCompare, onNumber }: Props) {
  const { check, comparison, number } = condition;
  const definition = vocabulary.checks[check];
  const numbers = numbersFor(vocabulary, check, comparison);
  const width = numbers.length > MANY_NUMBERS ? '15%' : '23%';
  const unit = definition?.numbers?.unit?.many;
  return (
    <>
      <View role="radiogroup" aria-label="How it compares" style={styles.comparisons}>
        {comparisonsOf(vocabulary, check).map((id) => (
          <Tile
            key={id}
            label={definition?.comparisons?.[id] ?? id}
            isChosen={id === comparison}
            onPress={() => onCompare(id)}
          />
        ))}
      </View>
      {numbers.length > 0 && (
        <View role="radiogroup" aria-label={unit ?? 'Number'} style={styles.numbers}>
          {numbers.map((id) => (
            <Tile
              key={id}
              isCentered
              width={width}
              label={String(id)}
              isChosen={id === number}
              onPress={() => onNumber(id)}
            />
          ))}
        </View>
      )}
      <FitStrip condition={condition} vocabulary={vocabulary} />
    </>
  );
}

type TileProps = {
  label: string;
  isChosen: boolean;
  isCentered?: boolean;
  width?: '15%' | '23%';
  onPress: () => void;
};

function Tile({ label, isChosen, isCentered = false, width, onPress }: TileProps) {
  const { colors, shape } = useLook();
  return (
    <Pressable
      role="radio"
      aria-checked={isChosen}
      onPress={onPress}
      style={[
        styles.tile,
        width !== undefined && { width, flexGrow: 1 },
        {
          borderColor: isChosen ? colors.highlight : colors.line,
          borderRadius: Math.min(shape.cornerRadius, 10),
          backgroundColor: isChosen ? colors.highlight : colors.raised,
        },
      ]}
    >
      <Words isBold isCentered={isCentered} tone={isChosen ? 'on_highlight' : 'text'}>
        {label}
      </Words>
    </Pressable>
  );
}

/** Every amount a bag can hold, with those that fit lit. Only for what has a least and a most. */
function FitStrip({ condition, vocabulary }: Pick<Props, 'condition' | 'vocabulary'>) {
  const { colors } = useLook();
  const { check, comparison, number } = condition;
  const choice = vocabulary.checks[check]?.numbers;
  if (choice?.leastReading === undefined || comparison === undefined || number === undefined) {
    return null;
  }
  return (
    <>
      <Words size="small" tone="quiet">
        This fits at:
      </Words>
      <View aria-hidden style={styles.strip}>
        {numbersOf(choice).map((amount) => {
          const isFit = isMatch(amount, comparison, number);
          return (
            <View
              key={amount}
              style={[styles.amount, { backgroundColor: isFit ? colors.highlight : colors.raised }]}
            >
              <Words isBold isCentered size="small" tone={isFit ? 'on_highlight' : 'quiet'}>
                {amount}
              </Words>
            </View>
          );
        })}
      </View>
      <Words size="small" tone="quiet">{`A full bag is ${choice.maximum}.`}</Words>
    </>
  );
}

const styles = StyleSheet.create({
  comparisons: { gap: 6 },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tile: {
    minHeight: THUMB,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 2,
  },
  strip: { flexDirection: 'row', gap: 3 },
  amount: { flex: 1, paddingVertical: 6 },
});
