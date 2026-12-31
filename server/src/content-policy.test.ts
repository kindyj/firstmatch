import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';

import { contentPolicy } from './content-policy.ts';

const hashOf = (text: string) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

function sourcesOf(kind: string, policy: string) {
  const rule = policy.split('; ').find((part) => part.startsWith(`${kind} `));
  return rule?.split(' ').slice(1);
}

test('a policy with no page allows this site, and the empty style React Native Web adds', () => {
  const policy = contentPolicy();
  assert.deepEqual(sourcesOf('script-src', policy), ["'self'"]);
  assert.deepEqual(sourcesOf('style-src', policy), ["'self'", hashOf('')]);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.doesNotMatch(policy, /unsafe/);
});

test('what is written into a page is allowed by its hash, and what it loads is not named', () => {
  const page = `<html><head><style id="a">html { color: red }</style></head><body>
<script type="module">start();</script><script src="/entry.js" defer></script></body></html>`;
  const policy = contentPolicy(page);
  assert.deepEqual(sourcesOf('script-src', policy), ["'self'", hashOf('start();')]);
  assert.deepEqual(sourcesOf('style-src', policy), [
    "'self'",
    hashOf(''),
    hashOf('html { color: red }'),
  ]);
});

test('a style written on an element is allowed by the hash of what the browser reads', () => {
  const page = `<div style="padding-top:24px"></div><p style="font-family:&quot;A &amp; B&quot;">
style="color:red"</p>`;
  assert.deepEqual(sourcesOf('style-src-attr', contentPolicy(page)), [
    "'unsafe-hashes'",
    hashOf('padding-top:24px'),
    hashOf('font-family:"A & B"'),
  ]);
  assert.equal(sourcesOf('style-src-attr', contentPolicy('<p>No style.</p>')), undefined);
});

test('a tag written inside a script or a style is not an element', () => {
  const page = `<script>a('<p style="s:1">')</script><p style="t:1"></p><style>/* <p style="s:2"> */</style><p style="t:2"></p>`;
  assert.deepEqual(sourcesOf('style-src-attr', contentPolicy(page)), [
    "'unsafe-hashes'",
    hashOf('t:1'),
    hashOf('t:2'),
  ]);
});
