import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rivals, type Bot } from '@firstmatch/shared';

import { freshGame, limitsOf, readSavedGame, writeSavedGame } from './saved-game.ts';

const bankAtThree: Bot = [
  {
    join: 'and',
    conditions: [{ check: 'myBag', comparison: 'atLeast', number: 3 }],
    action: 'goHome',
  },
  { join: 'and', conditions: [{ check: 'always' }], action: 'goToTurnip' },
];

test('what was saved is read back the same', () => {
  const game = {
    ...freshGame,
    bot: bankAtThree,
    defeatedRivalIds: ['plodder', 'nibbler'],
    seriesCount: 4,
    themeId: 'workbench' as const,
    lighting: 'light' as const,
    friendBot: rivals[3]?.bot ?? null,
  };
  assert.deepEqual(readSavedGame(writeSavedGame(game)), game);
});

test('nothing saved, and anything that is not a saved game, is a fresh start', () => {
  for (const text of [null, '', '{', 'null', '[]', '7', '{"version":99}', '{"bot":[]}']) {
    assert.deepEqual(readSavedGame(text), freshGame, String(text));
  }
});

test('a bot that is no longer legal is replaced, and the progress stays', () => {
  const locked = [
    { join: 'and', conditions: [{ check: 'turnsLeft', comparison: 'lessThan', number: 15 }] },
  ];
  for (const bot of [locked, 'bot', [{ join: 'and', conditions: [], action: 'fly' }]]) {
    const saved = JSON.parse(writeSavedGame({ ...freshGame, defeatedRivalIds: ['plodder'] }));
    const game = readSavedGame(JSON.stringify({ ...saved, bot }));
    assert.deepEqual(game.bot, freshGame.bot);
    assert.deepEqual(game.defeatedRivalIds, ['plodder']);
  }
});

test('a part that an older version did not save costs nothing else', () => {
  const saved = { version: 1, defeatedRivalIds: ['plodder'] };
  assert.deepEqual(readSavedGame(JSON.stringify(saved)), {
    ...freshGame,
    defeatedRivalIds: ['plodder'],
  });
});

test('a bot without rules is kept, as the player left it', () => {
  assert.deepEqual(readSavedGame(writeSavedGame({ ...freshGame, bot: [] })).bot, []);
});

test('a rival that does not exist is not counted as beaten', () => {
  const saved = JSON.parse(writeSavedGame(freshGame));
  const game = readSavedGame(JSON.stringify({ ...saved, defeatedRivalIds: ['nobody'] }));
  assert.deepEqual(game.defeatedRivalIds, []);
});

test('the limits offer only the checks unlocked so far', () => {
  assert.deepEqual(Object.keys(limitsOf(freshGame).vocabulary.checks), [
    'always',
    'myBag',
    'nearestGold',
  ]);
  const later = limitsOf({ ...freshGame, defeatedRivalIds: ['plodder'] });
  assert.ok('nearestTurnip' in later.vocabulary.checks);
});

test('the bot of a fresh start is legal', () => {
  assert.deepEqual(readSavedGame(writeSavedGame(freshGame)), freshGame);
});
