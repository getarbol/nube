/**
 * What a Worker shows of what it runs: a span for each step, in Workers Traces, and under `vp dev` a line for each
 * thing that finishes and each error whole. A deployed Worker prints neither.
 */
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { defineErrors, nube, t } from '../../src';
import { bindContext, bindRoute } from '../../src/bind';
import { tracing } from '../../src/config/cloudflare-workers';
import { defineContext, defineHandler } from '../../src/core/application/handler';
import { createProjectWorker } from '../../src/project';

vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));

const ORIGIN = 'https://orders.example.test';
const LOST = 'no carrier for ana@example.test';

const base = nube({
  name: 'orders',
  namespace: 'orders',
  title: 'Orders',
  version: '1',
  origin: ORIGIN,
  tokens: {
    audience: `${ORIGIN}/mcp`,
    apiKey: async () => ({ actorId: 'key_1', actorKind: 'service', organizationId: 'org_1', scopes: [] }),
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
    permissions: false,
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
  const worker = createProjectWorker(app, { crons }, { development, http: { basePath: '/api' } });
  const context = { waitUntil: () => {} } as unknown as ExecutionContext;
  const readOrder = async (orderId: string) => {
    const request = new Request(`${ORIGIN}/api/v1/orders/${orderId}`, {
      headers: { authorization: 'Bearer sk_0123456789' },
    });
    const response = await worker.handler.fetch?.(request as never, {}, context);
    return response?.status;
  };
  const schedule = async () => {
    const controller = { cron: '0 7 * * *' } as ScheduledController;
    await worker.handler.scheduled?.(controller, {}, context);
  };
  const lines = () => printed.mock.calls.map(([line]) => String(line).replace(/\d+ ms$/, 'N ms'));
  return { readOrder, schedule, spans, lines, errors, warnings };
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
