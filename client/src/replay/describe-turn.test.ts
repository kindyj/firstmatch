import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  createDuelVocabulary,
  defaultDuelChallenge,
  type BotFrame,
  type Bot,
} from '@firstmatch/shared';

import { describeEvent, describeField, describeTurn } from './describe-turn.ts';

const vocabulary = createDuelVocabulary(defaultDuelChallenge.settings);
const bot: Bot = [{ join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' }];
const still: BotFrame = {
  square: 0,
  bag: [],
  bagWeight: 0,
  score: 0,
  state: 'ready',
  firedRuleIndex: null,
  wasStunned: false,
};

test('a turn is told by the rule that fired', () => {
  assert.deepEqual(describeTurn({ ...still, firedRuleIndex: 0 }, 4, bot, vocabulary), {
    ruleNumber: 1,
    words: 'Always go to the nearest turnip',
  });
});

test('a turn without a rule says why the bot stood still', () => {
  assert.deepEqual(describeTurn(still, 0, bot, vocabulary).words, 'The match begins');
  assert.match(describeTurn(still, 4, bot, vocabulary).words, /^No rule can be followed/);
  assert.match(
    describeTurn({ ...still, wasStunned: true }, 4, bot, vocabulary).words,
    /^Knocked over/,
  );
  assert.equal(describeTurn(still, 4, bot, vocabulary).ruleNumber, null);
});

test('what happened is told from the side of the player', () => {
  const told = (event: Parameters<typeof describeEvent>[0]) => describeEvent(event, 'Magpie');
  assert.equal(told({ kind: 'banked', side: 'left', points: 1 }), 'You bank 1 point');
  assert.equal(told({ kind: 'banked', side: 'right', points: 4 }), 'Magpie banks 4 points');
  assert.equal(
    told({ kind: 'knockedOver', side: 'left', spilledItemCount: 3 }),
    'You are knocked over and spill 3',
  );
  assert.equal(
    told({ kind: 'knockedOver', side: 'right', spilledItemCount: 1 }),
    'Magpie is knocked over and spills 1',
  );
});

test('the field is told in words, for a person who does not see it', () => {
  const frame = {
    bots: {
      left: { ...still, score: 1, bag: ['turnip', 'gold'] as const },
      right: { ...still, score: 4, state: 'stunned' as const },
    },
    turnips: [3, 4],
    gold: [7],
    events: [],
  };
  assert.equal(
    describeField(frame, 'Magpie'),
    'You have 1 point and carry 2. Magpie has 4 points, carries 0 and is knocked over. On the field: 2 turnips, 1 gold.',
  );
});
