import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Bot } from '../rules/index.ts';
import { recordMatch } from './match.ts';
import { createDuelMap } from './map.ts';
import { matchSeeds, playSeries } from './series.ts';
import { testingSettings as settings } from './testing-settings.ts';

const hauler: Bot = [
  {
    join: 'and',
    conditions: [{ check: 'myBag', comparison: 'atLeast', number: 3 }],
    action: 'goHome',
  },
  { join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' },
  { join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' },
];
const sleeper: Bot = [{ join: 'and', conditions: [{ check: 'always' }], action: 'wait' }];

test('a series plays each of its maps once and adds up the outcomes', () => {
  const series = playSeries(settings, 77, { bot: hauler, rival: sleeper });
  assert.equal(series.matches.length, settings.mapCount);
  assert.deepEqual([series.winCount, series.lossCount, series.tieCount], [5, 0, 0]);
  const reversed = playSeries(settings, 77, { bot: sleeper, rival: hauler });
  assert.deepEqual([reversed.winCount, reversed.lossCount, reversed.tieCount], [0, 5, 0]);
  const even = playSeries(settings, 77, { bot: sleeper, rival: sleeper });
  assert.deepEqual([even.winCount, even.lossCount, even.tieCount], [0, 0, 5]);
});

test('a series says how often each rule fired, and one that never could says none', () => {
  const { bot, turnCount } = playSeries(settings, 77, { bot: hauler, rival: sleeper });
  assert.equal(turnCount, settings.mapCount * settings.turnCount);
  assert.equal(bot.ruleFireCounts.length, 3);
  assert.ok((bot.ruleFireCounts[0] ?? 0) > 0);
  assert.equal(bot.ruleFireCounts[2], 0);
  const ruledTurnCount = bot.ruleFireCounts.reduce((sum, fireCount) => sum + fireCount, 0);
  assert.equal(ruledTurnCount + bot.noRuleTurnCount + bot.stunnedTurnCount, turnCount);
});

test('a match of a series can be replayed from its seed', () => {
  const series = playSeries(settings, 5, { bot: hauler, rival: sleeper });
  for (const { seed, score, rivalScore } of series.matches) {
    const map = createDuelMap(settings, seed);
    const { outcome } = recordMatch(settings, map, { left: hauler, right: sleeper });
    assert.deepEqual(outcome.score, { left: score, right: rivalScore });
  }
});

test('the same seed gives the same series, and another seed gives other maps', () => {
  const bots = { bot: hauler, rival: hauler };
  assert.deepEqual(playSeries(settings, 5, bots), playSeries(settings, 5, bots));
  assert.notDeepEqual(matchSeeds(settings, 5), matchSeeds(settings, 6));
});
