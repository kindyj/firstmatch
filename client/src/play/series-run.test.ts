import assert from 'node:assert/strict';
import { test } from 'node:test';

import { defaultDuelChallenge, rivals, type Bot } from '@firstmatch/shared';

import { matchToWatch } from './match-to-watch.ts';
import { runSeries, showMatch } from './series-run.ts';

const settings = { ...defaultDuelChallenge.settings, mapCount: 7 };
const [opponent] = rivals;
assert.ok(opponent);
const weak: Bot = [{ join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' }];
const better: Bot = [
  {
    join: 'and',
    conditions: [{ check: 'myBag', comparison: 'atLeast', number: 3 }],
    action: 'goHome',
  },
  ...weak,
];
const run = (bot: Bot, mapsNumber: number, before: Parameters<typeof runSeries>[1] = null) =>
  runSeries(settings, before, bot, opponent, mapsNumber);
const seedsOf = ({ outcome }: ReturnType<typeof run>) => outcome.matches.map(({ seed }) => seed);

test('the first series puts the worst loss in front, with nothing to compare', () => {
  const first = run(weak, 0);
  assert.equal(first.previousWinCount, null);
  assert.equal(first.matchIndex, matchToWatch(first.outcome.matches)?.matchIndex);
});

test('after a change of rules the maps and the match are the same, and the wins compare', () => {
  const first = showMatch(run(weak, 0), 5);
  const second = run(better, 0, first);
  assert.deepEqual(seedsOf(second), seedsOf(first));
  assert.equal(second.matchIndex, 5);
  assert.equal(second.previousWinCount, first.outcome.winCount);
  assert.ok(second.outcome.winCount > first.outcome.winCount);
  assert.notEqual(second.showingNumber, first.showingNumber);
});

test('new maps are other maps, with nothing to compare', () => {
  const first = run(better, 0);
  const second = run(better, 1, first);
  assert.ok(seedsOf(second).every((seed) => !seedsOf(first).includes(seed)));
  assert.equal(second.previousWinCount, null);
  assert.equal(second.matchIndex, matchToWatch(second.outcome.matches)?.matchIndex);
});

test('a bot without a rule stands still and can be played', () => {
  const { outcome } = run([], 0);
  assert.equal(outcome.winCount, 0);
  assert.equal(outcome.bot.noRuleTurnCount + outcome.bot.stunnedTurnCount, outcome.turnCount);
});
