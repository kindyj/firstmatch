import assert from 'node:assert/strict';
import { test } from 'node:test';

import { healthReplySchema } from '@firstmatch/shared';

import { openTestDatabase } from '../testing/test-database.ts';
import { startTestServer, TEST_NOW } from '../testing/test-server.ts';

test('answers ok with the time from the clock', async (t) => {
  const server = await startTestServer();
  t.after(server.stop);

  const response = await server.request('/api/health');

  assert.equal(response.status, 200);
  assert.deepEqual(healthReplySchema.parse(await response.json()), {
    status: 'ok',
    checked_at: TEST_NOW,
  });
});

test('names the build that is running', async (t) => {
  const server = await startTestServer({}, { build_id: 'a-build' });
  t.after(server.stop);

  const reply = healthReplySchema.parse(await (await server.request('/api/health')).json());

  assert.equal(reply.build_id, 'a-build');
});

test('is ready once the schema is the one of this build', async (t) => {
  const server = await startTestServer();
  t.after(server.stop);

  const response = await server.request('/api/ready');

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ready' });
});

test('is healthy and not ready while a migration is pending', async (t) => {
  const database = await openTestDatabase();
  t.after(database.close);
  const server = await startTestServer({ database });
  t.after(server.stop);

  assert.equal((await server.request('/api/health')).status, 200);
  const response = await server.request('/api/ready');
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: 'migration_pending' });
});

test('fails when the database does not answer', async (t) => {
  const closed_database = await openTestDatabase();
  await closed_database.close();
  const server = await startTestServer({ database: closed_database });
  t.after(server.stop);

  const response = await server.request('/api/health');

  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: 'Something went wrong. Try again.' });
  assert.equal(server.logged_errors.length, 1);
  assert.equal((await server.request('/api/ready')).status, 503);
});
