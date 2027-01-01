import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Bot } from '@firstmatch/shared';

import { guideStep, isNewPlayer } from './first-run.ts';

const fresh: Bot = [{ join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' }];
const start = { id: 1, conditions: [{}], action: 'goToTurnip' };
const rule = (conditionCount: number, action: string | null) => ({
  id: 2,
  conditions: Array.from({ length: conditionCount }, () => ({})),
  action,
});

test('a player is new until a rival is beaten or the bot has changed', () => {
  assert.ok(isNewPlayer({ defeatedRivalIds: [], bot: fresh }, fresh));
  assert.ok(!isNewPlayer({ defeatedRivalIds: ['plodder'], bot: fresh }, fresh));
  assert.ok(!isNewPlayer({ defeatedRivalIds: [], bot: [...fresh, ...fresh] }, fresh));
  assert.ok(!isNewPlayer({ defeatedRivalIds: [], bot: [] }, fresh));
});

test('the walkthrough goes from one blank to the other, to Done, and ends', () => {
  assert.equal(guideStep([rule(0, null), start], null, 1), 'firstBlank');
  assert.equal(guideStep([rule(0, null), start], 2, 1), 'firstBlank');
  assert.equal(guideStep([rule(1, null), start], 2, 1), 'otherBlank');
  assert.equal(guideStep([rule(0, 'goHome'), start], null, 1), 'otherBlank');
  assert.equal(guideStep([rule(1, 'goHome'), start], 2, 1), 'done');
  assert.equal(guideStep([rule(1, 'goHome'), start], null, 1), 'over');
});

test('deleting the blank rule ends the walkthrough', () => {
  assert.equal(guideStep([start], null, 1), 'over');
});
