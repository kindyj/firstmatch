import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { Express } from 'express';

import { createApp } from '../app.ts';
import { MIGRATIONS } from '../migrations.ts';
import { movableClock } from '../ports/fixed-clock.ts';
import type { Ports } from '../ports/index.ts';
import { openTestDatabase } from './test-database.ts';

export const TEST_NOW = '2026-01-02T03:04:05.000Z';
export const TEST_PUBLIC_URL = 'https://app.example.test';

const page = (name: string) =>
  `<!doctype html><style>html { color: red }</style><script>show('${name}')</script>`;

/** The pages of a small web export, by the names Expo Router gives its files. */
export const TEST_PAGES = {
  'index.html': page('landing'),
  'home.html': page('home'),
  '+not-found.html': page('not found'),
  '_sitemap.html': page('screens'),
  'jars/new.html': page('new jar'),
  'jars/[jar_id].html': page('a jar'),
  '(open)/help.html': page('help'),
  'files/[...path].html': page('a file'),
};

interface Sending {
  body?: unknown;
  headers?: Record<string, string>;
}

interface TestSettings {
  port?: number;
  public_url?: string;
  build_id?: string;
}

export type TestServer = Awaited<ReturnType<typeof startTestServer>>;

/**
 * The whole app on a free port of this machine, with a small web export, an empty database that has
 * the schema, and a clock a test moves. A database a test gives is the test's own to close.
 */
export async function startTestServer(
  ports: Partial<Ports> = {},
  { port: first_port = 0, ...settings }: TestSettings = {},
) {
  const database = ports.database ?? (await openTestDatabase({ migrations: MIGRATIONS }));
  const clock = movableClock(TEST_NOW);
  const logged_errors: unknown[] = [];
  const web_dir = writeExport();
  const app = createApp({
    ports: { clock, ...ports, database },
    web_dir,
    public_url: TEST_PUBLIC_URL,
    log_error: (error) => logged_errors.push(error),
    ...settings,
  });
  const { server, port } = await listenWhereFetchReaches(app, first_port);
  const request = (path: string, init?: RequestInit) =>
    fetch(`http://127.0.0.1:${port}${path}`, { redirect: 'manual', ...init });

  return {
    app,
    database,
    clock,
    logged_errors,
    request,
    /** Sends JSON to a path below `/api`. */
    api: (method: string, path: string, { body, headers }: Sending = {}) =>
      request(`/api${path}`, {
        method,
        headers: {
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
          ...headers,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    async stop() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      rmSync(web_dir, { recursive: true, force: true });
      if (ports.database === undefined) await database.close();
    },
  };
}

function writeExport(): string {
  const web_dir = mkdtempSync(join(tmpdir(), 'web-export-'));
  for (const [name, contents] of Object.entries({ ...TEST_PAGES, 'entry.js': 'show();' })) {
    mkdirSync(dirname(join(web_dir, name)), { recursive: true });
    writeFileSync(join(web_dir, name), contents);
  }
  return web_dir;
}

/**
 * The ports `fetch` refuses, by the standard, that a system may give out as free. Windows can give
 * any from 1024 up. https://fetch.spec.whatwg.org/#port-blocking
 */
const PORTS_FETCH_REFUSES = [
  1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669,
  6679, 6697, 10080,
];

/** Listens on this machine only. Port 0 asks the system for a free one. */
async function listenWhereFetchReaches(
  app: Express,
  wanted_port: number,
): Promise<{ server: Server; port: number }> {
  const server = app.listen(wanted_port, '127.0.0.1');
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const { port } = server.address() as AddressInfo;
  if (!PORTS_FETCH_REFUSES.includes(port)) return { server, port };
  try {
    return await listenWhereFetchReaches(app, 0);
  } finally {
    // Held until now, so that the system could not give the same port again.
    server.close();
  }
}
