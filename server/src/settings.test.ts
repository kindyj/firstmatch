import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseDatabaseSettings, parseServerSettings, SettingsError } from './settings.ts';

test('with nothing set, the server runs on this computer', () => {
  assert.deepEqual(parseServerSettings({}), {
    host: '127.0.0.1',
    port: 3000,
    public_url: 'http://127.0.0.1:3000',
    web_dir: 'client/dist',
  });
});

test('reads each setting, and one left empty counts as not set', () => {
  const settings = parseServerSettings({
    HOST: '0.0.0.0',
    PORT: '8080',
    PUBLIC_URL: 'https://app.example.test/',
    WEB_DIR: '',
  });
  assert.deepEqual(settings, {
    host: '0.0.0.0',
    port: 8080,
    public_url: 'https://app.example.test',
    web_dir: 'client/dist',
  });
});

test('names every setting that is wrong, and never its value', () => {
  assert.throws(
    () => parseServerSettings({ PORT: '70000', PUBLIC_URL: 'app.example.test' }),
    (error) => {
      assert.ok(error instanceof SettingsError);
      assert.match(error.message, /PORT must be/);
      assert.match(error.message, /PUBLIC_URL must be/);
      assert.doesNotMatch(error.message, /70000|app\.example/);
      return true;
    },
  );
});

test('the database needs only its host, and signs in with the managed identity', () => {
  const identity = {
    identity_endpoint: 'http://127.0.0.1:4141/token',
    identity_header: 'not-a-real-header',
    password: undefined,
  };
  const settings = parseDatabaseSettings({
    DATABASE_HOST: 'pg.example.test',
    IDENTITY_ENDPOINT: 'http://127.0.0.1:4141/token',
    IDENTITY_HEADER: 'not-a-real-header',
  });
  assert.deepEqual(settings, {
    host: 'pg.example.test',
    port: 5432,
    database: 'firstmatch',
    owner: { user: 'firstmatch_owner', sign_in: identity },
    app: { user: 'firstmatch_app', sign_in: identity },
  });
});

test('each login has a password of its own where there is no identity', () => {
  const { owner, app } = parseDatabaseSettings({
    DATABASE_HOST: 'pg.example.test',
    DATABASE_OWNER_PASSWORD: 'example-1',
    DATABASE_APP_PASSWORD: 'example-2',
  });
  assert.equal(owner.sign_in.password, 'example-1');
  assert.equal(app.sign_in.password, 'example-2');
});

test('a host with no database is refused, not started without one', () => {
  assert.throws(() => parseDatabaseSettings({ DATABASE_HOST: '' }), /DATABASE_HOST must name/);
});
