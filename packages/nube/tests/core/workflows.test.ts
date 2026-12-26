/**
 * A Workflow class as the Worker exports it: its steps run and answer as Cloudflare runs them, each in a span, a
 * failed attempt is logged with its stack, and `this.env` holds the Worker's own exports.
 */
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { nube, standardErrors } from '../../src';
import { tracing, WorkflowEntrypoint } from '../../src/config/cloudflare-workers';
import { createWorker } from '../../src/workers/runtime';
import { known } from '../ids';

vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));

/** A request of a lab test, and one whose result never comes. */
const [REQUEST, GONE] = [known.labRequest(1), known.labRequest(2)];

interface Env {
  HEALTH_RECORDS: { ask: (requestId: string) => string };
}
interface Steps {
  do: (name: string, ...rest: unknown[]) => Promise<unknown>;
  sleep: (name: string, duration: string) => Promise<void>;
}

/** Asks the payer, waits for the laboratory and writes the report. */
class ProcessLabRequest extends WorkflowEntrypoint<Env> {
  async run({ payload }: { payload: { requestId: string } }, step: Steps) {
    const coverage = await step.do('ask the payer', async () =>
      this.env.HEALTH_RECORDS.ask(payload.requestId)
    );
    await step.sleep('wait for the laboratory', '1 hour');
    await step.do('write the report', { retries: { limit: 1 } }, async () => {
      if (payload.requestId === GONE) {
        throw new RangeError('no result of ana@example.test');
      }
    });
    return coverage;
  }
}

const app = nube<Env>({
  name: 'clinic',
  namespace: 'clinic',
  title: 'Clinic',
  version: '1',
  origin: 'https://clinic.example.test',
  tokens: { audience: 'https://clinic.example.test/mcp' },
  errors: standardErrors,
}).build();

/** Runs the exported class once with steps that call their work, and answers what was observed. */
const processed = async (requestId: string) => {
  const spans: string[] = [];
  const slept: string[] = [];
  tracing.enterSpan = (name, work) => {
    spans.push(name);
    return work({ setAttributes: () => {} });
  };
  const own = {
    exports: { HealthRecords: { ask: (id: string) => `coverage of ${id}` } },
    bindings: { HEALTH_RECORDS: { exportName: 'HealthRecords' } },
  };
  const Exported = createWorker(app, { own }).workflow('process-lab-request', ProcessLabRequest);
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
    .run({ payload: { requestId } }, steps)
    .catch((error: unknown) => error);
  return { outcome, spans, slept };
};

afterEach(() => {
  delete tracing.enterSpan;
  vi.restoreAllMocks();
});

describe('an exported Workflow', () => {
  it("runs its steps in spans of their own, with the Worker's own bindings", async () => {
    await expect(processed(REQUEST)).resolves.toEqual({
      outcome: `coverage of ${REQUEST}`,
      spans: ['step ask the payer', 'step write the report'],
      slept: ['wait for the laboratory'],
    });
  });

  it('logs a failed attempt with its stack, and lets Workflows retry it', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const lines = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { outcome } = await processed(GONE);
    expect(outcome).toBeInstanceOf(RangeError);
    const [[logged]] = errors.mock.calls as [[Error]];
    expect(`${logged}`).toMatch(/^RangeError: Unexpected in workflow process-lab-request\./);
    expect(logged.stack).toContain('workflows.test.ts');
    expect(JSON.parse(String(lines.mock.calls[0]?.[0]))).toEqual({
      event: 'nube.workflow.step_failed',
      surface: 'workflow process-lab-request',
      step: 'write the report',
    });
    expect(JSON.stringify([logged.stack, lines.mock.calls])).not.toContain('ana@example');
  });
});
