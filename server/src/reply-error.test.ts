import assert from 'node:assert/strict';
import { test } from 'node:test';

import { z } from 'zod';

import { parseAddress, parseBody, ReplyError } from './reply-error.ts';

const jarSchema = z.object({ label: z.string().max(5, 'Use 5 letters or fewer.') });

test('gives back what was sent, as the schema has it', () => {
  assert.deepEqual(parseBody(jarSchema, { label: 'plum', more: 1 }), { label: 'plum' });
  assert.deepEqual(parseAddress(jarSchema, { label: 'plum' }), { label: 'plum' });
});

test('answers 400 and names the first field that is wrong', () => {
  for (const parse of [parseBody, parseAddress]) {
    assert.throws(
      () => parse(jarSchema, { label: 'too long' }),
      (error) =>
        error instanceof ReplyError &&
        error.status === 400 &&
        error.message === 'label: Use 5 letters or fewer.',
    );
  }
});
