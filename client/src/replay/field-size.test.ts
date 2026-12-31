import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fieldSizeFor } from './field-size.ts';

test('the field is as wide as the screen where there is height for it', () => {
  assert.equal(fieldSizeFor({ width: 358, height: 780, otherHeight: 300 }), 358);
});

test('on a short screen it leaves room for all that stands around it', () => {
  assert.equal(fieldSizeFor({ width: 343, height: 603, otherHeight: 300 }), 303);
});

test('it never grows past what is easy to follow, nor shrinks to nothing', () => {
  assert.equal(fieldSizeFor({ width: 1200, height: 2000, otherHeight: 300 }), 480);
  assert.equal(fieldSizeFor({ width: 343, height: 603, otherHeight: 900 }), 200);
});
