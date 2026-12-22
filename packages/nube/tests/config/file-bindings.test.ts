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

import { projectOptions, workerConfig } from '../../src/config/options';
import type { NubeOptions } from '../../src/config/options';

const DISCOVERED = {
  crons: [{ file: 'crons/sweep.ts', cron: '*/15 * * * *' }],
  queues: ['reminders'],
  email: ['help@example.test'],
  mcp: false,
  plainRoutes: [],
  workflows: [{ name: 'fulfil-order', cron: '0 8 * * *' }],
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
  for (const file of ['durable-objects/order-book.ts', 'workflows/fulfil-order.ts', 'queues/reminders.ts']) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), 'export default class {}\n');
  }
  return root;
};

const options = (own: Partial<NubeOptions> = {}): NubeOptions => ({
  name: 'orders',
  compatibilityDate: '2026-12-21',
  origin: 'https://orders.example.test',
  environments: { preview: {}, staging: {} },
  ...own,
});

/** The Worker an environment deploys. */
const deployed = (stated: NubeOptions, environment = 'production') => {
  const root = project();
  const { queues } = projectOptions(root, stated, 'production', environment).worker;
  const discovered = { ...DISCOVERED, queues: DISCOVERED.queues.map((name) => queues?.named(name) ?? name) };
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
        ORDER_BOOK: bindings.durableObject({ worker: 'orders', exportName: 'OrderBook' }),
        REMINDERS: bindings.queue({ name: 'reminders' }),
      },
      exports: {
        OrderBook: exports.durableObject({ storage: 'sqlite' }),
        FulfilOrder: exports.workflow({ name: 'orders-fulfil-order', schedules: '0 8 * * *' }),
      },
      triggers: [
        triggers.scheduled({ schedule: '*/15 * * * *' }),
        triggers.queue({ name: 'reminders' }),
        triggers.email({ addresses: ['help@example.test'] }),
      ],
    });
    expect(ownExports(options())).toEqual({ FULFIL_ORDER: { exportName: 'FulfilOrder' } });
  });

  it('leaves what the configuration states as it is', () => {
    const BOOK = bindings.durableObject({ worker: 'orders', exportName: 'OrderBook' });
    const QUEUE = bindings.queue({ name: 'reminders' });
    const FulfilOrder = exports.workflow({ name: 'fulfilment' });
    const own = [
      triggers.queue({ name: 'reminders', maxBatchSize: 10 }),
      triggers.email({ addresses: ['*@example.test'] }),
    ];
    const stated = deployed(options({ env: { BOOK, QUEUE }, exports: { FulfilOrder }, triggers: own }));
    expect(stated.env).toEqual({ BOOK, QUEUE });
    expect(stated.exports).toMatchObject({ FulfilOrder });
    expect(stated.triggers).toEqual([...own, triggers.scheduled({ schedule: '*/15 * * * *' })]);
  });

  it('is its own in an environment apart, on no schedule and for no address', () => {
    const expected = {
      exports: { FulfilOrder: exports.workflow({ name: 'orders-staging-fulfil-order' }) },
      triggers: [triggers.queue({ name: 'reminders-staging' })],
    };
    const staged = deployed(options(), 'staging');
    expect(staged).toMatchObject(expected);
    expect(staged.env).toMatchObject({
      ORDER_BOOK: { worker: 'orders-staging' },
      REMINDERS: { name: 'reminders-staging' },
    });
    // A queue the options bind and `queues/` consumes is the environment's own too, under the stated key.
    const QUEUE = bindings.queue({ name: 'reminders' });
    expect(deployed(options({ env: { QUEUE } }), 'staging').env).toMatchObject({
      QUEUE: { name: 'reminders-staging' },
    });
    const NEXT = bindings.queue({ name: 'reminders-next' });
    const environments = { staging: { env: { QUEUE: NEXT } } };
    expect(deployed(options({ env: { QUEUE }, environments }), 'staging').env).toMatchObject({ QUEUE: NEXT });
  });

  it("runs no Workflow and consumes no queue in a Worker Preview, which would reach production's", () => {
    expect(deployed(options(), 'preview')).toEqual({
      env: {},
      exports: { OrderBook: exports.durableObject({ storage: 'sqlite' }) },
      triggers: [],
    });
    expect(ownExports(options(), 'preview')).toEqual({
      ORDER_BOOK: { exportName: 'OrderBook' },
      FULFIL_ORDER: { missing: expect.stringContaining('a Worker Preview has no Workflows of its own') },
      REMINDERS: { missing: expect.stringContaining('a Worker Preview consumes no queue') },
    });
    const environments = { preview: { env: { REMINDERS: bindings.queue({ name: 'trial' }) } } };
    expect(ownExports(options({ environments }), 'preview')).not.toHaveProperty('REMINDERS');
  });

  it('refuses a binding of the same name and a compatibility date without own exports', () => {
    expect(() => ownExports(options({ env: { FULFIL_ORDER: bindings.kv() } }))).toThrow(
      'FULFIL_ORDER is the binding of workflows/fulfil-order.ts: remove it from env.'
    );
    expect(() => ownExports(options({ compatibilityDate: '2025-06-01' }))).toThrow(
      'workflows/fulfil-order.ts needs compatibilityDate 2025-11-17 or later'
    );
  });
});
