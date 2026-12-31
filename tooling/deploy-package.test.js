// Runs scripts/deploy-package.sh on a small tree, with stand-ins for the compiler and
// npm and a server that can be told to misbehave. CI runs it on the real tree.
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';

import { findBash, forBash, run, scratchFolder } from './deploy-scratch-clone.js';

const repository_root = join(import.meta.dirname, '..');
const COMMIT = '1234567890abcdef1234567890abcdef12345678';

// Answers as a server does that has this build and its schema.
const SERVER = `import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
if (process.env.SERVER_STOPS) process.exit(1);
const build_id = process.env.SERVER_BUILD ?? readFileSync('build-id', 'utf8').trim();
const health = JSON.stringify({ status: process.env.SERVER_HEALTH ?? 'ok', build_id });
const page = process.env.SERVER_PAGE ?? readFileSync('client/dist/index.html', 'utf8');
const server = createServer((request, response) => {
  if (request.url === '/api/ready') response.statusCode = Number(process.env.SERVER_READY ?? 200);
  response.end(request.url === '/' ? page : health);
});
server.listen(0, '127.0.0.1', () => console.log('port: ' + server.address().port));
`;

const STAND_INS = {
  // Called as: npx --no-install tsc -p server/tsconfig.build.json --outDir <folder>
  npx: `while [ "$1" != --outDir ]; do shift; done
mkdir -p "$2/server/src" "$2/shared/src"
cp server/src/index.js "$2/server/src/index.js"`,
  // Called in the folder the server's packages are installed in.
  npm: `mkdir -p node_modules/express
[ -z "\${NESTED_PACKAGE:-}" ] || mkdir -p server/node_modules/express
[ -z "\${COMPILED_PACKAGE:-}" ] || echo compiled >node_modules/express/addon.node`,
};

/** Packages the small tree. `settings` are the variables the stand-ins and the server read. */
async function packageTree(t, settings = {}, has_page = true) {
  const folder = scratchFolder(t);
  const tree = join(folder, 'tree');
  const output_folder = join(folder, 'output');
  const stand_ins = join(folder, 'bin');
  for (const path of ['scripts', 'server/src/testing', 'shared', 'client/dist']) {
    mkdirSync(join(tree, path), { recursive: true });
  }
  mkdirSync(output_folder);
  mkdirSync(stand_ins);
  copyFileSync(
    join(repository_root, 'scripts', 'deploy-package.sh'),
    join(tree, 'scripts', 'deploy-package.sh'),
  );
  for (const path of ['package.json', 'package-lock.json', 'client', 'server', 'shared']) {
    const file = path.endsWith('.json') ? path : join(path, 'package.json');
    writeFileSync(join(tree, file), '{}');
  }
  writeFileSync(join(tree, '.npmrc'), '');
  writeFileSync(join(tree, 'server/src/index.js'), SERVER);
  if (has_page) {
    writeFileSync(join(tree, 'client/dist/index.html'), '<title>Jars</title><h1>Jars</h1>');
  }
  // The real check, which finds its own packages from where it is.
  const check = pathToFileURL(join(repository_root, 'server/src/testing/check-package.ts'));
  writeFileSync(join(tree, 'server/src/testing/check-package.ts'), `import '${check}';\n`);
  for (const [name, body] of Object.entries(STAND_INS)) {
    writeFileSync(join(stand_ins, name), `#!/usr/bin/env bash\n${body}\n`, { mode: 0o755 });
  }

  const script = 'PATH="$(cd "$STAND_INS" && pwd):$PATH" exec bash scripts/deploy-package.sh "$@"';
  const { status, output } = await run(
    findBash(),
    ['-c', script, 'bash', COMMIT, forBash(output_folder)],
    { cwd: tree, env: { ...process.env, STAND_INS: forBash(stand_ins), ...settings } },
  );
  return {
    status,
    output,
    has: (name) => existsSync(join(output_folder, name)),
    build_id: () => readFileSync(join(output_folder, 'build-id'), 'utf8').trim(),
  };
}

describe('packaging', { concurrency: true }, () => {
  test('writes the zip and a build id that starts with the commit', async (t) => {
    const packaged = await packageTree(t);
    assert.equal(packaged.status, 0, packaged.output);
    assert.ok(packaged.has('app.zip'));
    assert.match(packaged.build_id(), new RegExp(`^${COMMIT}-\\d{8}T\\d{6}Z$`));
  });

  // Each row: the test's name, what the stand-ins and the server do, and the message.
  for (const [reason, settings, message] of [
    [
      'npm puts a package where the zip leaves it out',
      { NESTED_PACKAGE: 'yes' },
      /npm put packages in server\/node_modules/,
    ],
    [
      'a server package is compiled for one system',
      { COMPILED_PACKAGE: 'yes' },
      /built for one system only: .*addon\.node/,
    ],
    ['the server from the zip does not start', { SERVER_STOPS: 'yes' }, /server did not start/],
    [
      'the server from the zip is not healthy',
      { SERVER_HEALTH: 'down' },
      /Unexpected health reply: {"status":"down"/,
    ],
    [
      'the server from the zip names another build',
      { SERVER_BUILD: 'another-build' },
      /did not name this build/,
    ],
    ['the schema is behind', { SERVER_READY: '503' }, /api\/ready answered 503/],
    ['the landing page is an empty shell', { SERVER_PAGE: '<html>' }, /not rendered to HTML/],
  ]) {
    test(`fails when ${reason}`, async (t) => {
      const packaged = await packageTree(t, settings);
      assert.equal(packaged.status, 1, packaged.output);
      assert.match(packaged.output, message);
      assert.equal(packaged.has('build-id'), false);
    });
  }

  test('fails when the website was not built', async (t) => {
    const packaged = await packageTree(t, {}, false);
    assert.equal(packaged.status, 1, packaged.output);
    assert.match(packaged.output, /run npm run build:web/);
  });
});
