import { SITE } from '@firstmatch/shared';
import { Pressable, StyleSheet, View } from 'react-native';

import { Drawing, pieceSets, type PieceName } from '@/art';
import { themeIds, useGame, type ThemeId } from '@/saved';
import { themes, useLook } from '@/theme';
import { Choice, Screen, Words } from '@/ui';

export const settingsMetadata = () => ({ title: `Settings | ${SITE.name}` });

const SHOWN: readonly PieceName[] = ['mine', 'rival', 'turnip', 'gold', 'rock'];

export function SettingsScreen() {
  return (
    <Screen title="Settings">
      <Choices />
    </Screen>
  );
}

function Choices() {
  const { game, update } = useGame();
  return (
    <>
      <Words role="heading" size="heading">
        Theme
      </Words>
      <View role="radiogroup" aria-label="Theme" style={styles.themes}>
        {themeIds.map((themeId) => (
          <ThemeCard
            key={themeId}
            themeId={themeId}
            isChosen={themeId === game.themeId}
            onChoose={() => update((current) => ({ ...current, themeId }))}
          />
        ))}
      </View>
      <Words role="heading" size="heading">
        Light or dark
      </Words>
      <Choice
        label="Light or dark"
        options={[
          { id: 'dark', label: 'Dark' },
          { id: 'light', label: 'Light' },
        ]}
        chosen={game.lighting}
        onChoose={(lighting) => update((current) => ({ ...current, lighting }))}
      />
    </>
  );
}

type ThemeCardProps = { themeId: ThemeId; isChosen: boolean; onChoose: () => void };

/** A theme in its own colors, whichever one is chosen now. */
function ThemeCard({ themeId, isChosen, onChoose }: ThemeCardProps) {
  const { colors } = useLook();
  const { name, description, field, shape } = themes[themeId];
  return (
    <Pressable
      role="radio"
      aria-checked={isChosen}
      aria-label={`${name}: ${description}`}
      onPress={onChoose}
      style={[
        styles.card,
        {
          borderRadius: shape.cornerRadius,
          borderColor: isChosen ? colors.highlight : colors.line,
          borderWidth: isChosen ? 4 : 1,
          padding: isChosen ? 11 : 14,
          backgroundColor: colors.raised,
        },
      ]}
    >
      <View style={[styles.pieces, { backgroundColor: field.ground, borderColor: field.frame }]}>
        {SHOWN.map((piece) => (
          <Drawing key={piece} picture={pieceSets[themeId][piece]} size={40} />
        ))}
      </View>
      <Words isBold>{isChosen ? `${name}, chosen` : name}</Words>
      <Words size="small" tone="quiet">
        {description}
      </Words>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  themes: { gap: 12 },
  card: { gap: 4 },
  pieces: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderWidth: 2,
    paddingVertical: 12,
    marginBottom: 6,
  },
});
