// Runs `index.ts` as the host does, on a PostgreSQL reached over the network with TLS.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';

import { selfSignedCertificate } from './testing/self-signed-certificate.ts';
import { servePostgres } from './testing/serve-postgres.ts';

const LOGINS = { owner: 'start_owner', app: 'start_app' };

async function start(t: TestContext, settings: Record<string, string>) {
  const certificate = selfSignedCertificate('localhost');
  const postgres = await servePostgres(certificate, LOGINS);
  const folder = await mkdtemp(join(tmpdir(), 'start-'));
  const certificate_file = join(folder, 'cert.crt');
  await writeFile(certificate_file, certificate.cert);
  await writeFile(join(folder, '+not-found.html'), 'No such page.');

  const server = spawn(process.execPath, [join(import.meta.dirname, 'index.ts')], {
    env: {
      ...process.env,
      ...{ HOST: '', PORT: '0', PUBLIC_URL: '', WEB_DIR: folder, DATABASE_HOST: 'localhost' },
      ...{ DATABASE_PORT: String(postgres.port), DATABASE_NAME: '', NODE_EXTRA_CA_CERTS: '' },
      ...{ DATABASE_OWNER: LOGINS.owner, DATABASE_OWNER_PASSWORD: 'any' },
      ...{ DATABASE_APP: LOGINS.app, DATABASE_APP_PASSWORD: 'any' },
      ...(settings.trusts === 'yes' ? { NODE_EXTRA_CA_CERTS: certificate_file } : settings),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const ended = once(server, 'exit');
  t.after(async () => {
    server.kill();
    await ended;
    await postgres.stop();
    await rm(folder, { recursive: true, maxRetries: 5 });
  });
  let written = '';
  const port = new Promise<string | undefined>((resolve) => {
    for (const stream of [server.stdout, server.stderr]) {
      stream.setEncoding('utf8').on('data', (text: string) => {
        written += text;
        const found = /port: (\d+)/.exec(written)?.[1];
        if (found !== undefined) resolve(found);
      });
    }
    void ended.then(() => resolve(undefined));
  });
  return { port: await port, written: () => written };
}

test('migrates as the owner, then serves as the app', async (t) => {
  const { port, written } = await start(t, { trusts: 'yes' });
  assert.ok(port, written());
  const response = await fetch(`http://127.0.0.1:${port}/api/ready`);
  assert.deepEqual(await response.json(), { status: 'ready' });
});

test('does not start on a database whose certificate it cannot check', async (t) => {
  const { port, written } = await start(t, {});
  assert.equal(port, undefined);
  assert.match(written(), /self-signed certificate/);
});

test('does not start with one login for both, so nobody is served by the owner', async (t) => {
  const { port, written } = await start(t, { DATABASE_APP: LOGINS.owner });
  assert.equal(port, undefined);
  assert.match(written(), /needs two logins/);
});
