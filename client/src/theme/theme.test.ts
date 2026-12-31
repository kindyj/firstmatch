import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { LAUNCH, themes } from './themes.ts';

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

for (const { name, palettes } of Object.values(themes)) {
  for (const [lighting, palette] of Object.entries(palettes)) {
    test(`every word can be read in ${name}, ${lighting}`, () => {
      const { text, quiet, mine, rival, danger } = palette;
      for (const ground of [palette.ground, palette.raised]) {
        for (const words of [text, quiet, mine, rival, danger]) {
          assert.ok(contrast(words, ground) >= 4.5, `${words} on ${ground}`);
        }
        assert.ok(contrast(palette.line, ground) >= 3, `the line ${palette.line} on ${ground}`);
      }
      assert.ok(contrast(palette.on_accent, palette.accent) >= 4.5);
      assert.ok(contrast(palette.on_highlight, palette.highlight) >= 4.5);
    });
  }

  test(`${name} has a dark ground in the dark and a light one in the light`, () => {
    assert.ok(luminance(palettes.dark.ground) < 0.05);
    assert.ok(luminance(palettes.light.ground) > 0.7);
  });
}

test('the launch screen has the ground of the app, so opening it never flashes white', () => {
  const { expo } = JSON.parse(readFileSync(new URL('../../app.json', import.meta.url), 'utf8'));
  assert.equal(expo.userInterfaceStyle, 'dark');
  const [, splash] = expo.plugins.find(([name]: [string]) => name === 'expo-splash-screen');
  assert.equal(splash.backgroundColor, LAUNCH.ground);
});
