import { describeRule, SITE, type Bot } from '@firstmatch/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { nextRival } from '@/progress';
import { limitsOf, useGame } from '@/saved';
import { Button, Screen, Words } from '@/ui';

import { addRule, deleteRule, moveRule, replaceRule } from './edit-bot';
import { RuleEditor } from './rule-editor';
import { RuleLine } from './rule-line';

export const rulesMetadata = () => ({ title: `Your rules | ${SITE.name}` });

/** The player's bot, as a list of rules to change. */
export function RulesScreen() {
  return (
    <Screen title="Your rules" footer={<PlayFooter />}>
      <RuleList />
    </Screen>
  );
}

function PlayFooter() {
  const router = useRouter();
  const { game } = useGame();
  const rival = nextRival(game.defeatedRivalIds);
  const hasNoRules = game.bot.length === 0;
  if (rival === null) return <Button label="Your rivals" onPress={() => router.push('/home')} />;
  return (
    <Button
      kind="main"
      icon="play"
      label={hasNoRules ? 'Add a rule to play' : `Play ${rival.name}`}
      isDisabled={hasNoRules}
      onPress={() => router.push({ pathname: '/play/[rivalId]', params: { rivalId: rival.id } })}
    />
  );
}

/** The replay links here with the rule to change, counted from 1. */
function useOpenRule() {
  const { rule } = useLocalSearchParams<{ rule?: string }>();
  return useState<number | null>(rule === undefined ? null : Number(rule) - 1);
}

function RuleList() {
  const router = useRouter();
  const { game, update } = useGame();
  const [openIndex, setOpenIndex] = useOpenRule();
  const limits = limitsOf(game);
  const { bot } = game;
  const change = (changed: Bot) => update((current) => ({ ...current, bot: changed }));
  const rulesLeft = limits.maxRules - bot.length;

  return (
    <>
      <Words tone="quiet">
        Each turn your bot reads from the top and follows the first rule that fits.
      </Words>
      {bot.map((rule, index) => {
        const isOpen = index === openIndex;
        const sentence = describeRule(limits.vocabulary, rule);
        const toggle = () => setOpenIndex(isOpen ? null : index);
        if (!isOpen) {
          return (
            <Pressable
              key={index}
              role="button"
              aria-label={`Change rule ${index + 1}: ${sentence}`}
              onPress={toggle}
            >
              <RuleLine ruleNumber={index + 1} sentence={sentence} />
            </Pressable>
          );
        }
        return (
          <RuleLine key={index} ruleNumber={index + 1} sentence={sentence}>
            <RuleEditor
              rule={rule}
              limits={limits}
              isFirst={index === 0}
              isLast={index === bot.length - 1}
              onChange={(changed) => change(replaceRule(bot, index, changed))}
              onMove={(direction) => {
                change(moveRule(bot, index, direction));
                setOpenIndex(direction === 'up' ? index - 1 : index + 1);
              }}
              onDelete={() => {
                change(deleteRule(bot, index));
                setOpenIndex(null);
              }}
              onClose={toggle}
            />
          </RuleLine>
        );
      })}
      {rulesLeft > 0 ? (
        <Button
          label={`Add a rule, ${rulesLeft} left`}
          onPress={() => {
            const added = addRule(bot, limits);
            change(added.bot);
            setOpenIndex(added.ruleIndex);
          }}
        />
      ) : (
        <Words isCentered tone="quiet">
          {`A bot has at most ${limits.maxRules} rules.`}
        </Words>
      )}
      <Button label="Bot code: send or load a bot" onPress={() => router.push('/code')} />
    </>
  );
}
