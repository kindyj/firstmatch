import assert from 'node:assert/strict';
import { test } from 'node:test';

import { defaultDuelChallenge, replayMatch, rivals } from '@firstmatch/shared';

import { playPracticeSeries } from './play-series.ts';

const { settings } = defaultDuelChallenge;
const [plodder] = rivals;
const banker = rivals.at(-1);

test('a series can be replayed from what it kept, and the next one has other maps', () => {
  assert.ok(plodder && banker);
  const series = playPracticeSeries(settings, 0, banker.bot, plodder);
  const { matches } = series.outcome;
  const [match] = matches;
  assert.ok(match);
  assert.equal(matches.length, settings.mapCount);

  const bots = { bot: series.bot, rival: series.opponent.bot };
  const replay = replayMatch(settings, match.seed, bots);
  assert.equal(replay.frames.at(-1)?.bots.left.score, match.score);

  const next = playPracticeSeries(settings, 1, banker.bot, plodder);
  assert.notEqual(next.outcome.matches[0]?.seed, match.seed);
});
