import type { BotFrame, Side } from '@firstmatch/shared';
import { StyleSheet, View } from 'react-native';

import { Piece } from '@/art';
import { useLook } from '@/theme';
import { Words } from '@/ui';

type Props = {
  side: Side;
  squareSize: number;
  state: BotFrame['state'];
  itemCount: number;
  /** In the top row the edge of the field would cut off a count that stands out above the bot. */
  isInTopRow?: boolean;
};

/** A bot in its square: lying down when knocked over, ringed when shielded, and what it carries. */
export function BotPiece({ side, squareSize, state, itemCount, isInTopRow = false }: Props) {
  const { field } = useLook();
  return (
    <View style={{ width: squareSize, height: squareSize }}>
      {state === 'shielded' && (
        <View
          style={[styles.shield, { borderRadius: squareSize / 2, borderColor: field.shield }]}
        />
      )}
      <View style={[styles.bot, state === 'stunned' && styles.stunned]}>
        <Piece name={side === 'left' ? 'mine' : 'rival'} size={squareSize * 0.92} />
      </View>
      {itemCount > 0 && <ItemCount side={side} count={itemCount} top={isInTopRow ? 0 : -5} />}
    </View>
  );
}

function ItemCount({ side, count, top }: { side: Side; count: number; top: number }) {
  const { field } = useLook();
  return (
    <View
      style={[styles.count, { top, backgroundColor: side === 'left' ? field.mine : field.rival }]}
    >
      <Words isBold isCentered size="small" allowFontScaling={false} style={styles.number}>
        {count}
      </Words>
    </View>
  );
}

const styles = StyleSheet.create({
  bot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stunned: { opacity: 0.55, transform: [{ rotate: '90deg' }] },
  shield: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderWidth: 2 },
  count: {
    position: 'absolute',
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    justifyContent: 'center',
  },
  number: { color: '#05060d', fontSize: 12, lineHeight: 15 },
});
