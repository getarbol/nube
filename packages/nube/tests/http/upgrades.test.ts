/**
 * A project's WebSocket upgrades: a request with `Upgrade: websocket` below the base path reaches its
 * `upgrades/` handler on an admitted origin, another origin answers `NOT_FOUND` without reaching it, and a
 * handler that throws answers `INTERNAL_ERROR` as a problem with the request's id.
 */

import { describe, expect, it, vi } from 'bun:test';

import { t } from '../../src';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import { ok } from '../../src/core/errors/result';
import { createProjectWorker } from '../../src/project';

vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));

const ORIGIN = 'https://rooms.example.test';

/** A rooms service with one route, so the socket's path shares the API's base path. */
const application = () =>
  registerOperation(
    nube<Record<string, string>>({
      name: 'rooms',
      namespace: 'rooms',
      title: 'Rooms',
      version: '1',
      origin: ORIGIN,
      tokens: { audience: `${ORIGIN}/mcp` },
      errors: defineErrors({}),
    }),
    'listRooms',
    {
      scope: 'rooms:rooms:read',
      title: 'List rooms',
      description: 'List the rooms of the organization.',
      effect: 'read',
      input: t.Object({}, { additionalProperties: false }),
      output: t.Object({ count: t.Number() }, { additionalProperties: false }),
      http: { method: 'GET', path: '/v1/rooms' },
    },
    async () => ok({ count: 0 }),
  ).build();

/** The project Worker's fetch with one socket at `/v1/rooms/{roomId}/live`. */
const worker = (
  socket: (request: Request, env: unknown, params: Readonly<Record<string, string>>) => Response,
) => {
  const runtime = createProjectWorker(
    application(),
    { upgrades: { '/v1/rooms/{roomId}/live': socket } },
    { http: { origins: [ORIGIN] } },
  );
  const fetch = runtime.handler.fetch as (request: Request, env: unknown, ctx: unknown) => Promise<Response>;
  return (url: string) =>
    fetch(new Request(url, { headers: { upgrade: 'websocket' } }), {}, { waitUntil: () => undefined });
};

describe('project upgrades', () => {
  it('hands an upgrade on an admitted origin to its socket, with the path parameters', async () => {
    const socket = vi.fn((_request: Request, _env: unknown, params: Readonly<Record<string, string>>) =>
      Response.json({ room: params.roomId }),
    );
    const response = await worker(socket)(`${ORIGIN}/api/v1/rooms/room_7/live`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ room: 'room_7' });
    expect(response.headers.get('x-request-id')).toBeTruthy();
  });

  it('refuses a socket at the address of a route', () => {
    const upgrades = { '/v1/rooms': () => new Response('socket') };
    expect(() => createProjectWorker(application(), { upgrades })).toThrow(
      'Duplicate operation route: GET /v1/rooms',
    );
  });

  it('answers NOT_FOUND to another origin without reaching the socket', async () => {
    const socket = vi.fn(() => new Response('socket'));
    const response = await worker(socket)('https://other.example.test/api/v1/rooms/room_7/live');
    expect(response.status).toBe(404);
    expect(socket).not.toHaveBeenCalled();
  });

  it('answers INTERNAL_ERROR as a problem when the socket throws', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const response = await worker(() => {
        throw new Error('The ticket store is down.');
      })(`${ORIGIN}/api/v1/rooms/room_7/live`);
      expect(response.status).toBe(500);
      expect(response.headers.get('content-type')).toBe('application/problem+json');
      const body = (await response.json()) as { code: string; requestId: string };
      expect(body.code).toBe('INTERNAL_ERROR');
      expect(body.requestId).toBe<unknown>(response.headers.get('x-request-id'));
      expect(JSON.stringify(body)).not.toContain('ticket store');
    } finally {
      quiet.mockRestore();
    }
  });
});
