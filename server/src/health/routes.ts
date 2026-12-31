import type { HealthReply } from '@firstmatch/shared';
import { Router } from 'express';

import { MIGRATIONS } from '../migrations.ts';
import type { Ports } from '../ports/index.ts';
import { readyHandler } from '../ports/postgres/index.ts';

interface HealthOptions extends Pick<Ports, 'database' | 'clock'> {
  build_id: string | undefined;
  log_error: (error: unknown) => void;
}

/** `/health`: the server and its database answer. `/ready`: the schema is this build's as well. */
export function healthRoutes({ database, clock, build_id, log_error }: HealthOptions): Router {
  const router = Router();

  router.get('/health', async (_request, response) => {
    await database.get('SELECT 1');
    const reply: HealthReply = { status: 'ok', checked_at: clock.now().toISOString(), build_id };
    response.json(reply);
  });
  router.get('/ready', readyHandler({ database, migrations: MIGRATIONS, log_error }));

  return router;
}
