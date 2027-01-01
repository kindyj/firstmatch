import type { BotFrame, ItemKind, Side } from '@firstmatch/shared';
import { StyleSheet, View } from 'react-native';

import { Piece, PieceTile } from '@/art';
import { useLook } from '@/theme';
import { Words } from '@/ui';

/** The width of what stands on each side of the field. */
export const COLUMN_WIDTH = 42;
const LARGEST_BOX = 20;
/** What the picture, the score and the word under the boxes take. */
const OTHER_HEIGHT = 84;

type Props = {
  side: Side;
  bot: BotFrame;
  /** What the bot carried when it read its rules, which is before it moved. */
  bag: readonly ItemKind[];
  capacity: number;
  height: number;
};

/** One bot beside the field: its score and its bag, filled from the bottom. */
export function BotColumn({ side, bot, bag, capacity, height }: Props) {
  const { colors } = useLook();
  const piece = side === 'left' ? 'mine' : 'rival';
  const boxSize = Math.min(LARGEST_BOX, Math.floor((height - OTHER_HEIGHT) / capacity));
  return (
    <View aria-hidden style={[styles.column, { height }]}>
      <PieceTile name={piece} size={28} />
      <Words isBold size="heading" tone={piece} allowFontScaling={false}>
        {bot.score}
      </Words>
      <View style={styles.bag}>
        {Array.from({ length: capacity }, (_, index) => {
          const item = bag[capacity - 1 - index];
          return (
            <View
              key={index}
              style={[styles.box, { width: boxSize, height: boxSize, borderColor: colors.line }]}
            >
              {item !== undefined && <Piece name={item} size={boxSize - 3} />}
            </View>
          );
        })}
      </View>
      <Words size="tiny" tone="quiet" allowFontScaling={false}>
        bag
      </Words>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { width: COLUMN_WIDTH, alignItems: 'center', justifyContent: 'space-between' },
  bag: { flexShrink: 1 },
  box: { borderWidth: 1, alignItems: 'center', justifyContent: 'center', opacity: 0.9 },
});
