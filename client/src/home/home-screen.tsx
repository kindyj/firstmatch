import { describeCheck, rivals, SITE, type Rival } from '@firstmatch/shared';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Piece } from '@/art';
import { FRIEND_ID, rulesAddress } from '@/play';
import { isRivalOpen, nextRival } from '@/progress';
import { useGame, wholeLimits } from '@/saved';
import { useLook } from '@/theme';
import { Button, Card, Screen, Words } from '@/ui';

export function homeMetadata() {
  return { title: SITE.name };
}

/** The app's first screen: the player's bot, and the rivals in the order they are met. */
export function HomeScreen() {
  return (
    <Screen isFirst title={SITE.name}>
      <OwnBot />
      <Rivals />
      <Links />
    </Screen>
  );
}

function OwnBot() {
  const router = useRouter();
  const { bot, defeatedRivalIds } = useGame().game;
  return (
    <Card>
      <View style={styles.row}>
        <Piece name="mine" size={56} />
        <View style={styles.words}>
          <Words size="heading">Your bot</Words>
          <Words tone="quiet">{bot.length === 1 ? '1 rule' : `${bot.length} rules`}</Words>
        </View>
      </View>
      <Button
        label="Change your rules"
        onPress={() => router.push(rulesAddress(defeatedRivalIds))}
      />
    </Card>
  );
}

function Rivals() {
  const { game } = useGame();
  const { defeatedRivalIds } = game;
  const next = nextRival(defeatedRivalIds);
  return (
    <>
      <View style={styles.heading}>
        <Words role="heading" size="heading">
          Rivals
        </Words>
        <Words tone="quiet">{`${defeatedRivalIds.length} of ${rivals.length} beaten`}</Words>
      </View>
      {next === null && <Words>You beat them all.</Words>}
      {rivals.map((rival, index) => (
        <RivalRow
          key={rival.id}
          rival={rival}
          rivalNumber={index + 1}
          isBeaten={defeatedRivalIds.includes(rival.id)}
          isOpen={isRivalOpen(defeatedRivalIds, rival.id)}
        />
      ))}
    </>
  );
}

type RivalRowProps = { rival: Rival; rivalNumber: number; isBeaten: boolean; isOpen: boolean };

function RivalRow({ rival, rivalNumber, isBeaten, isOpen }: RivalRowProps) {
  const router = useRouter();
  const { colors, shape } = useLook();
  const isNext = isOpen && !isBeaten;
  const standing = isBeaten ? 'Beaten' : isOpen ? 'Next' : 'Locked';
  const tone = isNext ? 'on_highlight' : 'text';
  const quietTone = isNext ? 'on_highlight' : 'quiet';
  const unlocks = rival.unlocks.map((check) => describeCheck(wholeLimits.vocabulary, check));
  return (
    <Pressable
      role="button"
      aria-label={`${rival.name}, ${standing}`}
      aria-disabled={!isOpen}
      disabled={!isOpen}
      onPress={() => router.push({ pathname: '/play/[rivalId]', params: { rivalId: rival.id } })}
      style={[
        styles.rival,
        {
          borderColor: isNext ? colors.highlight : colors.line,
          borderWidth: Math.max(shape.borderWidth, 1),
          borderRadius: Math.min(shape.cornerRadius, 16),
          backgroundColor: isNext ? colors.highlight : isOpen ? colors.raised : 'transparent',
        },
      ]}
    >
      <Words size="heading" tone={tone} style={styles.number}>
        {rivalNumber}
      </Words>
      <View style={styles.words}>
        <Words isBold tone={tone}>
          {rival.name}
        </Words>
        {!isBeaten && unlocks.length > 0 && (
          <Words size="small" tone={quietTone}>
            {`Unlocks: ${unlocks.join('; ')}`}
          </Words>
        )}
      </View>
      <Words isBold size="small" tone={tone}>
        {standing}
      </Words>
      <Icon
        name={isBeaten ? 'check' : isOpen ? 'play' : 'lock'}
        color={isNext ? colors.on_highlight : colors.text}
        size={18}
      />
    </Pressable>
  );
}

function Links() {
  const router = useRouter();
  const { friendBot } = useGame().game;
  return (
    <>
      {friendBot !== null && (
        <Button
          label="Play your friend's bot"
          onPress={() =>
            router.push({ pathname: '/play/[rivalId]', params: { rivalId: FRIEND_ID } })
          }
        />
      )}
      <Button label="Load a friend's bot code" onPress={() => router.push('/code')} />
      <Button label="How it works" onPress={() => router.push('/how-it-works')} />
      <Button label="Settings" onPress={() => router.push('/settings')} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  words: { flex: 1 },
  heading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  rival: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 60,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  number: { minWidth: 20 },
});
