import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { defaultDuelChallenge, playSeries, replayMatch } from '../duel/index.ts';
import { rivals } from './rivals.ts';

const { settings } = defaultDuelChallenge;
const SERIES_SEED = 2026;
const MATCH_SEED = 7;

function botCalled(wanted: string) {
  const rival = rivals.find(({ name }) => name === wanted);
  assert.ok(rival, wanted);
  return rival.bot;
}

const bots = { bot: botCalled('Heckler'), rival: botCalled('Banker') };
const hashOf = (played: unknown) =>
  createHash('sha256').update(JSON.stringify(played)).digest('hex');

test('a saved seed still gives the same replay: a deliberate rule change must update this hash', () => {
  assert.equal(
    hashOf(replayMatch(settings, MATCH_SEED, bots)),
    '4519b83350b0d48b2496601bc98f543cda37516484c82166bc19c63e474f1285',
  );
});

test('a saved seed still gives the same series: a deliberate rule change must update this hash', () => {
  assert.equal(
    hashOf(playSeries(settings, SERIES_SEED, bots)),
    '1f413f0cdb8a8e627c51c655dc179bf1bd840a9bda50fe3e77b78943ce67e310',
  );
});
