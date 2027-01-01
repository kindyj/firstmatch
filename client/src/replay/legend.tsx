import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { PieceTile } from '@/art';
import { practiceSettings } from '@/saved';
import { useLook } from '@/theme';
import { Words } from '@/ui';

import { BotPiece } from './bot-piece';
import { Diamond, EventMark } from './event-mark';

const BOT_SIZE = 34;
const pointsOf = (points: number) => (points === 1 ? '1 point' : `${points} points`);

/** Says what everything drawn in a replay stands for, with the very drawings the replay uses. */
export function Legend() {
  const { field } = useLook();
  const onField = [styles.square, { backgroundColor: field.ground }];
  return (
    <>
      <Words role="heading" size="heading">
        What you see
      </Words>
      <Entry words={`A turnip, worth ${pointsOf(practiceSettings.turnipPoints)}`}>
        <PieceTile name="turnip" size={26} />
      </Entry>
      <Entry words={`Gold, worth ${pointsOf(practiceSettings.goldPoints)}`}>
        <PieceTile name="gold" size={26} />
      </Entry>
      <Entry words="Your home, where your items score">
        <PieceTile name="myHome" size={26} />
      </Entry>
      <Entry words="The rival's home">
        <PieceTile name="rivalHome" size={26} />
      </Entry>
      <Entry words="A rock, which nobody can enter">
        <PieceTile name="rock" size={26} />
      </Entry>
      <Entry words="The number on a bot: how many items it carries">
        <View style={onField}>
          <BotPiece side="left" squareSize={BOT_SIZE} state="ready" itemCount={3} />
        </View>
      </Entry>
      <Entry words="Lying down: knocked over, and sitting out turns">
        <View style={onField}>
          <BotPiece side="left" squareSize={BOT_SIZE} state="stunned" itemCount={0} />
        </View>
      </Entry>
      <Entry words="A ring: for a few turns after that, no bot can knock the other over">
        <View style={onField}>
          <BotPiece side="left" squareSize={BOT_SIZE} state="shielded" itemCount={0} />
        </View>
      </Entry>
      <Entry words="The large diamond on the bar: the turn that decided the match">
        <Diamond size={18} />
      </Entry>
      <Entry words="Small diamonds: when you dropped the most, or the rival brought the most home">
        <Diamond size={10} />
      </Entry>
      <Entry words="The boxes beside the field: what each bot carried when it read its rules">
        <PieceTile name="turnip" size={16} />
      </Entry>
      <Entry words="High marks on the bar: items brought home, by you and by the rival">
        <EventMark kind="banked" side="left" />
        <EventMark kind="banked" side="right" />
      </Entry>
      <Entry words="Low marks on the bar: you, or the rival, knocked over">
        <EventMark kind="knockedOver" side="left" />
        <EventMark kind="knockedOver" side="right" />
      </Entry>
    </>
  );
}

function Entry({ words, children }: { words: string; children: ReactNode }) {
  return (
    <View style={styles.entry}>
      <View aria-hidden style={styles.drawing}>
        {children}
      </View>
      <Words size="small" tone="quiet" style={styles.words}>
        {words}
      </Words>
    </View>
  );
}

const styles = StyleSheet.create({
  entry: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  drawing: {
    width: 42,
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  square: { padding: 4, borderRadius: 4 },
  words: { flex: 1 },
});
