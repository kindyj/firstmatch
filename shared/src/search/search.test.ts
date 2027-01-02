import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type DuelChallenge, duelLimits } from '../duel/index.ts';
import { testingSettings } from '../duel/testing-settings.ts';
import { type Bot, checkBot } from '../rules/index.ts';
import { searchChallenge, type SearchBudget } from './search.ts';

const challenge: DuelChallenge = {
  kind: 'duel',
  name: 'Small',
  description: '',
  settings: {
    ...testingSettings,
    fieldSizeSquares: 9,
    turnCount: 40,
    mapCount: 5,
    rockPairCount: 2,
  },
};
const budget: SearchBudget = {
  islandCount: 2,
  generationCount: 10,
  populationSize: 20,
  mapsPerSeries: 2,
  finalistsPerIsland: 3,
  finalMapCount: 9,
  spreadCount: 6,
};
const sleeper: Bot = [{ join: 'and', conditions: [{ check: 'always' }], action: 'wait' }];
const plodder: Bot = [
  {
    join: 'and',
    conditions: [{ check: 'myBag', comparison: 'atLeast', number: 5 }],
    action: 'goHome',
  },
  { join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' },
];
const pool = [
  { name: 'Sleeper', bot: sleeper },
  { name: 'Plodder', bot: plodder },
];
const report = searchChallenge(challenge, { pool, budget, seed: 1 });

test('the same seed gives the same report, as plain data', () => {
  assert.deepEqual(searchChallenge(challenge, { pool, budget, seed: 1 }), report);
  assert.deepEqual(JSON.parse(JSON.stringify(report)), report);
});

test('the strongest bot found leads the standings and beats the pool', () => {
  assert.deepEqual(report.strongest, report.standings[0]);
  for (const { name } of pool) assert.ok((report.strongest.winShares[name] ?? 0) > 0.5, name);
});

test('every bot in the report is legal in the challenge', () => {
  const limits = duelLimits(challenge.settings);
  for (const { bot } of [...report.standings, ...report.spread]) {
    assert.equal(checkBot(bot, limits).isAccepted, true);
  }
});

test('the pool and the best two-rule bots stand in the final ranking', () => {
  const names = report.standings.map(({ name }) => name);
  for (const { name } of pool) assert.ok(names.includes(name));
  const twoRuleBots = report.standings.filter(({ name }) => name.startsWith('Two-rule'));
  assert.ok(twoRuleBots.length > 0);
  for (const { bot } of twoRuleBots) assert.ok(bot.length <= 2);
});

test('the spread runs from weak to strong, with no bot in it twice', () => {
  const { spread } = report;
  assert.equal(spread.length, budget.spreadCount);
  const winShares = spread.map(({ winShare }) => winShare);
  assert.deepEqual(
    winShares,
    [...winShares].sort((a, b) => a - b),
  );
  assert.ok((winShares.at(-1) ?? 0) - (winShares[0] ?? 0) > 0.3, winShares.join(' '));
  assert.equal(new Set(spread.map(({ bot }) => JSON.stringify(bot))).size, spread.length);
});

test('a pool bot the challenge does not allow is left out, and the report says so', () => {
  const heavy: Bot = [
    {
      join: 'and',
      conditions: [{ check: 'myBag', comparison: 'atLeast', number: 9 }],
      action: 'goHome',
    },
  ];
  const withHeavy = [...pool, { name: 'Heavy', bot: heavy }];
  const found = searchChallenge(challenge, { pool: withHeavy, budget, seed: 1 });
  assert.deepEqual(found.refusedPoolNames, ['Heavy']);
  assert.ok(!found.standings.some(({ name }) => name === 'Heavy'));
});
