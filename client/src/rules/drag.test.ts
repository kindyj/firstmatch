import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dropIndex, offsetToShow } from './drag.ts';

const rows = [
  { id: 7, top: 0, height: 40 },
  { id: 8, top: 44, height: 200 },
  { id: 9, top: 248, height: 40 },
];

test('a row that is not dragged far stays where it is', () => {
  assert.equal(dropIndex(rows, 7, 0), 0);
  assert.equal(dropIndex(rows, 7, 60), 0);
  assert.equal(dropIndex(rows, 9, 0), 2);
});

test('a row takes the place of the one whose middle it passes', () => {
  assert.equal(dropIndex(rows, 7, 130), 1);
  assert.equal(dropIndex(rows, 7, 999), 2);
  assert.equal(dropIndex(rows, 9, -130), 1);
  assert.equal(dropIndex(rows, 9, -999), 0);
});

test('a list scrolls as little as shows the row whole, and not past its end', () => {
  const view = { offset: 50, height: 100, contentHeight: 300 };
  assert.equal(offsetToShow(view, 60, 40), 50);
  assert.equal(offsetToShow(view, 140, 40), 80);
  assert.equal(offsetToShow(view, 20, 40), 20);
  assert.equal(offsetToShow(view, 250, 90), 200);
  assert.equal(offsetToShow(view, 120, 150), 120);
});
