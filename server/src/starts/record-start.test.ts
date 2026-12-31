import assert from 'node:assert/strict';
import { test } from 'node:test';

import { z } from 'zod';

import { MIGRATIONS } from '../migrations.ts';
import { movableClock } from '../ports/fixed-clock.ts';
import { openTestDatabase } from '../testing/test-database.ts';
import { recordStart } from './index.ts';

const startSchema = z.object({ build_id: z.string().nullable(), started_at_ms: z.number() });

test('keeps each start with its build and its time', async (t) => {
  const database = await openTestDatabase({ migrations: MIGRATIONS });
  t.after(database.close);
  const clock = movableClock('2026-01-02T03:04:05.000Z');

  await recordStart({ database, clock }, 'a-build');
  clock.advance(1000);
  await recordStart({ database, clock }, undefined);

  const rows = await database.all('SELECT build_id, started_at_ms FROM server_starts ORDER BY id');
  assert.deepEqual(z.array(startSchema).parse(rows), [
    { build_id: 'a-build', started_at_ms: Date.UTC(2026, 0, 2, 3, 4, 5) },
    { build_id: null, started_at_ms: Date.UTC(2026, 0, 2, 3, 4, 6) },
  ]);
});
