/**
 * The routes of a project outside a version, as its Worker answers them: each at the path of its file, by the
 * methods it declares and with no token, while the API beside them still asks for one.
 */
import { describe, expect, it, vi } from 'bun:test';

import { defineErrors, nube } from '../../src';
import { createProjectWorker } from '../../src/project';
import type { PlainRoute } from '../../src/project';
import { signStandardWebhook, webhook } from '../../src/webhook';

vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));

const ORIGIN = 'https://clinic.example.test';
const SECRET = `whsec_${new TextEncoder().encode('a secret of the laboratory').toBase64()}`;

const app = nube({
  name: 'clinic',
  namespace: 'clinic',
  title: 'Clinic',
  version: '1',
  origin: ORIGIN,
  tokens: { audience: `${ORIGIN}/mcp` },
  errors: defineErrors({}),
}).build();

const request = async (
  plainRoutes: Record<string, PlainRoute<unknown>>,
  path: string,
  init?: RequestInit,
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
    const routes = { '/hooks/lab-results': { POST: receive } };
    const body = '{"orderId":"ord_1"}';
    const headers = await signStandardWebhook({ id: 'msg_1', payload: body, secret: SECRET });
    expect((await request(routes, '/hooks/lab-results', { method: 'POST', body, headers })).status).toBe(204);
    expect((await request(routes, '/hooks/lab-results', { method: 'POST', body })).status).toBe(401);
  });

  it("answers below the API's base path too, where the operations still ask for a token", async () => {
    const routes = { '/api/webhooks/lab-results': { POST: home } };
    const received = await request(routes, '/api/webhooks/lab-results', { method: 'POST' });
    expect([received.status, await received.text()]).toEqual([200, 'Hello']);
    expect((await request(routes, '/api/webhooks/lab-results')).status).toBe(405);
    expect((await request(routes, '/api/webhooks/samples', { method: 'POST' })).status).toBe(404);
  });

  it('hands the values of its parameters, decoded, to the function that answers it', async () => {
    const echo: PlainRoute<unknown>['POST'] = async (_request, _env, { params }) =>
      await Promise.resolve(Response.json(params));
    const routes = {
      '/webhooks/{provider}/{account}': { POST: echo },
      '/webhooks/{provider}': { GET: echo },
      '/webhooks/status': { GET: home },
      '/api/webhooks/{account}': { POST: echo },
    };
    const sent = await request(routes, '/webhooks/acme/a%20b', { method: 'POST' });
    expect([sent.status, await sent.json()]).toEqual([200, { provider: 'acme', account: 'a b' }]);
    const below = await request(routes, '/api/webhooks/a1', { method: 'POST' });
    expect(await below.json()).toEqual({ account: 'a1' });
    // A fixed path wins, however it is written.
    for (const path of ['/webhooks/status', '/webhooks/%73tatus']) {
      expect(await (await request(routes, path)).text()).toBe('Hello');
    }
    const refused = await request(routes, '/webhooks/acme/a1');
    expect([refused.status, refused.headers.get('allow')]).toEqual([405, 'POST']);
    expect((await request(routes, '/webhooks/acme/')).status).toBe(308);
    for (const path of ['/webhooks//a1', '/webhooks/acme/a%2Fb', '/webhooks/acme/a1/more', '/webhooks']) {
      expect((await request(routes, path, { method: 'POST' })).status).toBe(404);
    }
  });

  it('verifies a webhook with the secret of the account its path names', async () => {
    const receive = webhook<unknown>({
      secret: (_env, { params }) =>
        params.account === 'a1'
          ? SECRET
          : `whsec_${new TextEncoder().encode('another secret here').toBase64()}`,
      handle: (_delivery, _env, { params }) => new Response(params.account),
    });
    const routes = { '/webhooks/{account}': { POST: receive } };
    const headers = await signStandardWebhook({ id: 'msg_1', payload: '{}', secret: SECRET });
    const send = (path: string) => request(routes, path, { method: 'POST', body: '{}', headers });
    expect(await (await send('/webhooks/a1')).text()).toBe('a1');
    expect((await send('/webhooks/a2')).status).toBe(401);
  });

  it('refuses a parameter that could take a path of the API or of another route', async () => {
    const taken = [
      '/{page}',
      '/{page}/more',
      '/api/{page}',
      '/api/{version}/hooks',
      '/v2/{page}',
      '/.well-known/{page}',
    ];
    for (const path of taken) {
      await expect(request({ [path]: { GET: home } }, '/')).rejects.toThrow(`answers ${path} itself`);
    }
    const twice = { '/hooks/{id}': { GET: home }, '/hooks/{name}': { POST: home } };
    await expect(request(twice, '/')).rejects.toThrow('Ambiguous');
    await expect(request({ '/hooks/{id}/{id}': { GET: home } }, '/')).rejects.toThrow('unique and safe');
  });

  it('refuses, as it starts, a path it answers itself and a file that exports no function', async () => {
    for (const path of ['/api', '/api/v1/hooks', '/v1/hooks', '/.well-known/hooks']) {
      await expect(request({ [path]: { GET: home } }, '/')).rejects.toThrow(`answers ${path} itself`);
    }
    const contract = { description: 'List notes.' } as never;
    await expect(request({ '/notes': { GET: contract } }, '/')).rejects.toThrow(
      'GET /notes is outside a version, so its file default-exports a function of the request',
    );
  });
});
