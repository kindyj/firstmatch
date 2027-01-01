import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Rule } from '../rules/index.ts';
import { rivals } from '../rivals/index.ts';
import { defaultDuelChallenge } from './default-challenge.ts';
import { createRuleReader } from './read-rules.ts';
import { replayMatch } from './series.ts';

const { settings } = defaultDuelChallenge;
const rule = (action: string, ...conditions: Rule['conditions'][number][]): Rule => ({
  join: 'and',
  conditions: conditions.length > 0 ? conditions : [{ check: 'always' }],
  action,
});

/** Every check and every action of a duel, so that all of them are worked out from frames. */
const thorough = [
  rule('chaseRival', { check: 'rivalLead', comparison: 'atLeast', number: 12 }),
  rule('goHome', { check: 'turnsLeft', comparison: 'lessThan', number: 15 }),
  rule(
    'runFromRival',
    { check: 'rival', comparison: 'atMost', number: 2 },
    { check: 'bagsCompared', comparison: 'moreThan' },
  ),
  {
    ...rule(
      'goHome',
      { check: 'myBag', comparison: 'atLeast', number: 4 },
      { check: 'myLead', comparison: 'atLeast', number: 20 },
    ),
    join: 'or' as const,
  },
  rule('goToGold', { check: 'nearestGold', comparison: 'atMost', number: 5 }),
  rule('chaseRival', { check: 'rivalBag', comparison: 'atLeast', number: 3 }),
  rule('goToTurnip', { check: 'nearestTurnip', comparison: 'atMost', number: 6 }),
  rule('goToCenter', { check: 'myHome', comparison: 'atMost', number: 9 }),
];

test('the rules read from a replay name the rule the engine followed, on every turn', () => {
  let turnCount = 0;
  for (const bot of [thorough, ...rivals.map((rival) => rival.bot)]) {
    for (const [index, rival] of rivals.entries()) {
      for (let seed = 1; seed <= 6; seed++) {
        const replay = replayMatch(settings, seed * 100 + index, { bot, rival: rival.bot });
        const readRules = createRuleReader(settings, replay, bot);
        for (let turn = 1; turn < replay.frames.length; turn++) {
          const fired = readRules(turn).findIndex(({ kind }) => kind === 'fired');
          const engine = replay.frames[turn]?.bots.left.firedRuleIndex ?? -1;
          assert.equal(fired, engine, `seed ${seed}, ${rival.name}, turn ${turn}`);
          turnCount++;
        }
      }
    }
  }
  assert.equal(turnCount, 9 * 8 * 6 * settings.turnCount);
});

test('a rule passed over says what did not hold, and those below the one that fired are not read', () => {
  const bot = [
    rule('goHome', { check: 'myBag', comparison: 'atLeast', number: 3 }),
    rule('goHome'),
    rule('goToTurnip'),
    rule('wait'),
  ];
  const replay = replayMatch(settings, 1, { bot, rival: bot });
  assert.deepEqual(createRuleReader(settings, replay, bot)(1), [
    { kind: 'doesNotFit', condition: bot[0]?.conditions[0], reading: 0 },
    { kind: 'cannotBeDone' },
    { kind: 'fired' },
    { kind: 'notRead' },
  ]);
});

test('no rule is read before the first turn', () => {
  const bot = [rule('wait')];
  const replay = replayMatch(settings, 1, { bot, rival: bot });
  assert.deepEqual(createRuleReader(settings, replay, bot)(0), [{ kind: 'notRead' }]);
});
