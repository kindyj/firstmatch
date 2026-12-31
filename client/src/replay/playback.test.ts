import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  advance,
  frameAt,
  nextSpeed,
  seek,
  startPlayback,
  togglePlaying,
  turnDurationMs,
} from './playback.ts';

test('a match lasts 30 seconds at the normal speed, however many turns it has', () => {
  assert.equal(turnDurationMs(120, 1) * 120, 30_000);
  assert.equal(turnDurationMs(600, 1) * 600, 30_000);
  assert.equal(turnDurationMs(120, 2), 125);
});

test('it plays from the start and stops at the last frame', () => {
  let playback = startPlayback;
  assert.deepEqual([playback.frameIndex, playback.isPlaying], [0, true]);
  playback = advance(playback, 2);
  assert.deepEqual([playback.frameIndex, playback.isPlaying], [1, true]);
  playback = advance(playback, 2);
  assert.deepEqual([playback.frameIndex, playback.isPlaying], [2, false]);
  assert.deepEqual(advance(playback, 2), playback);
});

test('playing again from the last frame starts over', () => {
  const ended = { ...startPlayback, frameIndex: 5, isPlaying: false };
  assert.deepEqual(togglePlaying(ended, 5), { ...ended, frameIndex: 0, isPlaying: true });
  const paused = { ...startPlayback, frameIndex: 3, isPlaying: false };
  assert.deepEqual(togglePlaying(paused, 5), { ...paused, isPlaying: true });
});

test('going to a frame pauses there, within the match', () => {
  assert.deepEqual(seek(startPlayback, 3, 5), {
    ...startPlayback,
    frameIndex: 3,
    isPlaying: false,
  });
  assert.equal(seek(startPlayback, 9, 5).frameIndex, 5);
  assert.equal(seek(startPlayback, -1, 5).frameIndex, 0);
});

test('a place on the scrub bar is a frame', () => {
  assert.equal(frameAt(0, 300, 120), 0);
  assert.equal(frameAt(150, 300, 120), 60);
  assert.equal(frameAt(300, 300, 120), 120);
  assert.equal(frameAt(999, 300, 120), 120);
  assert.equal(frameAt(-5, 300, 120), 0);
  assert.equal(frameAt(5, 0, 120), 0);
});

test('the speeds come round', () => {
  assert.equal(nextSpeed(1), 2);
  assert.equal(nextSpeed(nextSpeed(nextSpeed(nextSpeed(1)))), 1);
});
