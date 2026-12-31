import type { Ports } from '../ports/index.ts';

/**
 * Notes that the server started, and which build it is, so that a restart nobody asked for can be
 * seen. It is also the first write of the login the app serves people with: a server that may not
 * write does not start.
 */
export async function recordStart(
  { database, clock }: Pick<Ports, 'database' | 'clock'>,
  build_id: string | undefined,
): Promise<void> {
  await database.run(
    'INSERT INTO server_starts (build_id, started_at_ms) VALUES ($1, $2)',
    build_id ?? null,
    clock.now().getTime(),
  );
}
