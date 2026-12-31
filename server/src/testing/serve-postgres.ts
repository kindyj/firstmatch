import { once } from 'node:events';
import { createServer, type AddressInfo, type Socket } from 'node:net';
import { TLSSocket } from 'node:tls';

import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

const SSL_REQUEST_LENGTH = 8;
/** "You are signed in", and "send your first statement". */
const SIGNED_IN = Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 0]);
const READY = Buffer.from([0x5a, 0, 0, 0, 5, 0x49]);

/**
 * A PostgreSQL that the server can reach as it reaches the host's: over the network, with TLS, and
 * with the two logins given, neither an admin. It takes any password. All connections share one
 * session, so it is for one request at a time.
 */
export async function servePostgres(
  certificate: { cert: string; key: string | Buffer },
  { owner, app }: { owner: string; app: string },
) {
  const instance = await PGlite.create();
  const [owner_name, app_name] = [owner, app].map((user) => pg.escapeIdentifier(user));
  await instance.exec(`CREATE ROLE ${owner_name} LOGIN; CREATE ROLE ${app_name} LOGIN;
    GRANT ALL ON SCHEMA public TO ${owner_name}; GRANT USAGE ON SCHEMA public TO ${app_name};`);

  const signIn = async (startup: Buffer) => {
    // The startup message is pairs of a name and its value, each ended by a zero.
    const words = startup.toString('utf8', 8).split('\0');
    const user = words[words.indexOf('user') + 1] ?? '';
    await instance.exec(`SET SESSION AUTHORIZATION ${pg.escapeIdentifier(user)}`);
    return Buffer.concat([SIGNED_IN, READY]);
  };

  const sockets = new Set<Socket>();
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on('error', () => {});
    socket.once('close', () => sockets.delete(socket));
    socket.once('data', (first) => {
      if (first.length !== SSL_REQUEST_LENGTH) {
        socket.destroy();
        return;
      }
      socket.write('S');
      const secure = new TLSSocket(socket, { isServer: true, ...certificate });
      secure.on('error', () => {});
      let has_signed_in = false;
      let unread = Buffer.alloc(0);
      let turn = Promise.resolve();
      secure.on('data', (chunk: Buffer) => {
        turn = turn.then(async () => {
          unread = Buffer.concat([unread, chunk]);
          const end = endOfWhole(unread, has_signed_in);
          if (end === 0) return;
          const messages = unread.subarray(0, end);
          unread = unread.subarray(end);
          secure.write(
            has_signed_in ? await instance.execProtocolRaw(messages) : await signIn(messages),
          );
          has_signed_in = true;
        });
        turn.catch((error: unknown) => secure.destroy(error instanceof Error ? error : undefined));
      });
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  return {
    port: (server.address() as AddressInfo).port,
    async stop() {
      sockets.forEach((socket) => socket.destroy());
      server.close();
      await once(server, 'close');
      await instance.close();
    },
  };
}

/** Where the last whole message ends. Only the first one has no letter in front of its length. */
function endOfWhole(bytes: Buffer, has_letter: boolean): number {
  const start = has_letter ? 1 : 0;
  let end = 0;
  while (bytes.length >= end + start + 4) {
    const next = end + start + bytes.readInt32BE(end + start);
    if (next > bytes.length) break;
    end = next;
    if (!has_letter) break;
  }
  return end;
}
