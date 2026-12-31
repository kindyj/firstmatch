import assert from 'node:assert/strict';
import { test } from 'node:test';

import { iconOf } from './icons.ts';
import { pieceSets } from './piece-sets.ts';
import { box, mirrored, triangle, type PieceName, type Picture } from './shape.ts';

function assertInside(picture: Picture, name: string) {
  assert.ok(picture.length > 0, name);
  for (const { x, y, width, height } of picture) {
    assert.ok(x >= 0 && y >= 0 && x + width <= 100 && y + height <= 100, `${name}: ${x}, ${y}`);
  }
}

test('every piece of every theme stays inside its square', () => {
  for (const [theme, pieces] of Object.entries(pieceSets)) {
    for (const [name, picture] of Object.entries(pieces)) assertInside(picture, `${theme} ${name}`);
  }
});

test('no theme draws two pieces the same', () => {
  for (const pieces of Object.values(pieceSets)) {
    const drawn = Object.values(pieces).map((picture) => JSON.stringify(picture));
    assert.equal(new Set(drawn).size, drawn.length);
  }
});

test('no two things on the field differ by color alone', () => {
  for (const [theme, pieces] of Object.entries(pieceSets)) {
    const outlineOf = (name: PieceName) =>
      JSON.stringify(
        pieces[name].map(({ kind, x, y, width, height }) => [kind, x, y, width, height]),
      );
    assert.notEqual(outlineOf('turnip'), outlineOf('gold'), theme);
    assert.notEqual(outlineOf('mine'), outlineOf('rival'), theme);
  }
});

test('a mirrored picture has its left on the right, and back again', () => {
  const picture = [
    box([10, 0, 20, 5], '#fff', { turnDegrees: 30 }),
    triangle('left', [0, 0, 40, 10], '#fff'),
  ];
  const [turned, pointing] = mirrored(picture);
  assert.deepEqual([turned?.x, turned?.kind === 'box' && turned.turnDegrees], [70, -30]);
  assert.equal(pointing?.kind === 'triangle' && pointing.direction, 'right');
  assert.deepEqual(mirrored(mirrored(picture)), picture);
});

test('an icon takes the color of the words beside it', () => {
  assertInside(iconOf('check', '#123456'), 'check');
  assert.ok(iconOf('pause', '#123456').every(({ color }) => color === '#123456'));
});
