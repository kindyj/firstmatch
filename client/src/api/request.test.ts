import assert from 'node:assert/strict';
import { test } from 'node:test';

import { RefusedError, UnreachableError } from './errors.ts';
import { createApi } from './request.ts';

function apiAnswering(answer: () => Response) {
  const asked: unknown[] = [];
  const send = async (address: string | URL | Request, init?: RequestInit) => {
    asked.push([init?.method, address]);
    return answer();
  };
  return { asked, api: createApi({ base_url: 'https://app.example.test', send }) };
}

test('asks the server below /api, and reads its answer', async () => {
  const reply = { status: 'ok', checked_at: '2026-01-02T03:04:05.000Z' };
  const { api, asked } = apiAnswering(() => Response.json(reply));
  assert.deepEqual(await api.getHealth(), reply);
  assert.deepEqual(asked, [['GET', 'https://app.example.test/api/health']]);
});

test("a refusal has the server's words, or plain ones when it gave none", async () => {
  const refused = (body: BodyInit) => apiAnswering(() => new Response(body, { status: 429 })).api;
  await assert.rejects(
    refused('{"error":"Wait a minute."}').getHealth(),
    (error) =>
      error instanceof RefusedError && error.status === 429 && error.message === 'Wait a minute.',
  );
  await assert.rejects(refused('<html>').getHealth(), { message: /Something went wrong/ });
});

test('no answer is told apart from a refusal', async () => {
  const { api } = apiAnswering(() => {
    throw new TypeError('Failed to fetch');
  });
  await assert.rejects(api.getHealth(), UnreachableError);
});
