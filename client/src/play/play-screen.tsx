import { SITE } from '@firstmatch/shared';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useGame } from '@/saved';
import { BackButton, Button, Page, Words } from '@/ui';

import { Duel } from './duel';
import { meetOpponent } from './opponent';

export const playMetadata = () => ({ title: `Play | ${SITE.name}` });

/** The one screen of a rival: its matches over the player's rules. */
export function PlayScreen() {
  const { rivalId } = useLocalSearchParams<{ rivalId: string }>();
  return (
    <Page title="Play">
      <Opening rivalId={rivalId} />
    </Page>
  );
}

/** Counts how often the screen came to the front. */
function useVisits(isInFront: boolean): number {
  const [visit, setVisit] = useState({ isInFront, count: 0 });
  if (visit.isInFront !== isInFront) {
    setVisit({ isInFront, count: isInFront ? visit.count + 1 : visit.count });
  }
  return visit.count;
}

function Opening({ rivalId }: { rivalId: string }) {
  const { game } = useGame();
  const isInFront = useIsFocused();
  const visits = useVisits(isInFront);
  const meeting = meetOpponent(rivalId, game);
  switch (meeting.kind) {
    case 'ready':
      // A key of its own for each rival and each visit, so that nothing unfinished is left, and a
      // bot taken from a code meanwhile is the one that plays.
      return (
        <Duel key={`${rivalId} ${visits}`} opponent={meeting.opponent} isInFront={isInFront} />
      );
    case 'locked':
      return (
        <NoDuel
          words={`${meeting.name} is not open yet. Beat ${meeting.nameBefore} first.`}
          address="/home"
          label="Your rivals"
        />
      );
    case 'noFriendBot':
      return (
        <NoDuel
          words="You have not loaded a friend's bot. Paste its code to play against it."
          address="/code"
          label="Load a friend's bot code"
        />
      );
    case 'unknown':
      return <NoDuel words="There is no such rival." address="/home" label="Your rivals" />;
  }
}

type NoDuelProps = { words: string; address: '/home' | '/code'; label: string };

/** Says why there is nobody to play here, and where to go instead. */
function NoDuel({ words, address, label }: NoDuelProps) {
  const router = useRouter();
  return (
    <View style={styles.none}>
      <BackButton />
      <Words>{words}</Words>
      <Button label={label} onPress={() => router.replace(address)} />
    </View>
  );
}

const styles = StyleSheet.create({
  none: { padding: 16, gap: 14 },
});
