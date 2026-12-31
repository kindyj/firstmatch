import type { Server } from 'node:http';
import { join, resolve } from 'node:path';

import { SITE } from '@firstmatch/shared';

import { createApp } from './app.ts';
import { readBuildId } from './ports/file-build-id.ts';
import type { Database } from './ports/index.ts';
import { systemClock } from './ports/system-clock.ts';
import type { ServerSettings } from './settings.ts';
import { recordStart } from './starts/index.ts';

const REPOSITORY_ROOT = join(import.meta.dirname, '..', '..');

/** Serves the app from a database that has this build's schema. */
export async function serve(database: Database, settings: ServerSettings): Promise<Server> {
  const { host, port, public_url, web_dir } = settings;
  const ports = { database, clock: systemClock };
  const build_id = readBuildId(join(REPOSITORY_ROOT, 'build-id'));
  const app = createApp({
    ports,
    web_dir: resolve(REPOSITORY_ROOT, web_dir),
    public_url,
    build_id,
    log_error: console.error,
  });
  await recordStart(ports, build_id);
  const server = app.listen(port, host, (error) => {
    if (error) throw error;
    console.log(`${SITE.name} is listening on`, server.address());
  });
  return server;
}
