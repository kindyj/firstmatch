import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultDuelChallenge, duelLimits, playSeries } from '../duel/index.ts';
import { type Bot, checkBot } from '../rules/index.ts';
import { checksUnlockedBy, rivals, startingChecks } from './rivals.ts';

const { settings } = defaultDuelChallenge;
const SERIES_SEEDS = [1, 2, 3, 4, 5];

/** Series won, out of one for each seed. */
function seriesWonBy(bot: Bot, rival: Bot): number {
  return SERIES_SEEDS.filter((seed) => {
    const { winCount, lossCount } = playSeries(settings, seed, { bot, rival });
    return winCount > lossCount;
  }).length;
}

test('each rival uses only what a player has unlocked on reaching it', () => {
  for (const [index, { name, bot }] of rivals.entries()) {
    const defeatedIds = rivals.slice(0, index).map(({ id }) => id);
    const verdict = checkBot(bot, duelLimits(settings, checksUnlockedBy(defeatedIds)));
    assert.deepEqual(verdict, { isAccepted: true, bot }, name);
  }
});

test('beating every rival unlocks every check, and each is unlocked once', () => {
  const unlocked = [...startingChecks, ...rivals.flatMap(({ unlocks }) => unlocks)];
  assert.equal(new Set(unlocked).size, unlocked.length);
  assert.deepEqual(
    new Set(checksUnlockedBy(rivals.map(({ id }) => id))),
    new Set(Object.keys(duelLimits(settings).vocabulary.checks)),
  );
});

test('a new player starts with a few checks, and an unknown rival unlocks nothing', () => {
  assert.deepEqual(checksUnlockedBy([]), startingChecks);
  assert.ok(startingChecks.length <= 4);
  assert.deepEqual(checksUnlockedBy(['nobody']), startingChecks);
});

test('the first three rivals lose to a short, obvious bot made of what a player starts with', () => {
  const obvious: Bot = [
    {
      join: 'and',
      conditions: [{ check: 'myBag', comparison: 'atLeast', number: 3 }],
      action: 'goHome',
    },
    {
      join: 'and',
      conditions: [{ check: 'nearestGold', comparison: 'atMost', number: 4 }],
      action: 'goToGold',
    },
    { join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' },
  ];
  assert.equal(checkBot(obvious, duelLimits(settings, startingChecks)).isAccepted, true);
  for (const { name, bot } of rivals.slice(0, 3)) {
    assert.equal(seriesWonBy(obvious, bot), SERIES_SEEDS.length, name);
  }
});

test('no rival beats all the others', () => {
  for (const { id, name, bot } of rivals) {
    const others = rivals.filter((other) => other.id !== id);
    const losses = others.filter((other) => seriesWonBy(bot, other.bot) < SERIES_SEEDS.length / 2);
    assert.ok(losses.length > 0, `${name} beats every other rival`);
  }
});

test('the last three rivals are each stronger than the first three', () => {
  for (const { name, bot } of rivals.slice(-3)) {
    for (const early of rivals.slice(0, 3)) {
      assert.equal(seriesWonBy(bot, early.bot), SERIES_SEEDS.length, `${name} and ${early.name}`);
    }
  }
});

test('ids and names are unique', () => {
  assert.equal(new Set(rivals.map(({ id }) => id)).size, rivals.length);
  assert.equal(new Set(rivals.map(({ name }) => name)).size, rivals.length);
});

test('the last three rivals go round in a ring, so no one plan beats them all', () => {
  const botOf = (id: string) => rivals.find((rival) => rival.id === id)?.bot ?? [];
  const ring = [
    ['heckler', 'hoarder'],
    ['hoarder', 'banker'],
    ['banker', 'heckler'],
  ] as const;
  for (const [winner, loser] of ring) {
    assert.ok(seriesWonBy(botOf(winner), botOf(loser)) >= 3, `${winner} and ${loser}`);
  }
});
