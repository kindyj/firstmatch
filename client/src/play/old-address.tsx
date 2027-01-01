import { Redirect, useLocalSearchParams } from 'expo-router';

import { useGame } from '@/saved';
import { Page } from '@/ui';

import { addressNow } from './addresses';

/** What `/rules` and `/replay` show, which were screens once: they lead to the screen of a rival. */
export function OldAddress() {
  return (
    <Page title="Play">
      <Onward />
    </Page>
  );
}

function Onward() {
  const { rival } = useLocalSearchParams();
  return <Redirect href={addressNow(rival, useGame().game.defeatedRivalIds)} />;
}
