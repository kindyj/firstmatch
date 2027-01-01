import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Bot } from '@firstmatch/shared';

import { guideStep, isNewPlayer } from './first-run.ts';

const fresh: Bot = [{ join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' }];
const blank = (conditionCount: number, action: string | null) => ({
  conditions: Array.from({ length: conditionCount }, () => ({})),
  action,
});
const first = blank(1, 'goToTurnip');

test('a player is new until a rival is beaten or the bot has changed', () => {
  assert.ok(isNewPlayer({ defeatedRivalIds: [], bot: fresh }, fresh));
  assert.ok(!isNewPlayer({ defeatedRivalIds: ['plodder'], bot: fresh }, fresh));
  assert.ok(!isNewPlayer({ defeatedRivalIds: [], bot: [...fresh, ...fresh] }, fresh));
  assert.ok(!isNewPlayer({ defeatedRivalIds: [], bot: [] }, fresh));
});

test('the walkthrough goes from one blank to the other, to Done, and ends', () => {
  assert.equal(guideStep([blank(0, null), first], null, true), 'firstBlank');
  assert.equal(guideStep([blank(0, null), first], 2, true), 'firstBlank');
  assert.equal(guideStep([blank(1, null), first], 2, true), 'otherBlank');
  assert.equal(guideStep([blank(0, 'goHome'), first], null, true), 'otherBlank');
  assert.equal(guideStep([blank(1, 'goHome'), first], 2, false), 'done');
  assert.equal(guideStep([blank(1, 'goHome'), first], null, false), 'over');
});

test('a second blank, after the first rule is written, does not bring the walkthrough back', () => {
  assert.equal(guideStep([blank(1, 'goHome'), blank(0, null), first], null, false), 'over');
  assert.notEqual(guideStep([blank(1, 'goHome'), blank(0, null), first], 3, false), 'firstBlank');
});

test('deleting the blank rule ends the walkthrough', () => {
  assert.equal(guideStep([first], null, true), 'over');
});
