import { describe, expect, it } from 'bun:test';

/**
 * What `meter` declares in `nube.config.ts`. `meter: { queue: true }` gives production the Queue binding
 * `NUBE_USAGE` for `<name>-usage` and, with `meter.ts`, a consumer of it with `<name>-usage-dlq` as its dead
 * letter queue; an environment apart sends after the response.
 */
import { bindings } from 'cf/config';

import { projectOptions, workerConfig } from '../../src/config/options';
import type { NubeOptions } from '../../src/config/options';

const ROOT = '/nonexistent/lookups';
const WORKER = { crons: [], queues: [], mcp: false, plainRoutes: [] };

/** The options of a lookups service that meters through a queue. */
const options = (extra: Partial<NubeOptions> = {}): NubeOptions => ({
  name: 'lookups',
  compatibilityDate: '2026-12-21',
  origin: 'https://lookups.example.test',
  meter: { queue: true },
  ...extra,
});

/** The queue consumers a Worker configuration states. */
const consumers = (config: ReturnType<typeof workerConfig>) =>
  (config.triggers ?? []).filter((trigger) => trigger.type === 'queue');

describe('meter queue', () => {
  it('carries the queue into the application and declares its binding', () => {
    const project = projectOptions(ROOT, options());
    expect(project.application.meter).toEqual({ queue: { binding: 'NUBE_USAGE', name: 'lookups-usage' } });
    expect(project.env.production).toHaveProperty('NUBE_USAGE', bindings.queue({ name: 'lookups-usage' }));
    const config = workerConfig(ROOT, options(), { ...WORKER, meter: true });
    expect(config.env).toHaveProperty('NUBE_USAGE', bindings.queue({ name: 'lookups-usage' }));
  });

  it('declares nothing without queue: true', () => {
    const project = projectOptions(ROOT, options({ meter: {} }));
    expect(project.application.meter).toBeUndefined();
    expect(project.env.production).not.toHaveProperty('NUBE_USAGE');
  });

  it('consumes the queue, with a dead letter queue, when meter.ts forwards usage', () => {
    expect(consumers(workerConfig(ROOT, options(), { ...WORKER, meter: true }))).toEqual([
      expect.objectContaining({
        name: 'lookups-usage',
        deadLetterQueue: 'lookups-usage-dlq',
        maxBatchSize: 100,
        maxRetries: 10,
        retryDelay: 60,
      }),
    ]);
  });

  it('consumes nothing without meter.ts', () => {
    expect(consumers(workerConfig(ROOT, options(), { ...WORKER, meter: false }))).toEqual([]);
  });

  it('sends after the response in an environment apart', () => {
    const staged = options({ environments: { staging: {} } });
    expect(projectOptions(ROOT, staged, 'production', 'staging').application.meter).toBeUndefined();
    const config = workerConfig(ROOT, staged, { ...WORKER, meter: true }, { environment: 'staging' });
    expect(consumers(config)).toEqual([]);
    expect(config.env).not.toHaveProperty('NUBE_USAGE');
  });

  it('refuses the old binding and features with their replacement', () => {
    expect(() => projectOptions(ROOT, options({ meter: { binding: 'USAGE' } as never }))).toThrow(
      /takes only queue: true.*remove binding/v,
    );
  });

  it('refuses an env binding of the same name', () => {
    expect(() =>
      projectOptions(ROOT, options({ env: { NUBE_USAGE: bindings.queue({ name: 'usage' }) } })),
    ).toThrow(/NUBE_USAGE is Nube's own binding/v);
  });

  it('refuses a queue module that consumes the meter queue too', () => {
    expect(() =>
      workerConfig(ROOT, options(), {
        ...WORKER,
        queues: [{ name: 'lookups-usage', consumer: {} }],
        meter: true,
      }),
    ).toThrow(/keep one of them/v);
  });
});
