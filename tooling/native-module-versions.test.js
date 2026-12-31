// Proves the iPhone build gets the native modules this Expo release was built against. npm installs
// a package nobody names when another package needs it as a peer, at its newest version, and the
// build then compiles it into the app. A copy nested under a workspace counts too.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const root = join(import.meta.dirname, '..');
const readJson = (...path) => JSON.parse(readFileSync(join(root, ...path), 'utf8'));

const expected = readJson('node_modules', 'expo', 'bundledNativeModules.json');
const installed = readJson('package-lock.json').packages;

const numbersOf = (version) => version.split('-')[0].split('.').map(Number);

/**
 * Whether a version is one that Expo's range allows: exact, `~` (same minor) or `^` (same major,
 * or same minor below 1.0, as npm reads it).
 */
function isAllowed(version, range) {
  const [major, minor, patch] = numbersOf(version);
  const [wanted_major, wanted_minor, wanted_patch] = numbersOf(range.replace(/^[~^]/, ''));
  if (range.startsWith('^') && wanted_major === 0) {
    return major === 0 && minor === wanted_minor && patch >= wanted_patch;
  }
  if (range.startsWith('^')) {
    return (
      major === wanted_major &&
      (minor > wanted_minor || (minor === wanted_minor && patch >= wanted_patch))
    );
  }
  if (range.startsWith('~')) {
    return major === wanted_major && minor === wanted_minor && patch >= wanted_patch;
  }
  return version === range;
}

test('every installed native module is at a version this Expo release expects', () => {
  const wrong = Object.entries(installed)
    .filter(([path]) => path.includes('node_modules/'))
    .map(([path, { version }]) => [path.split('node_modules/').at(-1), version])
    .filter(([name, version]) => name in expected && !isAllowed(version, expected[name]))
    .map(([name, version]) => `${name} is ${version}, expected ${expected[name]}`);

  assert.deepEqual(wrong, []);
});

test('a range is read as Expo writes it', () => {
  assert.equal(isAllowed('4.7.1', '4.7.1'), true);
  assert.equal(isAllowed('4.9.0', '4.7.1'), false);
  assert.equal(isAllowed('3.3.4', '~3.3.0'), true);
  assert.equal(isAllowed('3.5.2', '~3.3.0'), false);
  assert.equal(isAllowed('5.11.1', '^5.4.0'), true);
  assert.equal(isAllowed('6.0.0', '^5.4.0'), false);
  assert.equal(isAllowed('0.13.5', '^0.13.3'), true);
  assert.equal(isAllowed('0.15.0', '^0.13.3'), false);
});
