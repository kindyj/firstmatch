import assert from 'node:assert/strict';
import { test } from 'node:test';

import { errorReplySchema } from '@firstmatch/shared';

import { openTestDatabase } from './testing/test-database.ts';
import { startTestServer } from './testing/test-server.ts';

test('every kind of answer tells the browser to be strict', async (t) => {
  const database = await openTestDatabase();
  await database.close();
  const server = await startTestServer({ database });
  t.after(server.stop);

  for (const [path, status] of [
    ['/', 200],
    ['/entry.js', 200],
    ['/no-such-screen', 404],
    ['/missing.js', 404],
    ['/%', 400],
    ['/api/nothing-here', 404],
    ['/api/health', 500],
  ] as const) {
    const { status: answered, headers } = await server.request(path);
    assert.equal(answered, status, path);
    assert.match(headers.get('content-security-policy') ?? '', /^default-src 'self'; /, path);
    assert.doesNotMatch(headers.get('content-security-policy') ?? '', /unsafe/, path);
    assert.equal(headers.get('x-content-type-options'), 'nosniff', path);
    assert.equal(headers.get('x-frame-options'), 'DENY', path);
    assert.equal(headers.get('referrer-policy'), 'no-referrer', path);
    assert.match(headers.get('permissions-policy') ?? '', /camera=\(\)/, path);
    assert.equal(headers.get('strict-transport-security'), 'max-age=31536000', path);
    assert.equal(headers.get('x-powered-by'), null, path);
    if (path.startsWith('/api')) assert.equal(headers.get('cache-control'), 'no-store', path);
  }
});

test('a site opened without https is not told to insist on it', async (t) => {
  const server = await startTestServer({}, { public_url: 'http://127.0.0.1:3000' });
  t.after(server.stop);

  const response = await server.request('/api/health');

  assert.equal(response.headers.get('strict-transport-security'), null);
});

test('an unknown path below /api answers 404 as JSON', async (t) => {
  const server = await startTestServer();
  t.after(server.stop);

  const response = await server.api('GET', '/nothing-here');

  assert.equal(response.status, 404);
  assert.deepEqual(errorReplySchema.parse(await response.json()), { error: 'Not found.' });
});

test('a body that is not JSON answers 400 and logs nothing', async (t) => {
  const server = await startTestServer();
  t.after(server.stop);

  const response = await server.request('/api/health', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"half',
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'That request could not be read.' });
  assert.deepEqual(server.logged_errors, []);
});
