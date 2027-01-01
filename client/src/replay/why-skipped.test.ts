import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  createRuleReader,
  defaultDuelChallenge,
  replayMatch,
  rivals,
  type Comparison,
  type Rule,
} from '@firstmatch/shared';

import { verdictOf } from './why-skipped.ts';

const { settings } = defaultDuelChallenge;
const when = (action: string, check: string, comparison?: Comparison, number?: number): Rule => ({
  join: 'and',
  conditions: [
    {
      check,
      ...(comparison !== undefined && { comparison }),
      ...(number !== undefined && { number }),
    },
  ],
  action,
});

function verdictsOn(turn: number, bot: readonly Rule[]) {
  const replay = replayMatch(settings, 3, { bot, rival: rivals[0]?.bot ?? [] });
  const readings = createRuleReader(settings, replay, bot)(turn);
  return bot.map((rule, index) => {
    const reading = readings[index];
    assert.ok(reading);
    const { words, found } = verdictOf(reading, rule, replay, turn, settings);
    return `${words} ${found}`.trim();
  });
}

test('each rule passed over says what the bot found', () => {
  const bot = [
    when('goHome', 'myBag', 'atLeast', 3),
    when('chaseRival', 'rival', 'atMost', 9),
    when('goHome', 'always'),
    when('chaseRival', 'always'),
    when('goHome', 'turnsLeft', 'lessThan', 15),
    when('goHome', 'myLead', 'atLeast', 1),
    when('goHome', 'bagsCompared', 'moreThan'),
    when('goToGold', 'always'),
    when('wait', 'always'),
    when('goHome', 'always'),
  ];
  assert.deepEqual(verdictsOn(1, bot), [
    'No held 0',
    'No at its home',
    'Fits, but at home',
    'Fits, but rival is home',
    `No ${settings.turnCount} left`,
    'No 0 points',
    'No the same',
    'Fits, but none there',
    'Fired',
    'Not read',
  ]);
});

test('no reason is left empty in matches against every rival', () => {
  for (const { bot } of rivals) {
    for (const rival of rivals) {
      const replay = replayMatch(settings, 11, { bot, rival: rival.bot });
      const readRules = createRuleReader(settings, replay, bot);
      for (let turn = 1; turn < replay.frames.length; turn++) {
        for (const [index, reading] of readRules(turn).entries()) {
          const rule = bot[index];
          if (rule === undefined) continue;
          const { kind, found } = verdictOf(reading, rule, replay, turn, settings);
          if (kind === 'doesNotFit' || kind === 'cannotBeDone') assert.notEqual(found, '');
        }
      }
    }
  }
});
