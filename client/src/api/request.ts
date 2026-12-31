import type { HealthReply } from '@firstmatch/shared';
import { errorReplySchema, healthReplySchema } from '@firstmatch/shared';

import { RefusedError, UnreachableError } from './errors.ts';

export interface Api {
  getHealth(): Promise<HealthReply>;
}

interface ApiOptions {
  /** Where the server is, with no slash at the end. Empty for the website's own server. */
  base_url: string;
  /** A test passes its own in place of `fetch`. */
  send?: typeof fetch;
}

/** Calls the server's routes below `base_url`. Every call the client makes goes through here. */
export function createApi({ base_url, send = fetch }: ApiOptions): Api {
  async function call(method: string, path: string, body?: unknown): Promise<Response> {
    const sent_body =
      body === undefined
        ? {}
        : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
    let response: Response;
    try {
      response = await send(`${base_url}/api${path}`, { method, ...sent_body });
    } catch (cause) {
      throw new UnreachableError(cause);
    }
    if (response.ok) return response;
    throw new RefusedError(response.status, await readErrorWords(response));
  }

  return {
    async getHealth() {
      return healthReplySchema.parse(await (await call('GET', '/health')).json());
    },
  };
}

/** The server's own words, or none when something in front of it answered instead. */
async function readErrorWords(response: Response): Promise<string | undefined> {
  const reply: unknown = await response.json().catch(() => undefined);
  return errorReplySchema.safeParse(reply).data?.error;
}
