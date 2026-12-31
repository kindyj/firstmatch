import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judgeChallenge } from './gate.ts';
import type { Bot, Rule } from '../rules/index.ts';
import type { Standing } from './tournament.ts';

const rule: Rule = { join: 'and', conditions: [{ check: 'always' }], action: 'wait' };
const longBot: Bot = [rule, rule, rule];

/** Standings of ten bots, best first. The strongest loses to as many of the rest as asked. */
function standings(lossesOfStrongest: number, twoRulePlace: number): Standing[] {
  const names = Array.from({ length: 10 }, (_, index) => `Bot ${index + 1}`);
  return names.map((name, place) => ({
    name,
    bot: place + 1 === twoRulePlace ? [rule, rule] : longBot,
    winShare: 1 - place / 10,
    winShares: Object.fromEntries(
      names
        .filter((other) => other !== name)
        .map((other, index) => [other, place === 0 && index < lossesOfStrongest ? 0.4 : 0.6]),
    ),
  }));
}

test('a challenge with a beatable best bot and a low two-rule bot is accepted', () => {
  const verdict = judgeChallenge(standings(1, 6));
  assert.equal(verdict.isAccepted, true);
  assert.deepEqual(verdict.reasons, []);
  assert.equal(verdict.bestTwoRulePlace, 6);
});

test('a challenge where one bot beats nearly everything is rejected', () => {
  const verdict = judgeChallenge(standings(0, 6));
  assert.equal(verdict.isAccepted, false);
  assert.equal(verdict.strongestBeatenShare, 1);
  assert.match(verdict.reasons.join(), /beats/);
});

test('only strong bots count as opposition: beating the weak half proves nothing', () => {
  const field = standings(4, 6);
  assert.equal(judgeChallenge(field).strongestBeatenShare, 0);
});

test('a challenge where a two-rule bot finishes near the top is rejected', () => {
  const verdict = judgeChallenge(standings(1, 2));
  assert.equal(verdict.isAccepted, false);
  assert.match(verdict.reasons.join(), /two rules/);
});

test('the limits can be set', () => {
  const lax = { largestBeatenShare: 1, topShareClosedToTwoRules: 0.1 };
  assert.equal(judgeChallenge(standings(0, 2), lax).isAccepted, true);
});

test('a field too small to judge is refused', () => {
  assert.throws(() => judgeChallenge([]), /at least/);
});
