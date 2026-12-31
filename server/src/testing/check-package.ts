// Starts the server from an unpacked deploy zip, on a PostgreSQL of its own, and asks it what a
// deploy asks the live one. scripts/deploy-package.sh runs it:
//   node server/src/testing/check-package.ts <unpacked folder> <build id>
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

import { SITE } from '@firstmatch/shared';

import { selfSignedCertificate } from './self-signed-certificate.ts';
import { servePostgres } from './serve-postgres.ts';

const START_LIMIT_MS = 30_000;
const LOGINS = { owner: 'package_owner', app: 'package_app' };

const [folder, build_id] = process.argv.slice(2);
if (folder === undefined || build_id === undefined) throw new Error('Name a folder and a build.');

const certificate = selfSignedCertificate('localhost');
const postgres = await servePostgres(certificate, LOGINS);
const scratch = await mkdtemp(join(tmpdir(), 'check-package-'));
const certificate_file = join(scratch, 'cert.crt');
await writeFile(certificate_file, certificate.cert);

const server = spawn(process.execPath, ['server/src/index.js'], {
  cwd: folder,
  env: {
    ...process.env,
    ...{ HOST: '127.0.0.1', PORT: '0', PUBLIC_URL: SITE.url, WEB_DIR: 'client/dist' },
    ...{ DATABASE_HOST: 'localhost', DATABASE_PORT: String(postgres.port), DATABASE_NAME: 'app' },
    ...{ DATABASE_OWNER: LOGINS.owner, DATABASE_OWNER_PASSWORD: 'any' },
    ...{ DATABASE_APP: LOGINS.app, DATABASE_APP_PASSWORD: 'any' },
    // The server trusts this certificate as it trusts an authority's. It still checks the name.
    NODE_EXTRA_CA_CERTS: certificate_file,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let written = '';
for (const stream of [server.stdout, server.stderr]) {
  stream.setEncoding('utf8').on('data', (text: string) => (written += text));
}

try {
  const site = `http://127.0.0.1:${await portOf()}`;
  const health = await ask(`${site}/api/health`);
  if (!health.includes('"status":"ok"')) throw new Error(`Unexpected health reply: ${health}`);
  if (!health.includes(`"build_id":"${build_id}"`)) {
    throw new Error(`The unpacked server did not name this build: ${health}`);
  }
  await ask(`${site}/api/ready`);
  // For a search engine, which may run no script, the name has to be in the page as it is sent.
  const landing = await ask(`${site}/`);
  if (!/<title>[^<]+<\/title>/.test(landing) || !/<h1\b/.test(landing)) {
    throw new Error('The landing page is not rendered to HTML.');
  }
  console.log(`The server started from the zip and answered ${health}`);
} catch (error) {
  console.error(written);
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  const has_ended = server.exitCode === null && once(server, 'exit');
  server.kill();
  await has_ended;
  await postgres.stop();
  await rm(scratch, { recursive: true, maxRetries: 5 });
}

/** The port the server writes once it listens. */
async function portOf(): Promise<string> {
  for (let waited_ms = 0; waited_ms < START_LIMIT_MS; waited_ms += 100) {
    const port = /port: (\d+)/.exec(written)?.[1];
    if (port !== undefined) return port;
    if (server.exitCode !== null) break;
    await wait(100);
  }
  throw new Error('The unpacked server did not start.');
}

async function ask(address: string): Promise<string> {
  const response = await fetch(address, { signal: AbortSignal.timeout(10_000) });
  const text = await response.text();
  if (!response.ok) throw new Error(`${address} answered ${response.status}: ${text}`);
  return text;
}
