import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rivals } from '@firstmatch/shared';

import { FRIEND_ID, meetOpponent } from './opponent.ts';

const friendBot = rivals[1]?.bot ?? null;
const start = { defeatedRivalIds: [], friendBot: null };

test('an open rival, and a bot from a code, can be played', () => {
  const met = meetOpponent('plodder', start);
  assert.equal(met.kind === 'ready' && met.opponent.name, 'Plodder');
  const friend = meetOpponent(FRIEND_ID, { ...start, friendBot });
  assert.equal(friend.kind === 'ready' && friend.opponent.bot, friendBot);
});

test('a rival that cannot be played is told by the reason', () => {
  assert.deepEqual(meetOpponent('nibbler', start), {
    kind: 'locked',
    name: 'Nibbler',
    nameBefore: 'Plodder',
  });
  assert.deepEqual(meetOpponent('nobody', { ...start, friendBot }), { kind: 'unknown' });
  assert.deepEqual(meetOpponent(FRIEND_ID, start), { kind: 'noFriendBot' });
});

test('no built-in rival has the id of a friend', () => {
  assert.ok(rivals.every(({ id }) => id !== FRIEND_ID));
});
