/**
 * A Workflow class as the Worker exports it: its steps run and answer as Cloudflare runs them, each in a span, a
 * failed attempt is logged with its stack, and `this.env` holds the Worker's own exports.
 */
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { nube, standardErrors } from '../../src';
import { tracing, WorkflowEntrypoint } from '../../src/config/cloudflare-workers';
import { createWorker } from '../../src/workers/runtime';

vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));

interface Env {
  ORDER_BOOK: { charge: (orderId: string) => string };
}
interface Steps {
  do: (name: string, ...rest: unknown[]) => Promise<unknown>;
  sleep: (name: string, duration: string) => Promise<void>;
}

/** Charges an order, waits and ships it. */
class FulfilOrder extends WorkflowEntrypoint<Env> {
  async run({ payload }: { payload: { orderId: string } }, step: Steps) {
    const receipt = await step.do('charge', async () => this.env.ORDER_BOOK.charge(payload.orderId));
    await step.sleep('wait for the carrier', '1 hour');
    await step.do('ship', { retries: { limit: 1 } }, async () => {
      if (payload.orderId === 'ord_lost') {
        throw new RangeError('no carrier for ana@example.test');
      }
    });
    return receipt;
  }
}

const app = nube<Env>({
  name: 'orders',
  namespace: 'orders',
  title: 'Orders',
  version: '1',
  origin: 'https://orders.example.test',
  tokens: { audience: 'https://orders.example.test/mcp' },
  errors: standardErrors,
}).build();

/** Runs the exported class once with steps that call their work, and answers what was observed. */
const fulfil = async (orderId: string) => {
  const spans: string[] = [];
  const slept: string[] = [];
  tracing.enterSpan = (name, work) => {
    spans.push(name);
    return work({ setAttributes: () => {} });
  };
  const own = {
    exports: { OrderBook: { charge: (id: string) => `receipt of ${id}` } },
    bindings: { ORDER_BOOK: { exportName: 'OrderBook' } },
  };
  const Exported = createWorker(app, { own }).workflow('fulfil-order', FulfilOrder);
  const steps: Steps = {
    do: async (_name, ...rest) => {
      const work = rest.at(-1) as (context: object) => Promise<unknown>;
      return await work({ attempt: 1 });
    },
    sleep: async (name) => {
      slept.push(name);
    },
  };
  const outcome = await new Exported({} as never, {} as never)
    .run({ payload: { orderId } }, steps)
    .catch((error: unknown) => error);
  return { outcome, spans, slept };
};

afterEach(() => {
  delete tracing.enterSpan;
  vi.restoreAllMocks();
});

describe('an exported Workflow', () => {
  it("runs its steps in spans of their own, with the Worker's own bindings", async () => {
    await expect(fulfil('ord_1')).resolves.toEqual({
      outcome: 'receipt of ord_1',
      spans: ['step charge', 'step ship'],
      slept: ['wait for the carrier'],
    });
  });

  it('logs a failed attempt with its stack, and lets Workflows retry it', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const lines = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { outcome } = await fulfil('ord_lost');
    expect(outcome).toBeInstanceOf(RangeError);
    const [[logged]] = errors.mock.calls as [[Error]];
    expect(`${logged}`).toMatch(/^RangeError: Unexpected in workflow fulfil-order\./);
    expect(logged.stack).toContain('workflows.test.ts');
    expect(JSON.parse(String(lines.mock.calls[0]?.[0]))).toEqual({
      event: 'nube.workflow.step_failed',
      surface: 'workflow fulfil-order',
      step: 'ship',
    });
    expect(JSON.stringify([logged.stack, lines.mock.calls])).not.toContain('ana@example');
  });
});
