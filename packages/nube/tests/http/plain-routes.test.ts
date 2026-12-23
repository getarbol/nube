/**
 * The routes of a project outside a version, as its Worker answers them: each at the path of its file, by the methods
 * it declares and with no token, while the API beside them still asks for one.
 */
import { describe, expect, it, vi } from 'vite-plus/test';

import { defineErrors, nube } from '../../src';
import { createProjectWorker } from '../../src/project';
import type { PlainRoute } from '../../src/project';
import { signStandardWebhook, webhook } from '../../src/webhook';

vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));

const ORIGIN = 'https://orders.example.test';
const SECRET = `whsec_${btoa('a secret of the payment provider')}`;

const app = nube({
  name: 'orders',
  namespace: 'orders',
  title: 'Orders',
  version: '1',
  origin: ORIGIN,
  tokens: { audience: `${ORIGIN}/mcp` },
  errors: defineErrors({}),
}).build();

const request = async (
  plainRoutes: Record<string, PlainRoute<unknown>>,
  path: string,
  init?: RequestInit
) => {
  const worker = createProjectWorker(app, { plainRoutes }, { http: { basePath: '/api' } });
  const context = { waitUntil: () => {} } as unknown as ExecutionContext;
  const response = await worker.handler.fetch?.(new Request(`${ORIGIN}${path}`, init) as never, {}, context);
  return response as Response;
};

const home = async () => await Promise.resolve(new Response('Hello'));

describe('a route outside a version', () => {
  it('answers without a token the methods its files declare, and refuses the others', async () => {
    const routes = { '/': { GET: home }, '/status': { GET: home } };
    const landing = await request(routes, '/');
    expect([landing.status, await landing.text()]).toEqual([200, 'Hello']);
    const refused = await request(routes, '/status', { method: 'POST' });
    expect([refused.status, refused.headers.get('allow')]).toEqual([405, 'GET, HEAD']);
    const moved = await request(routes, '/status/');
    expect([moved.status, moved.headers.get('location')]).toEqual([308, `${ORIGIN}/status`]);
    expect((await request(routes, '/other')).status).toBe(404);
  });

  it('receives a webhook its sender signed, and none that is not', async () => {
    const receive = webhook<unknown>({
      secret: () => SECRET,
      handle: () => new Response(null, { status: 204 }),
    });
    const routes = { '/hooks/payments': { POST: receive } };
    const body = '{"orderId":"ord_1"}';
    const headers = await signStandardWebhook({ id: 'msg_1', payload: body, secret: SECRET });
    expect((await request(routes, '/hooks/payments', { method: 'POST', body, headers })).status).toBe(204);
    expect((await request(routes, '/hooks/payments', { method: 'POST', body })).status).toBe(401);
  });

  it("answers below the API's base path too, where the operations still ask for a token", async () => {
    const routes = { '/api/webhooks/payments': { POST: home } };
    const received = await request(routes, '/api/webhooks/payments', { method: 'POST' });
    expect([received.status, await received.text()]).toEqual([200, 'Hello']);
    expect((await request(routes, '/api/webhooks/payments')).status).toBe(405);
    expect((await request(routes, '/api/webhooks/refunds', { method: 'POST' })).status).toBe(404);
  });

  it('refuses, as it starts, a path it answers itself and a file that exports no function', async () => {
    for (const path of ['/api', '/api/v1/hooks', '/v1/hooks', '/.well-known/hooks']) {
      await expect(request({ [path]: { GET: home } }, '/')).rejects.toThrow(`answers ${path} itself`);
    }
    const contract = { description: 'List notes.' } as never;
    await expect(request({ '/notes': { GET: contract } }, '/')).rejects.toThrow(
      'GET /notes is outside a version, so its file default-exports a function of the request'
    );
  });
});
