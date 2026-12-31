import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rivals } from '@firstmatch/shared';

import { findOpponent, FRIEND_ID } from './opponent.ts';

const friendBot = rivals[1]?.bot ?? null;

test('an opponent is a built-in rival, or the bot from a code once there is one', () => {
  assert.equal(findOpponent('plodder', null)?.name, 'Plodder');
  assert.equal(findOpponent('nobody', friendBot), null);
  assert.equal(findOpponent(FRIEND_ID, null), null);
  assert.equal(findOpponent(FRIEND_ID, friendBot)?.bot, friendBot);
});

test('no built-in rival has the id of a friend', () => {
  assert.ok(rivals.every(({ id }) => id !== FRIEND_ID));
});
