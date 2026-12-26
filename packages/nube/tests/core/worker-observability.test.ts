/**
 * What a Worker shows of what it runs: a span for each step, in Workers Traces, and under `vp dev` a line for each
 * thing that finishes and each error whole. A deployed Worker prints neither.
 */
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { defineErrors, nube, t } from '../../src';
import { bindContext, bindRoute } from '../../src/bind';
import { tracing } from '../../src/config/cloudflare-workers';
import { defineContext, defineHandler } from '../../src/core/application/handler';
import { mcp } from '../../src/mcp';
import { createProjectWorker } from '../../src/project';
import { webhook } from '../../src/webhook';

vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));

const ORIGIN = 'https://orders.example.test';
const LOST = 'no carrier for ana@example.test';
const READ_ORDERS = 'orders:orders:read';
const USE_MCP = 'orders:mcp:use';

const base = nube({
  name: 'orders',
  namespace: 'orders',
  title: 'Orders',
  version: '1',
  origin: ORIGIN,
  tokens: {
    audience: `${ORIGIN}/mcp`,
    apiKey: async (key) =>
      key.startsWith('sk_')
        ? { actorId: 'key_1', actorKind: 'service', organizationId: 'org_1', scopes: [READ_ORDERS, USE_MCP] }
        : null,
  },
  errors: defineErrors({}),
});
const app = bindRoute(
  bindContext(
    base,
    defineContext(() => ({ shop: 'acme' }))
  ),
  defineHandler({
    description: 'Read an order.',
    permissions: [READ_ORDERS],
    mcp: 'get_order',
    input: { orderId: t.String({ description: 'The order.' }) },
    output: { orderId: t.String({ description: 'The order.' }) },
    handler: ({ input }) => {
      if (input.orderId === 'lost') {
        throw new RangeError(LOST);
      }
      return { orderId: input.orderId };
    },
  }),
  { method: 'GET', path: '/v1/orders/{orderId}', name: 'getOrder' }
).build();

const observed = (development: boolean) => {
  const spans: string[] = [];
  tracing.enterSpan = (name, work) => {
    spans.push(name);
    return work({ setAttributes: () => {} });
  };
  const printed = vi.spyOn(console, 'info').mockImplementation(() => {});
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const crons = [
    { name: 'sweep', cron: '0 7 * * *', handler: () => {} },
    { name: 'report', cron: '0 7 * * *', handler: () => Promise.reject(new RangeError(LOST)) },
  ];
  const hook = webhook({ secret: () => 'whsec_c2VjcmV0', handle: () => new Response(null) });
  const worker = createProjectWorker(
    app,
    { crons, plainRoutes: { '/hooks/{provider}': { POST: hook } } },
    { development, http: { basePath: '/api' }, transports: [mcp()] }
  );
  const context = { waitUntil: () => {} } as unknown as ExecutionContext;
  const send = async (path: string, init: RequestInit = {}) => {
    const request = new Request(`${ORIGIN}${path}`, {
      ...init,
      headers: { authorization: 'Bearer sk_0123456789', ...init.headers },
    });
    const response = await worker.handler.fetch?.(request as never, {}, context);
    await response?.text();
    return response?.status;
  };
  const readOrder = (orderId: string) => send(`/api/v1/orders/${orderId}`);
  const schedule = async () => {
    const controller = { cron: '0 7 * * *' } as ScheduledController;
    await worker.handler.scheduled?.(controller, {}, context);
  };
  const lines = () => printed.mock.calls.map(([line]) => String(line).replace(/\d+ ms$/, 'N ms'));
  return { readOrder, send, schedule, spans, lines, errors, warnings };
};

afterEach(() => {
  delete tracing.enterSpan;
  vi.restoreAllMocks();
});

describe('what a Worker shows', () => {
  it('has a span for each step of a call and each module of a schedule', async () => {
    const { readOrder, schedule, spans } = observed(false);
    await expect(readOrder('ord_1')).resolves.toBe(200);
    expect(spans).toEqual(['authenticate', 'context', 'handler']);
    spans.length = 0;
    await expect(schedule()).rejects.toThrow(LOST);
    expect(spans).toEqual(['cron sweep', 'cron report']);
  });

  it('prints a line for each and the error whole under vp dev', async () => {
    const { readOrder, schedule, lines, errors, warnings } = observed(true);
    await readOrder('ord_1');
    await readOrder('lost');
    await expect(schedule()).rejects.toThrow(LOST);
    expect(lines()).toEqual([
      'GET /api/v1/orders/{orderId}  ok  N ms',
      'GET /api/v1/orders/{orderId}  500 INTERNAL_ERROR  N ms',
      'cron 0 7 * * *  failed  N ms',
    ]);
    expect(errors.mock.calls.flat().map(String)).toEqual([`RangeError: ${LOST}`, `RangeError: ${LOST}`]);
    expect(warnings).not.toHaveBeenCalled();
  });

  it('prints under vp dev what was refused, each tool a request calls and a webhook by its route', async () => {
    const { send, lines, warnings } = observed(true);
    const callTool = (name: string) =>
      send('/mcp', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name, arguments: { orderId: 'ord_1' } },
        }),
      });
    await send('/api/v1/orders/ord_1', { headers: { authorization: 'Basic a2V5' } });
    await send('/api/v1/orders/ord_1', { headers: { authorization: 'Bearer another' } });
    await send('/api/v1/parcels/ana', {});
    await callTool('get_order');
    await callTool('get_parcel');
    await send('/hooks/acme', { method: 'POST', body: '{}' });
    expect(lines()).toEqual([
      'GET /api/v1/orders/{orderId}  401 UNAUTHORIZED (missing)  N ms',
      'GET /api/v1/orders/{orderId}  401 UNAUTHORIZED (caller)  N ms',
      'GET /api/v1/parcels/ana  404 NOT_FOUND  N ms',
      'tools/call get_order  ok  N ms',
      'POST /mcp  404 NOT_FOUND  N ms',
      'POST /hooks/{provider}  401  N ms',
    ]);
    // The line of a request refused says why; an unsigned delivery answers its sender nothing, so the log does.
    expect(warnings.mock.calls).toEqual([
      [expect.stringMatching(/"nube.webhook.rejected".*"reason":"missing"/)],
    ]);
  });

  it('prints no line once deployed, and no message that may hold data', async () => {
    const { readOrder, schedule, lines, errors, warnings } = observed(false);
    await readOrder('lost');
    await expect(schedule()).rejects.toThrow(LOST);
    expect(lines()).toEqual([]);
    // The platform records what the schedule threw, so only the call's error is logged.
    expect(errors).toHaveBeenCalledTimes(1);
    expect(warnings).toHaveBeenCalledTimes(2);
    const logged = [...errors.mock.calls, ...warnings.mock.calls].flat();
    expect(logged.map((entry) => (entry instanceof Error ? entry.stack : entry)).join('\n')).not.toContain(
      'ana@'
    );
  });
});
