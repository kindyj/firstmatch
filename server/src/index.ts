// The server as the host runs it. `testing/start-local.ts` runs it on a developer's machine.
import { MIGRATIONS } from './migrations.ts';
import { databasePassword, startDatabase } from './ports/postgres/index.ts';
import { serve } from './serve.ts';
import { parseDatabaseSettings, parseServerSettings } from './settings.ts';

const settings = parseServerSettings(process.env);
const { owner, app, ...address } = parseDatabaseSettings(process.env);

const database = await startDatabase({
  ...address,
  owner: { user: owner.user, password: databasePassword(owner.sign_in) },
  app: { user: app.user, password: databasePassword(app.sign_in) },
  migrations: MIGRATIONS,
  log_error: console.error,
});
await serve(database, settings);
