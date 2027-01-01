import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, PieceTile } from '@/art';
import { useLook } from '@/theme';
import { THUMB, Words } from '@/ui';

import type { LockedChecks, Offer } from './offers';

type Props = {
  label: string;
  offers: readonly Offer[];
  chosen: string | null;
  onChoose: (id: string) => void;
};

/** A list to choose one thing from, each beside what it looks like on the field. */
export function OfferList({ label, offers, chosen, onChoose }: Props) {
  const { colors } = useLook();
  return (
    <View role="radiogroup" aria-label={label}>
      {offers.map(({ id, label: words, pieces }) => {
        const isChosen = id === chosen;
        return (
          <Pressable
            key={id}
            role="radio"
            aria-checked={isChosen}
            onPress={() => onChoose(id)}
            style={[styles.offer, isChosen && { backgroundColor: colors.highlight }]}
          >
            <View style={styles.pieces}>
              {pieces.map((name) => (
                <PieceTile key={name} name={name} size={22} />
              ))}
            </View>
            <Words isBold tone={isChosen ? 'on_highlight' : 'text'} style={styles.words}>
              {words}
            </Words>
          </Pressable>
        );
      })}
    </View>
  );
}

/** What cannot be chosen yet, and the rival to beat for it. */
export function LockedList({ locked }: { locked: readonly LockedChecks[] }) {
  const { colors } = useLook();
  if (locked.length === 0) return null;
  return (
    <View style={[styles.locked, { borderTopColor: colors.line }]}>
      {locked.map(({ label, rivalName }) => (
        <View
          key={rivalName}
          accessible
          aria-label={`Locked: ${label}. Beat ${rivalName}.`}
          style={styles.lock}
        >
          <View style={styles.pieces}>
            <Icon name="lock" color={colors.quiet} size={14} />
          </View>
          <Words size="small" tone="quiet" style={styles.words}>
            {label}
          </Words>
          <Words isBold size="small" tone="quiet">
            {`beat ${rivalName}`}
          </Words>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  offer: {
    minHeight: THUMB,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pieces: { width: 64, flexDirection: 'row', justifyContent: 'center', gap: 2 },
  words: { flex: 1 },
  locked: { borderTopWidth: 1, paddingTop: 6 },
  lock: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
  },
});
