/**
 * The schema, as the list of changes that made it. Add to the end. A migration that has reached a
 * live database is never edited or moved: the server refuses to start when one was.
 */
export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE server_starts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    build_id TEXT,
    started_at_ms BIGINT NOT NULL
  )`,
];
