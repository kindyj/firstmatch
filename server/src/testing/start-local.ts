// The server on a developer's machine: `npm start`. Its database is a PostgreSQL inside this
// process, kept in data/postgres. Delete that folder to begin again. The host never has this file.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { PGlite } from '@electric-sql/pglite';
import { createPgConfig } from '@electric-sql/pglite/node-postgres';

import { MIGRATIONS } from '../migrations.ts';
import { migrate } from '../ports/postgres/index.ts';
import { openPool } from '../ports/postgres/postgres-database.ts';
import { serve } from '../serve.ts';
import { parseServerSettings } from '../settings.ts';

const folder = join(import.meta.dirname, '..', '..', '..', 'data', 'postgres');
mkdirSync(folder, { recursive: true });
const instance = await PGlite.create(folder);
const database = openPool({ ...createPgConfig(instance), max: 1 }, console.error);
await migrate(database, MIGRATIONS);
await serve(database, parseServerSettings(process.env));
