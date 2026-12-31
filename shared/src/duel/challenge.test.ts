import assert from 'node:assert/strict';
import { test } from 'node:test';
import { duelChallengeSchema, type DuelSettings } from './challenge.ts';
import { testingSettings } from './testing-settings.ts';

const isLegal = (changes: Partial<DuelSettings> & Record<string, unknown>) =>
  duelChallengeSchema.safeParse({
    kind: 'duel',
    name: 'Test',
    description: '',
    settings: { ...testingSettings, ...changes },
  }).success;

test('a challenge with sensible settings is accepted', () => {
  assert.equal(isLegal({}), true);
  assert.equal(isLegal({ fieldSizeSquares: 15, turnCount: 200, maxRules: 12 }), true);
});

test('settings a match could not be played with are refused', () => {
  assert.equal(isLegal({ fieldSizeSquares: 10 }), false, 'no center');
  assert.equal(isLegal({ fieldSizeSquares: 7, rockPairCount: 10 }), false, 'too many rocks');
  assert.equal(isLegal({ fieldSizeSquares: 7, turnipPairCount: 20 }), false, 'too many items');
  assert.equal(isLegal({ goldWeight: 6 }), false, 'gold never fits the bag');
  assert.equal(isLegal({ turnCount: 60.5 }), false, 'a fraction');
  assert.equal(isLegal({ weather: 'rain' }), false, 'an unknown setting');
});
