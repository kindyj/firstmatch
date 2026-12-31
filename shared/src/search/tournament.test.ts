import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSeriesMaps } from '../duel/index.ts';
import { testingSettings as settings } from '../duel/testing-settings.ts';
import type { Bot, Rule } from '../rules/index.ts';
import { playTournament, withoutIdleRules } from './tournament.ts';

const always = (action: string): Rule => ({
  join: 'and',
  conditions: [{ check: 'always' }],
  action,
});
const homeWith = (number: number): Rule => ({
  join: 'and',
  conditions: [{ check: 'myBag', comparison: 'atLeast', number }],
  action: 'goHome',
});
const sleeper: Bot = [always('wait')];
const hoarder: Bot = [always('goToTurnip')];
const hauler: Bot = [homeWith(3), always('goToTurnip')];
const maps = createSeriesMaps(settings, 1);

test('a tournament ranks its contenders from the most won to the least', () => {
  const standings = playTournament(settings, maps, [
    { name: 'Sleeper', bot: sleeper },
    { name: 'Hauler', bot: hauler },
    { name: 'Hoarder', bot: hoarder },
  ]);
  assert.equal(standings[0]?.name, 'Hauler');
  assert.equal(standings[0]?.winShare, 1);
  assert.deepEqual(standings[0]?.winShares, { Sleeper: 1, Hoarder: 1 });
});

test('a win share counts a tie as half, and two shares of one pairing add up to 1', () => {
  const standings = playTournament(settings, maps, [
    { name: 'Sleeper', bot: sleeper },
    { name: 'Another sleeper', bot: sleeper },
    { name: 'Hauler', bot: hauler },
  ]);
  for (const standing of standings) {
    for (const [name, winShare] of Object.entries(standing.winShares)) {
      const other = standings.find((candidate) => candidate.name === name);
      assert.equal(winShare + (other?.winShares[standing.name] ?? 0), 1);
    }
  }
  assert.equal(standings.find(({ name }) => name === 'Sleeper')?.winShares['Another sleeper'], 0.5);
});

test('two contenders with one name are refused', () => {
  const twins = [
    { name: 'Twin', bot: sleeper },
    { name: 'Twin', bot: hauler },
  ];
  assert.throws(() => playTournament(settings, maps, twins), /Twin/);
});

test('rules that never fire are dropped, and at least one rule stays', () => {
  const padded: Bot = [homeWith(3), always('goToTurnip'), always('goHome'), always('goToTurnip')];
  const trimmed = withoutIdleRules(settings, maps, padded, [sleeper]);
  assert.deepEqual(trimmed.slice(0, 2), hauler);
  assert.ok(trimmed.length < padded.length);
  const idle: Bot = [always('goToCenter')];
  const bare = { ...settings, fieldSizeSquares: 11 };
  assert.equal(withoutIdleRules(bare, maps, idle, [sleeper]).length, 1);
});
