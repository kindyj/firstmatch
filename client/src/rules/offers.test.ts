import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  checksUnlockedBy,
  defaultDuelChallenge,
  describeCheck,
  duelLimits,
  rivals,
} from '@firstmatch/shared';

import { setCheck } from './draft.ts';
import { actionOffers, checkOffers, lockedOffers } from './offers.ts';

const { settings } = defaultDuelChallenge;
const whole = duelLimits(settings);
const blank = { id: 1, join: 'and', conditions: [], action: null } as const;

test('every check is either on offer or locked, with the rival that unlocks it', () => {
  for (let beaten = 0; beaten <= rivals.length; beaten++) {
    const ids = rivals.slice(0, beaten).map(({ id }) => id);
    const unlocked = duelLimits(settings, checksUnlockedBy(ids));
    const offered = checkOffers(blank, 0, unlocked.vocabulary).map(({ label }) => label);
    const locked = lockedOffers(unlocked, whole);
    const all = [...offered, ...locked.flatMap(({ label }) => label.split(', '))];
    const known = Object.keys(whole.vocabulary.checks);
    assert.deepEqual(
      all.toSorted(),
      known.map((check) => describeCheck(whole.vocabulary, check)).toSorted(),
    );
    assert.equal(locked[0]?.rivalName, rivals.slice(beaten).find((r) => r.unlocks.length)?.name);
  }
});

test('no two checks on offer are called the same, and none promises a comparison or a number', () => {
  const near = setCheck(blank, 0, 'nearestGold', whole.vocabulary);
  const labels = checkOffers(near, 0, whole.vocabulary).map(({ label }) => label);
  assert.equal(new Set(labels).size, labels.length);
  for (const label of labels) assert.doesNotMatch(label, /\d|within|holds|than/, label);
});

test('every action is on offer', () => {
  assert.equal(actionOffers(whole.vocabulary).length, Object.keys(whole.vocabulary.actions).length);
});
