import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rivals } from '@firstmatch/shared';

import { addressNow, rulesAddress } from './addresses.ts';

const ids = rivals.map(({ id }) => id);

test('the rules are over a match against the next rival, and the last once all are beaten', () => {
  assert.equal(rulesAddress([]).params.rivalId, ids[0]);
  assert.equal(rulesAddress(ids.slice(0, 2)).params.rivalId, ids[2]);
  assert.equal(rulesAddress(ids).params.rivalId, ids.at(-1));
});

test('an old address leads to its rival, and one that names none to the next', () => {
  assert.equal(addressNow('mugger', []).params.rivalId, 'mugger');
  assert.equal(addressNow('friend', []).params.rivalId, 'friend');
  for (const unknown of [undefined, 'nobody', ['mugger']]) {
    assert.equal(addressNow(unknown, [ids[0] ?? '']).params.rivalId, ids[1]);
  }
});
