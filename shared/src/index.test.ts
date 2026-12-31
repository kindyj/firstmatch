import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as shared from './index.ts';
import type {
  Bot,
  BotLimits,
  BotTally,
  BotVerdict,
  DuelChallenge,
  DuelSettings,
  GateVerdict,
  Replay,
  Rival,
  SearchReport,
  SeriesOutcome,
  Vocabulary,
} from './index.ts';

test('a client can go from a pasted code to a replay with the public names alone', () => {
  const challenge: DuelChallenge = shared.duelChallengeSchema.parse(shared.defaultDuelChallenge);
  const settings: DuelSettings = challenge.settings;
  const limits: BotLimits = shared.duelLimits(settings);
  const vocabulary: Vocabulary = shared.createDuelVocabulary(settings);
  const [first, second] = shared.rivals;
  assert.ok(first && second);
  const rival: Rival = second;

  const verdict: BotVerdict = shared.decodeBot(shared.encodeBot(vocabulary, first.bot), limits);
  assert.ok(verdict.isAccepted);
  const bot: Bot = verdict.bot;
  assert.deepEqual(shared.checkBot(bot, limits), verdict);
  assert.match(
    shared.describeRule(vocabulary, bot[0] ?? { join: 'and', conditions: [], action: '' }),
    /^If /,
  );

  const series: SeriesOutcome = shared.playSeries(settings, 1, { bot, rival: rival.bot });
  const tally: BotTally = series.bot;
  assert.equal(tally.ruleFireCounts.length, bot.length);
  const [match] = series.matches;
  assert.ok(match);
  const replay: Replay = shared.replayMatch(settings, match.seed, { bot, rival: rival.bot });
  assert.equal(replay.frames.at(-1)?.bots.left.score, match.score);
});

test('a server can search a challenge and judge it with the public names alone', () => {
  const report: SearchReport = shared.searchChallenge(shared.defaultDuelChallenge, {
    pool: shared.rivals,
    budget: {
      islandCount: 1,
      generationCount: 1,
      populationSize: 4,
      mapsPerSeries: 1,
      finalistsPerIsland: 1,
      finalMapCount: 1,
      spreadCount: 1,
    },
    seed: 1,
  });
  const verdict: GateVerdict = shared.judgeChallenge(report.standings, shared.defaultGateLimits);
  assert.equal(verdict.contenderCount, report.standings.length);
});

test('what the app had before the engine is still there', () => {
  assert.ok(shared.errorReplySchema);
  assert.ok(shared.healthReplySchema);
  assert.ok(shared.SITE);
});
