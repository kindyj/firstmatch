import assert from 'node:assert/strict';
import { test } from 'node:test';

import { contentPolicy } from './content-policy.ts';
import { startTestServer, TEST_PAGES } from './testing/test-server.ts';

test('each screen has its page, sent with a policy of its own', async (t) => {
  const server = await startTestServer();
  t.after(server.stop);

  for (const [address, name] of [
    ['/', 'index.html'],
    ['/home', 'home.html'],
    ['/jars/new', 'jars/new.html'],
    ['/jars/42', 'jars/[jar_id].html'],
    ['/help', '(open)/help.html'],
    ['/files/a/b', 'files/[...path].html'],
  ] as const) {
    const response = await server.request(address);
    assert.equal(response.status, 200, address);
    assert.equal(await response.text(), TEST_PAGES[name], address);
    assert.match(response.headers.get('content-type') ?? '', /^text\/html/, address);
    assert.equal(
      response.headers.get('content-security-policy'),
      contentPolicy(TEST_PAGES[name]),
      address,
    );
  }
});

test('an address no screen has is answered 404 with the page that says so', async (t) => {
  const server = await startTestServer();
  t.after(server.stop);

  const response = await server.request('/nothing/here');

  assert.equal(response.status, 404);
  assert.equal(await response.text(), TEST_PAGES['+not-found.html']);
  assert.deepEqual(server.logged_errors, []);
});

test('a file is sent as what it is, and a missing one is never answered with a page', async (t) => {
  const server = await startTestServer();
  t.after(server.stop);

  const script = await server.request('/entry.js');
  assert.equal(script.status, 200);
  assert.match(script.headers.get('content-type') ?? '', /^text\/javascript/);

  for (const path of ['/missing.js', '/home.html', '/_sitemap.html', '/+not-found.html']) {
    const response = await server.request(path);
    assert.equal(response.status, 404, path);
    assert.deepEqual(await response.json(), { error: 'Not found.' }, path);
  }
});
