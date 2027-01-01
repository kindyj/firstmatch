import { describeCheck, describeRule, encodeBot, SITE, type Bot } from '@firstmatch/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Platform, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { FRIEND_ID, rulesAddress } from '@/play';
import { RuleLine } from '@/rules';
import { limitsOf, useGame, wholeLimits } from '@/saved';
import { useLook } from '@/theme';
import { Button, Screen, Words } from '@/ui';

import { readCode, type CodeReading } from './read-code';

export const codeMetadata = () => ({ title: `Bot code | ${SITE.name}` });

const { vocabulary } = wholeLimits;

export function CodeScreen() {
  return (
    <Screen title="Bot code">
      <OwnCode />
      <LoadCode />
    </Screen>
  );
}

function OwnCode() {
  const { colors, shape, font } = useLook();
  const { bot } = useGame().game;
  const [problem, setProblem] = useState<string | null>(null);
  if (bot.length === 0) return <Words>Your bot has no rules yet, so it has no code.</Words>;

  const code = encodeBot(vocabulary, bot);
  const share = () =>
    Share.share({ message: code }).then(
      () => setProblem(null),
      () => setProblem('The code could not be shared. Select it and copy it instead.'),
    );
  return (
    <>
      <Words>This code is your bot. Send it to a friend, and they can play against it.</Words>
      <Text
        selectable
        style={[
          styles.code,
          {
            color: colors.text,
            fontFamily: font,
            backgroundColor: colors.raised,
            borderColor: colors.line,
            borderRadius: Math.min(shape.cornerRadius, 12),
          },
        ]}
      >
        {code}
      </Text>
      {Platform.OS === 'web' ? (
        <Words size="small" tone="quiet">
          Select the code to copy it.
        </Words>
      ) : (
        <Button label="Share or copy the code" onPress={share} />
      )}
      {problem !== null && <Words tone="danger">{problem}</Words>}
    </>
  );
}

function LoadCode() {
  const { colors, shape, font, lighting } = useLook();
  const { game } = useGame();
  const [text, setText] = useState('');
  const readingOf = (code: string) =>
    code.trim() === '' ? null : readCode(code, limitsOf(game), wholeLimits);
  const reading = readingOf(text);
  const read = (code: string) => {
    setText(code);
    // A whole code needs no more typing, and the keyboard would stand over what to do with it.
    const kind = readingOf(code)?.kind;
    if (kind === 'usable' || kind === 'locked') Keyboard.dismiss();
  };
  return (
    <>
      <Words role="heading" size="heading">
        Load a code
      </Words>
      <TextInput
        aria-label="Paste a bot code"
        placeholder="Paste a bot code"
        placeholderTextColor={colors.quiet}
        value={text}
        onChangeText={read}
        multiline
        autoCapitalize="characters"
        autoCorrect={false}
        spellCheck={false}
        keyboardAppearance={lighting}
        style={[
          styles.code,
          styles.input,
          {
            color: colors.text,
            fontFamily: font,
            backgroundColor: colors.ground,
            borderColor: colors.line,
            borderRadius: Math.min(shape.cornerRadius, 12),
          },
        ]}
      />
      {reading !== null && <Reading reading={reading} />}
    </>
  );
}

function Reading({ reading }: { reading: CodeReading }) {
  const router = useRouter();
  const { game, update } = useGame();
  if (reading.kind === 'refused') {
    return (
      <Words role="status" tone="danger">
        This is not a bot code. Copy the whole code and paste it again.
      </Words>
    );
  }
  const { bot } = reading;
  const useAsMine = () => {
    update((current) => ({ ...current, bot }));
    router.dismissTo(rulesAddress(game.defeatedRivalIds));
  };
  const playAgainst = () => {
    update((current) => ({ ...current, friendBot: bot }));
    router.push({ pathname: '/play/[rivalId]', params: { rivalId: FRIEND_ID } });
  };
  return (
    <View style={styles.reading}>
      {reading.kind === 'locked' && (
        <Words tone="danger">
          {`You can play against it, and not use it as yours yet. It checks what you have not unlocked: ${reading.lockedChecks.map((check) => describeCheck(vocabulary, check)).join('; ')}.`}
        </Words>
      )}
      <Button kind="main" icon="play" label="Play against it" onPress={playAgainst} />
      {reading.kind === 'usable' && (
        <Button label="Replace my rules with these" onPress={useAsMine} />
      )}
      <Words role="status">This bot has these rules:</Words>
      <Rules bot={bot} />
    </View>
  );
}

function Rules({ bot }: { bot: Bot }) {
  return bot.map((rule, index) => (
    <RuleLine key={index} ruleNumber={index + 1} sentence={describeRule(vocabulary, rule)} />
  ));
}

const styles = StyleSheet.create({
  code: { borderWidth: 1, padding: 12, fontSize: 16, lineHeight: 24 },
  input: { minHeight: 76, textAlignVertical: 'top' },
  reading: { gap: 12 },
});
