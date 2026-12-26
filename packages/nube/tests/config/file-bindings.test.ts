/**
 * What a file in `durable-objects/`, `workflows/`, `queues/` or `email/` gives a Worker with nothing declared: the
 * class it exports, the binding `env` holds and the trigger that runs it. Environments apart keep production's
 * schedules, messages and data out.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { bindings, exports, triggers } from 'cf/config';
import { afterEach, describe, expect, it } from 'vite-plus/test';

import { queueName } from '../../src/config/file-bindings';
import { projectOptions, workerConfig } from '../../src/config/options';
import type { NubeOptions } from '../../src/config/options';

const DISCOVERED = {
  crons: [{ file: 'crons/sweep.ts', cron: '*/15 * * * *' }],
  queues: [{ name: 'reminders', consumer: {} }],
  email: ['help@example.test'],
  mcp: false,
  plainRoutes: [],
  workflows: [{ name: 'process-lab-request', cron: '0 8 * * *' }],
};

const made: string[] = [];
afterEach(() => {
  for (const directory of made.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

/** A project with one Durable Object, one Workflow and one queue. */
const project = () => {
  const root = mkdtempSync(join(tmpdir(), 'nube-classes-'));
  made.push(root);
  for (const file of [
    'durable-objects/health-records.ts',
    'workflows/process-lab-request.ts',
    'queues/reminders.ts',
  ]) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), 'export default class {}\n');
  }
  return root;
};

const options = (own: Partial<NubeOptions> = {}): NubeOptions => ({
  name: 'clinic',
  compatibilityDate: '2026-12-21',
  origin: 'https://clinic.example.test',
  environments: { preview: {}, staging: {} },
  ...own,
});

/** The Worker an environment deploys. */
const deployed = (stated: NubeOptions, environment = 'production') => {
  const root = project();
  const { queues } = projectOptions(root, stated, 'production', environment).worker;
  const discovered = {
    ...DISCOVERED,
    queues: DISCOVERED.queues.map(({ name, consumer }) => ({ name: queues?.named(name) ?? name, consumer })),
  };
  const {
    env,
    exports: declared,
    triggers: events,
  } = workerConfig(root, stated, discovered, { environment });
  return { env, exports: declared, triggers: events };
};

/** The bindings the Worker of an environment takes from its own exports. */
const ownExports = (stated: NubeOptions, environment = 'production') =>
  projectOptions(project(), stated, 'production', environment).worker.ownExports;

describe('what a file gives its Worker', () => {
  it('is its class, its binding and its trigger, under its name', () => {
    expect(deployed(options())).toEqual({
      env: {
        HEALTH_RECORDS: bindings.durableObject({ worker: 'clinic', exportName: 'HealthRecords' }),
        REMINDERS: bindings.queue({ name: 'clinic-reminders' }),
      },
      exports: {
        HealthRecords: exports.durableObject({ storage: 'sqlite' }),
        ProcessLabRequest: exports.workflow({ name: 'clinic-process-lab-request', schedules: '0 8 * * *' }),
      },
      triggers: [
        triggers.scheduled({ schedule: '*/15 * * * *' }),
        triggers.queue({ name: 'clinic-reminders' }),
        triggers.email({ addresses: ['help@example.test'] }),
      ],
    });
    expect(ownExports(options())).toEqual({ PROCESS_LAB_REQUEST: { exportName: 'ProcessLabRequest' } });
  });

  it('leaves what the configuration states as it is', () => {
    const RECORDS = bindings.durableObject({ worker: 'clinic', exportName: 'HealthRecords' });
    const QUEUE = bindings.queue({ name: 'clinic-reminders' });
    const ProcessLabRequest = exports.workflow({ name: 'lab-requests' });
    const own = [
      triggers.queue({ name: 'clinic-reminders', maxBatchSize: 10 }),
      triggers.email({ addresses: ['*@example.test'] }),
    ];
    const stated = deployed(
      options({ env: { RECORDS, QUEUE }, exports: { ProcessLabRequest }, triggers: own })
    );
    expect(stated.env).toEqual({ RECORDS, QUEUE });
    expect(stated.exports).toMatchObject({ ProcessLabRequest });
    expect(stated.triggers).toEqual([...own, triggers.scheduled({ schedule: '*/15 * * * *' })]);
  });

  it('is its own in an environment apart, on no schedule and for no address', () => {
    const expected = {
      exports: { ProcessLabRequest: exports.workflow({ name: 'clinic-staging-process-lab-request' }) },
      triggers: [triggers.queue({ name: 'clinic-staging-reminders' })],
    };
    const staged = deployed(options(), 'staging');
    expect(staged).toMatchObject(expected);
    expect(staged.env).toMatchObject({
      HEALTH_RECORDS: { worker: 'clinic-staging' },
      REMINDERS: { name: 'clinic-staging-reminders' },
    });
    // A queue the options bind and `queues/` consumes is the environment's own too, under the stated key.
    const QUEUE = bindings.queue({ name: 'clinic-reminders' });
    expect(deployed(options({ env: { QUEUE } }), 'staging').env).toMatchObject({
      QUEUE: { name: 'clinic-staging-reminders' },
    });
    const NEXT = bindings.queue({ name: 'reminders-next' });
    const environments = { staging: { env: { QUEUE: NEXT } } };
    expect(deployed(options({ env: { QUEUE }, environments }), 'staging').env).toMatchObject({ QUEUE: NEXT });
  });

  it('gives a queue the settings its file states', () => {
    const consumer = { maxBatchSize: 10, deadLetterQueue: 'clinic-reminders-dead' };
    const discovered = { ...DISCOVERED, queues: [{ name: 'clinic-reminders', consumer }] };
    const { triggers: events } = workerConfig(project(), options(), discovered);
    expect(events).toContainEqual(triggers.queue({ name: 'clinic-reminders', ...consumer }));
  });

  it('consumes the queue that env binds under its name, such as one that existed before', () => {
    const REMINDERS = bindings.queue({ name: 'old-reminders' });
    expect(deployed(options({ env: { REMINDERS } })).triggers).toContainEqual(
      triggers.queue({ name: 'old-reminders' })
    );
  });

  it('refuses a queue whose name an account cannot take', () => {
    expect(() => queueName('clinic', 'r'.repeat(60), { name: 'production', apart: false })).toThrow(
      'longer than the 63 characters'
    );
  });

  it("runs no Workflow and consumes no queue in a Worker Preview, which would reach production's", () => {
    expect(deployed(options(), 'preview')).toEqual({
      env: {},
      exports: { HealthRecords: exports.durableObject({ storage: 'sqlite' }) },
      triggers: [],
    });
    expect(ownExports(options(), 'preview')).toEqual({
      HEALTH_RECORDS: { exportName: 'HealthRecords' },
      PROCESS_LAB_REQUEST: {
        missing: expect.stringContaining('a Worker Preview has no Workflows of its own'),
      },
      REMINDERS: { missing: expect.stringContaining('a Worker Preview consumes no queue') },
    });
    const environments = { preview: { env: { REMINDERS: bindings.queue({ name: 'trial' }) } } };
    expect(ownExports(options({ environments }), 'preview')).not.toHaveProperty('REMINDERS');
  });

  it('refuses a binding of the same name and a compatibility date without own exports', () => {
    expect(() => ownExports(options({ env: { PROCESS_LAB_REQUEST: bindings.kv() } }))).toThrow(
      'PROCESS_LAB_REQUEST is the binding of workflows/process-lab-request.ts: remove it from env.'
    );
    expect(() => ownExports(options({ compatibilityDate: '2025-06-01' }))).toThrow(
      'workflows/process-lab-request.ts needs compatibilityDate 2025-11-17 or later'
    );
  });
});
