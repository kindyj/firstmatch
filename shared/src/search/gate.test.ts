import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judgeChallenge } from './gate.ts';
import type { Bot, Rule } from '../rules/index.ts';
import type { Standing } from './tournament.ts';

const rule: Rule = { join: 'and', conditions: [{ check: 'always' }], action: 'wait' };
const longBot: Bot = [rule, rule, rule];

type Shape = { readonly botCount?: number; readonly shareWhenLost?: number };

/** Standings, best first. The strongest loses to as many of the rest as asked. */
function standings(
  lossesOfStrongest: number,
  twoRulePlace: number,
  { botCount = 10, shareWhenLost = 0.4 }: Shape = {},
): Standing[] {
  const names = Array.from({ length: botCount }, (_, index) => `Bot ${index + 1}`);
  return names.map((name, place) => ({
    name,
    bot: place + 1 === twoRulePlace ? [rule, rule] : longBot,
    winShare: 1 - place / botCount,
    winShares: Object.fromEntries(
      names
        .filter((other) => other !== name)
        .map((other, index) => [
          other,
          place === 0 && index < lossesOfStrongest ? shareWhenLost : 0.6,
        ]),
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
  assert.equal(judgeChallenge(standings(4, 6)).strongestBeatenShare, 0);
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

test('too few bots to judge are refused', () => {
  assert.throws(() => judgeChallenge([]), /at least/);
});

test('by default the strongest bot may beat 90% of the other strong bots and no more', () => {
  // Of 202 bots, the strongest is held against the 100 next best.
  const beating = (count: number) => judgeChallenge(standings(100 - count, 150, { botCount: 202 }));
  assert.equal(beating(90).strongestBeatenShare, 0.9);
  assert.equal(beating(90).isAccepted, true);
  assert.equal(beating(91).isAccepted, false);
});

test('by default the top quarter is closed to bots of at most two rules', () => {
  const placed = (place: number) => judgeChallenge(standings(50, place, { botCount: 100 }));
  assert.equal(placed(25).isAccepted, false);
  assert.equal(placed(26).isAccepted, true);
});

test('to beat a bot is to win more than half against it, and half is not enough', () => {
  const winning = (shareWhenLost: number) => judgeChallenge(standings(4, 6, { shareWhenLost }));
  assert.equal(winning(0.5).strongestBeatenShare, 0);
  assert.equal(winning(0.501).strongestBeatenShare, 1);
});
