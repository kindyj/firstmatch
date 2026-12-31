import assert from 'node:assert/strict';
import { test } from 'node:test';

import { defaultDuelChallenge, replayMatch, rivals, type Bot } from '@firstmatch/shared';

import { matchToOpen, replayAddress } from './match-address.ts';
import { FRIEND_ID, type Opponent } from './opponent.ts';
import { playPracticeSeries } from './play-series.ts';

const { settings } = defaultDuelChallenge;
const [plodder, nibbler] = rivals;
assert.ok(plodder && nibbler);
const always: Bot = [{ join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' }];

const play = (seriesCount: number, bot: Bot, opponent: Opponent) =>
  playPracticeSeries(settings, seriesCount, bot, opponent);

test('every match of a report opens as that match, whatever was played after it', () => {
  const earlier = play(0, nibbler.bot, plodder);
  const later = play(1, always, nibbler);
  for (const series of [earlier, later]) {
    for (const [index, { score, rivalScore }] of series.outcome.matches.entries()) {
      const opened = matchToOpen(replayAddress(series, index).params);
      assert.ok(opened);
      assert.equal(opened.matchNumber, index + 1);
      assert.equal(opened.opponent.name, series.opponent.name);
      assert.deepEqual(opened.bot, series.bot);
      const bots = { bot: opened.bot, rival: opened.opponent.bot };
      const last = replayMatch(settings, opened.seed, bots).frames.at(-1)?.bots;
      assert.deepEqual([last?.left.score, last?.right.score], [score, rivalScore]);
    }
  }
});

test("a match against a friend's bot carries that bot, so loading another changes nothing", () => {
  const friend = { id: FRIEND_ID, name: 'Friend', bot: nibbler.bot };
  const opened = matchToOpen(replayAddress(play(0, always, friend), 0).params);
  assert.deepEqual(opened?.opponent, friend);
});

test('an address that names no match opens none', () => {
  const { params } = replayAddress(play(0, always, plodder), 0);
  for (const wrong of [
    {},
    { match: '3' },
    { ...params, match: '0' },
    { ...params, match: '22' },
    { ...params, match: 'x' },
    { ...params, seed: '-1' },
    { ...params, seed: '1.5' },
    { ...params, seed: '' },
    { ...params, bot: 'nonsense' },
    { ...params, rival: 'nobody' },
    { ...params, rival: FRIEND_ID },
    { ...params, rival: FRIEND_ID, rivalBot: 'nonsense' },
    { ...params, bot: [params.bot, params.bot] },
  ]) {
    assert.equal(matchToOpen(wrong), null, JSON.stringify(wrong));
  }
});
