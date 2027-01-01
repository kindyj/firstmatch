import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  createDuelVocabulary,
  defaultDuelChallenge,
  replayMatch,
  rivals,
  type Bot,
  type BotFrame,
  type DuelEvent,
  type Replay,
} from '@firstmatch/shared';

import { describeField, describeTurn, sentencesOf, type Told } from './describe-turn.ts';
import { markedTurnOf, type MarkReason } from './marked-turn.ts';

const { settings } = defaultDuelChallenge;
const vocabulary = createDuelVocabulary(settings);
const bot: Bot = [{ join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' }];
const still: BotFrame = {
  square: 0,
  bag: ['turnip', 'gold'],
  bagWeight: 2,
  score: 0,
  state: 'ready',
  firedRuleIndex: null,
  wasStunned: false,
};

type Turn = { left?: Partial<BotFrame>; events?: DuelEvent[]; reason?: MarkReason };

function tell({ left = {}, events = [], reason }: Turn, frameIndex = 1): string {
  const frameOf = (mine: BotFrame, happened: DuelEvent[]) => ({
    bots: { left: mine, right: still },
    turnips: [],
    gold: [],
    events: happened,
  });
  const replay: Replay = {
    kind: 'duel',
    seed: 1,
    fieldSizeSquares: 9,
    homes: { left: 64, right: 16 },
    rocks: [],
    frames: [frameOf(still, []), frameOf({ ...still, ...left }, events)],
  };
  const marked =
    reason === undefined
      ? { frameIndex: 99, reason: 'fellBehind' as const }
      : { frameIndex, reason };
  const ruleNumbers = [2];
  const told: Told = {
    replay,
    bot,
    rivalName: 'Magpie',
    vocabulary,
    settings,
    marked,
    ruleNumbers,
  };
  return describeTurn(frameIndex, told);
}

test('a quiet turn is told by the rule that fired, with its number on the screen', () => {
  assert.equal(tell({ left: { firedRuleIndex: 0 } }), 'Turn 1: rule 2, go to the nearest turnip');
});

test('a turn without a rule says why the bot stood still', () => {
  assert.equal(tell({}, 0), 'Turn 0: the match begins');
  assert.match(tell({}), /no rule can be followed, so your bot stands still$/);
  assert.match(tell({ left: { wasStunned: true } }), /knocked over, so your bot sits it out$/);
});

test('what happened is told from the side of the player, a spill with its points', () => {
  const told = (event: DuelEvent) => tell({ events: [event] });
  assert.equal(told({ kind: 'banked', side: 'left', points: 1 }), 'Turn 1: you bank 1');
  assert.equal(told({ kind: 'banked', side: 'right', points: 4 }), 'Turn 1: Magpie banks 4');
  assert.equal(
    told({ kind: 'knockedOver', side: 'left', spilledItemCount: 2 }),
    'Turn 1: you spill 2, worth 4 points',
  );
  assert.equal(
    told({ kind: 'knockedOver', side: 'right', spilledItemCount: 2 }),
    'Turn 1: Magpie spills 2, worth 4 points',
  );
});

test('the turn that decided the match says how', () => {
  const events: DuelEvent[] = [{ kind: 'banked', side: 'left', points: 8 }];
  assert.equal(tell({ events, reason: 'wentAhead' }), 'Turn 1: you bank 8 and lead for good');
  const both: DuelEvent[] = [
    { kind: 'banked', side: 'left', points: 2 },
    { kind: 'banked', side: 'right', points: 5 },
  ];
  assert.equal(
    tell({ events: both, reason: 'fellBehind' }),
    'Turn 1: you bank 2, and Magpie banks 5 and leads for good',
  );
  assert.equal(tell({ reason: 'leftInBag' }), 'Turn 1: the match ends with 2 still in your bag');
  assert.equal(tell({ reason: 'nobodyScored' }, 0), 'Turn 0: nobody scored in this match');
});

test('the field is told in words, for a person who does not see it', () => {
  const frame = {
    bots: {
      left: { ...still, score: 1 },
      right: { ...still, bag: [], score: 4, state: 'stunned' as const },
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

test('standing still on the turn that decided the match is told with how long it lasted', () => {
  assert.equal(tell({ reason: 'stoodStill' }), 'Turn 1: your bot has no rule to follow for 1 turn');
});

test('the sentence on a turn is short in matches against every rival', () => {
  const starting: Bot = [{ join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' }];
  for (const mine of [starting, ...rivals.map((rival) => rival.bot)]) {
    for (const rival of rivals) {
      for (let seed = 1; seed <= 10; seed++) {
        const replay = replayMatch(settings, seed, { bot: mine, rival: rival.bot });
        const marked = markedTurnOf(replay, settings);
        const ruleNumbers = mine.map((_, index) => index + 1);
        const rivalName = rival.name;
        const sentences = sentencesOf({
          replay,
          bot: mine,
          rivalName,
          vocabulary,
          settings,
          marked,
          ruleNumbers,
        });
        for (const sentence of sentences) assert.ok(sentence.length <= 80, sentence);
      }
    }
  }
});
