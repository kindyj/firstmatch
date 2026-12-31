import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testingSettings } from '../duel/testing-settings.ts';
import { duelLimits } from '../duel/index.ts';
import { createRandom } from '../random/index.ts';
import { type Bot, checkBot } from '../rules/index.ts';
import { createBotMaker } from './bot-maker.ts';

const limits = duelLimits(testingSettings);

test('every bot made, changed or crossed is legal', () => {
  const maker = createBotMaker(limits, createRandom(1));
  let bots: Bot[] = Array.from({ length: 30 }, () => maker.invent());
  for (let generation = 0; generation < 60; generation++) {
    bots = bots.map((bot, index) =>
      index % 3 === 0 ? maker.cross(bot, bots[index + 1] ?? bot) : maker.change(bot),
    );
    for (const bot of bots) assert.deepEqual(checkBot(bot, limits), { isAccepted: true, bot });
  }
});

test('a maker reaches every check and every action', () => {
  const maker = createBotMaker(limits, createRandom(2));
  const rules = Array.from({ length: 300 }, () => maker.invent()).flat();
  const checks = new Set(rules.flatMap((rule) => rule.conditions.map(({ check }) => check)));
  const actions = new Set(rules.map(({ action }) => action));
  assert.deepEqual(checks, new Set(Object.keys(limits.vocabulary.checks)));
  assert.deepEqual(actions, new Set(Object.keys(limits.vocabulary.actions)));
});

test('a changed bot differs from the one it came from, which is left alone', () => {
  const maker = createBotMaker(limits, createRandom(3));
  const bot = maker.invent();
  const before = structuredClone(bot);
  const changes = Array.from({ length: 50 }, () => JSON.stringify(maker.change(bot)));
  assert.deepEqual(bot, before);
  assert.ok(changes.filter((changed) => changed !== JSON.stringify(bot)).length > 40);
});

test('with room for one rule and one condition, bots have just those', () => {
  const maker = createBotMaker(
    { ...limits, maxRules: 1, maxConditionsPerRule: 1 },
    createRandom(4),
  );
  for (let count = 0; count < 100; count++) {
    const bot = maker.cross(maker.change(maker.invent()), maker.invent());
    assert.equal(bot.length, 1);
    assert.equal(bot[0]?.conditions.length, 1);
  }
});
