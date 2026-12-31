import { z } from 'zod';

const PUBLIC_URL_RULE = 'PUBLIC_URL must be an http or https address, such as https://example.com';
const DATABASE_HOST_RULE = 'DATABASE_HOST must name the PostgreSQL server';

/** A port, checked as text first: Number('') is 0, which would listen on a random port. */
function portNamed(name: string) {
  const rule = `${name} must be a whole number, 0 to 65535`;
  return z.string().regex(/^\d+$/, rule).transform(Number).pipe(z.number().max(65535, rule));
}

const serverSchema = z.object({
  HOST: z.string().default('127.0.0.1'),
  PORT: portNamed('PORT').default(3000),
  /** Where people open the site. */
  PUBLIC_URL: z
    .string()
    .regex(/^https?:\/\/[^\s?#]+$/, PUBLIC_URL_RULE)
    .transform((address) => address.replace(/\/$/, ''))
    .default('http://127.0.0.1:3000'),
  /** The client's web export. A relative path is from the repository root. */
  WEB_DIR: z.string().default('client/dist'),
});

const databaseSchema = z.object({
  DATABASE_HOST: z.string(DATABASE_HOST_RULE),
  DATABASE_PORT: portNamed('DATABASE_PORT').default(5432),
  DATABASE_NAME: z.string().default('firstmatch'),
  DATABASE_OWNER: z.string().default('firstmatch_owner'),
  DATABASE_APP: z.string().default('firstmatch_app'),
  DATABASE_OWNER_PASSWORD: z.string().optional(),
  DATABASE_APP_PASSWORD: z.string().optional(),
  /** Azure sets these two itself for a web app with a managed identity. The header is secret. */
  IDENTITY_ENDPOINT: z.string().optional(),
  IDENTITY_HEADER: z.string().optional(),
});

export type ServerSettings = ReturnType<typeof parseServerSettings>;
type Environment = Record<string, string | undefined>;

/** What could not be read, in words for whoever starts the server. It never holds a setting's value. */
export class SettingsError extends Error {}

/** Reads what every server needs, or throws naming each setting that is wrong. */
export function parseServerSettings(environment: Environment) {
  const { HOST, PORT, PUBLIC_URL, WEB_DIR } = parse(serverSchema, environment);
  return { host: HOST, port: PORT, public_url: PUBLIC_URL, web_dir: WEB_DIR };
}

/** Reads where the host's database is, and its two logins: the schema's owner, and the app. */
export function parseDatabaseSettings(environment: Environment) {
  const settings = parse(databaseSchema, environment);
  const identity = {
    identity_endpoint: settings.IDENTITY_ENDPOINT,
    identity_header: settings.IDENTITY_HEADER,
  };
  return {
    host: settings.DATABASE_HOST,
    port: settings.DATABASE_PORT,
    database: settings.DATABASE_NAME,
    owner: {
      user: settings.DATABASE_OWNER,
      sign_in: { ...identity, password: settings.DATABASE_OWNER_PASSWORD },
    },
    app: {
      user: settings.DATABASE_APP,
      sign_in: { ...identity, password: settings.DATABASE_APP_PASSWORD },
    },
  };
}

function parse<Schema extends z.ZodType>(schema: Schema, environment: Environment) {
  // A setting given as nothing, as a host's settings page may leave it, counts as not set.
  const given = Object.entries(environment).filter(([, value]) => value !== '');
  const parsed = schema.safeParse(Object.fromEntries(given));
  if (parsed.success) return parsed.data;
  throw new SettingsError(parsed.error.issues.map(({ message }) => message).join('\n'));
}
