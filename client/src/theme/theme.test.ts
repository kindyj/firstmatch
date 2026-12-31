import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { THEME } from './index.ts';

/** The contrast ratio of WCAG 2: 1 for the same colour, 21 for black on white. */
function contrast(one: string, other: string): number {
  const [darker = 0, lighter = 0] = [one, other].map(luminance).sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}

function luminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const level = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return level <= 0.04045 ? level / 12.92 : ((level + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

test('every word can be read', () => {
  for (const ground of [THEME.ground, THEME.raised]) {
    for (const words of [THEME.text, THEME.quiet, THEME.accent, THEME.danger]) {
      assert.ok(contrast(words, ground) >= 4.5, `${words} on ${ground}`);
    }
  }
  assert.ok(contrast(THEME.on_accent, THEME.accent) >= 4.5);
});

test('the launch screen has the ground of the app, so opening it never flashes white', () => {
  const { expo } = JSON.parse(readFileSync(new URL('../../app.json', import.meta.url), 'utf8'));
  assert.equal(expo.userInterfaceStyle, 'dark');
  const [, splash] = expo.plugins.find(([name]: [string]) => name === 'expo-splash-screen');
  assert.equal(splash.backgroundColor, THEME.ground);
});
