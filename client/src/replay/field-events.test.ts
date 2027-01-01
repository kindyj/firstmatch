import assert from 'node:assert/strict';
import { test } from 'node:test';

import { defaultDuelChallenge, replayMatch, rivals } from '@firstmatch/shared';

import { landedSquares, trailOf } from './field-events.ts';

const { settings } = defaultDuelChallenge;
const botCalled = (name: string) => rivals.find((rival) => rival.name === name)?.bot ?? [];
const replays = [1, 2, 3, 4, 5, 6].map((seed) =>
  replayMatch(settings, seed, { bot: botCalled('Hoarder'), rival: botCalled('Heckler') }),
);

test('no more items land than were spilled, and only when a bot is knocked over', () => {
  let spillCount = 0;
  for (const replay of replays) {
    for (const [frameIndex, { events }] of replay.frames.entries()) {
      const landed = landedSquares(replay, frameIndex);
      const spill = events.find((event) => event.kind === 'knockedOver');
      if (spill?.kind !== 'knockedOver') {
        assert.deepEqual(landed, []);
        continue;
      }
      spillCount++;
      assert.ok(landed.length <= spill.spilledItemCount);
    }
  }
  assert.ok(spillCount > 0);
});

test('a trail starts where the bot is and goes back a few squares, each beside the last', () => {
  const [replay] = replays;
  assert.ok(replay);
  const size = settings.fieldSizeSquares;
  for (let frameIndex = 0; frameIndex < replay.frames.length; frameIndex++) {
    const trail = trailOf(replay, frameIndex, 'left');
    assert.equal(trail[0], replay.frames[frameIndex]?.bots.left.square);
    assert.ok(trail.length <= 6);
    for (const [index, square] of trail.slice(1).entries()) {
      assert.ok([1, size].includes(Math.abs(square - (trail[index] ?? 0))));
    }
  }
});
