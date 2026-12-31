import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLook } from '@/theme';
import { Words } from '@/ui';

import type { TurnWords } from './describe-turn';

type Told = { readonly turn: TurnWords; readonly happened: string };

type Props = Told & {
  /** Everything it may have to say in this match. */
  all: readonly Told[];
};

/**
 * Why the player's bot did what it did this turn, and what came of it. It is always as high as its
 * longest words need, at any size of text, so that the field does not move as the match plays.
 */
export function TurnBanner({ all, ...told }: Props) {
  const { colors, shape } = useLook();
  const [heights, setHeights] = useState<Readonly<Record<number, number>>>({});
  const hasFired = told.turn.ruleNumber !== null;
  return (
    <View
      style={[
        styles.banner,
        {
          minHeight: Math.max(0, ...Object.values(heights)),
          borderRadius: Math.min(shape.cornerRadius, 14),
          backgroundColor: hasFired ? colors.highlight : colors.raised,
        },
      ]}
    >
      <Lines {...told} />
      {all.map((one, index) => (
        <View
          key={index}
          aria-hidden
          onLayout={({ nativeEvent }) => {
            const { height } = nativeEvent.layout;
            setHeights((known) => ({ ...known, [index]: height }));
          }}
          style={styles.measured}
        >
          <Lines {...one} />
        </View>
      ))}
    </View>
  );
}

function Lines({ turn: { ruleNumber, words }, happened }: Told) {
  const tone = ruleNumber === null ? 'text' : 'on_highlight';
  return (
    <View style={styles.lines}>
      <Words isBold size="small" tone={tone}>
        {ruleNumber === null ? words : `Rule ${ruleNumber}: ${words}`}
      </Words>
      {happened !== '' && (
        <Words size="small" tone={tone}>
          {happened}
        </Words>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { justifyContent: 'center' },
  lines: { paddingHorizontal: 12, paddingVertical: 6 },
  measured: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0, pointerEvents: 'none' },
});
