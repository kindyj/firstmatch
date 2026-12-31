import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createSafeFile, type Folder } from './safe-file.ts';

class Killed extends Error {}

/** A folder in memory that stops, as an app does when it is killed, after a number of steps. */
function createFolder(files: Map<string, string>, stepsLeft = Number.POSITIVE_INFINITY): Folder {
  const step = () => {
    if (stepsLeft-- <= 0) throw new Killed();
  };
  return {
    read: (name) => files.get(name) ?? null,
    write: (name, text) => {
      step();
      files.set(name, text.slice(0, 1));
      step();
      files.set(name, text);
    },
    // As the package does it: the old file goes first, and then the new one takes its name.
    replace: (from, to) => {
      step();
      files.delete(to);
      step();
      files.set(to, files.get(from) ?? '');
      files.delete(from);
    },
  };
}

test('what is written is read back, and what is set aside is beside it', () => {
  const files = new Map<string, string>();
  const file = createSafeFile(createFolder(files));
  assert.equal(file.read(), null);
  file.write('first');
  file.write('second');
  assert.equal(file.read(), 'second');
  file.setAside('broken');
  assert.equal(file.read(), 'second');
  assert.ok([...files.values()].includes('broken'));
});

test('an app killed at any moment of a write keeps the old text or the new one, whole', () => {
  for (let steps = 0; steps < 4; steps++) {
    const files = new Map<string, string>();
    createSafeFile(createFolder(files)).write('old text');
    assert.throws(() => createSafeFile(createFolder(files, steps)).write('new text'), Killed);

    const reopened = createSafeFile(createFolder(files));
    assert.equal(reopened.read(), steps < 3 ? 'old text' : 'new text', `after ${steps} steps`);
    reopened.write('later text');
    assert.equal(reopened.read(), 'later text');
  }
});
