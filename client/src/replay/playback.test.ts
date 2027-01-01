import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  advance,
  frameAt,
  frameDurationMs,
  nextSpeed,
  pause,
  pressedFrame,
  restPlayback,
  seek,
  startPlayback,
  togglePlaying,
  turnDurationMs,
} from './playback.ts';

const course = { lastFrameIndex: 5, markedFrameIndex: 3 };

test('a match lasts 30 seconds at the normal speed, however many turns it has', () => {
  assert.equal(turnDurationMs(120, 1) * 120, 30_000);
  assert.equal(turnDurationMs(600, 1) * 600, 30_000);
  assert.equal(turnDurationMs(120, 2), 125);
});

test('it plays every turn once, goes back to the marked one and rests', () => {
  const seen = [];
  let playback = startPlayback(1);
  while (playback.isPlaying) {
    seen.push(playback.frameIndex);
    playback = advance(playback, course);
  }
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(playback, restPlayback(1, course));
  assert.equal(playback.frameIndex, course.markedFrameIndex);
});

test('it slows down before the marked turn and holds on it, sooner over at a higher speed', () => {
  const long = { lastFrameIndex: 120, markedFrameIndex: 60 };
  const at = (frameIndex: number, speed: 1 | 2 = 1) =>
    frameDurationMs({ ...startPlayback(speed), frameIndex }, long);
  assert.deepEqual(
    [57, 58, 59, 60, 61].map((index) => at(index)),
    [250, 500, 500, 2000, 250],
  );
  assert.equal(at(60, 2), 1000);
});

test('playing again after the rest, or from the last turn, starts over', () => {
  assert.deepEqual(togglePlaying(restPlayback(2, course), course), startPlayback(2));
  const atEnd = seek(startPlayback(1), 5, course);
  assert.deepEqual(togglePlaying(atEnd, course), startPlayback(1));
});

test('playing again from a turn a person picked goes on from there', () => {
  const picked = seek(restPlayback(1, course), 2, course);
  assert.deepEqual(togglePlaying(picked, course), { ...picked, isPlaying: true });
});

test('pausing what is at rest changes nothing', () => {
  const rest = restPlayback(1, course);
  assert.equal(pause(rest), rest);
  assert.equal(pause(startPlayback(1)).isPlaying, false);
});

test('going to a frame pauses there, within the match', () => {
  assert.equal(seek(startPlayback(1), 3, course).isPlaying, false);
  assert.equal(seek(startPlayback(1), 3, course).frameIndex, 3);
  assert.equal(seek(startPlayback(1), 9, course).frameIndex, 5);
  assert.equal(seek(startPlayback(1), -1, course).frameIndex, 0);
});

test('a place on the scrub bar is a frame', () => {
  assert.equal(frameAt(0, 300, 120), 0);
  assert.equal(frameAt(150, 300, 120), 60);
  assert.equal(frameAt(999, 300, 120), 120);
  assert.equal(frameAt(-5, 300, 120), 0);
  assert.equal(frameAt(5, 0, 120), 0);
});

test('a press beside a marked moment means that moment', () => {
  assert.equal(pressedFrame(150, 300, 120, [57, 62]), 62);
  assert.equal(pressedFrame(150, 300, 120, [50, 80]), 60);
  assert.equal(pressedFrame(150, 300, 120, []), 60);
});

test('the speeds come round', () => {
  assert.equal(nextSpeed(1), 2);
  assert.equal(nextSpeed(nextSpeed(nextSpeed(nextSpeed(1)))), 1);
});
