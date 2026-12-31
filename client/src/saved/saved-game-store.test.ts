import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createSavedGameStore } from './saved-game-store.ts';
import { freshGame, writeSavedGame, type SavedGame } from './saved-game.ts';

/** A device's file that lives in memory, and can be made to refuse. */
function createMemoryFile(saved: string | null = null) {
  const file = {
    saved,
    aside: null as string | null,
    refuses: '',
    read: () => {
      if (file.refuses === 'read') throw new Error('It cannot be read');
      return file.saved;
    },
    write: (text: string) => {
      if (file.refuses === 'write') throw new Error('The device is full');
      file.saved = text;
    },
    setAside: (text: string) => {
      if (file.refuses === 'setAside') throw new Error('The device is full');
      file.aside = text;
    },
  };
  return file;
}

const useWorkbench = (game: SavedGame): SavedGame => ({ ...game, themeId: 'workbench' });

test('a change is written, and is there when the app opens again', () => {
  const file = createMemoryFile();
  const store = createSavedGameStore(file);
  assert.deepEqual(store.get(), { game: null, isUnsaved: false });
  store.load();
  assert.deepEqual(store.get(), { game: freshGame, isUnsaved: false });
  store.update(useWorkbench);

  const again = createSavedGameStore(file);
  again.load();
  assert.equal(again.get().game?.themeId, 'workbench');
});

test('who listens is told of every change until it stops listening', () => {
  const store = createSavedGameStore(createMemoryFile());
  let toldCount = 0;
  const stop = store.subscribe(() => toldCount++);
  store.load();
  store.update(useWorkbench);
  assert.equal(toldCount, 2);
  stop();
  store.update(useWorkbench);
  assert.equal(toldCount, 2);
});

test('nothing changes before the device was read', () => {
  const file = createMemoryFile('kept');
  const store = createSavedGameStore(file);
  store.update(useWorkbench);
  assert.equal(store.get().game, null);
  assert.equal(file.saved, 'kept');
});

test('text that cannot be read whole is set aside before it is written over', () => {
  const broken = '{"version":1,"bot":"bro';
  const file = createMemoryFile(broken);
  const store = createSavedGameStore(file);
  store.load();
  assert.equal(file.aside, broken);
  store.update(useWorkbench);
  assert.equal(file.saved, writeSavedGame(useWorkbench(freshGame)));
  assert.equal(file.aside, broken);
});

test('what could be read is not set aside', () => {
  const file = createMemoryFile(writeSavedGame(freshGame));
  createSavedGameStore(file).load();
  assert.equal(file.aside, null);
});

test('when the file cannot be read or set aside, it is never written over, and the app says so', () => {
  for (const refuses of ['read', 'setAside']) {
    const file = createMemoryFile('{');
    file.refuses = refuses;
    const store = createSavedGameStore(file);
    store.load();
    store.update(useWorkbench);
    assert.equal(store.get().game?.themeId, 'workbench');
    assert.ok(store.get().isUnsaved, refuses);
    assert.equal(file.saved, '{');
  }
});

test('a write that fails is told, until one succeeds', () => {
  const file = createMemoryFile();
  const store = createSavedGameStore(file);
  store.load();
  file.refuses = 'write';
  store.update(useWorkbench);
  assert.ok(store.get().isUnsaved);
  file.refuses = '';
  store.update((game) => ({ ...game, seriesCount: 1 }));
  assert.ok(!store.get().isUnsaved);
});
