/**
 * What an environment apart from production inherits of its bindings: nothing that reaches production's data. It
 * states its own stores; a binding to the service's own classes follows the environment's Worker, and a Worker
 * Preview reads its own from `exports`, since by name Cloudflare binds what production deployed.
 */
import { bindings } from 'cf/config';
import { describe, expect, it } from 'vite-plus/test';

import { projectOptions, workerConfig } from '../../src/config/options';
import type { NubeOptions } from '../../src/config/options';

const ROOT = '/nonexistent/lookups';
const WORKER = { crons: [], queues: [], mcp: false, plainRoutes: [] };
type Env = NonNullable<NubeOptions['env']>;

/** A service with these bindings and two environments apart, each stating `own`. */
const options = (env: Env, own: Env = {}): NubeOptions => ({
  name: 'lookups',
  compatibilityDate: '2026-12-21',
  origin: 'https://lookups.example.test',
  env,
  environments: { preview: { env: own }, staging: { env: own } },
});
/** The bindings an environment's Worker is deployed with. */
const deployed = (stated: NubeOptions, environment: string) =>
  workerConfig(ROOT, stated, WORKER, { environment }).env as Record<string, unknown>;

/** Bindings to the service's own class and entrypoint, by its Worker's name. */
const OWN: Env = {
  SCHEDULES: bindings.durableObject({ worker: 'lookups', exportName: 'DaySchedule' }),
  DIRECTORY: bindings.worker({ worker: 'lookups', exportName: 'Directory', props: { source: 'api' } }),
};

describe('the bindings of an environment apart', () => {
  it.each<[string, Env[string], RegExp]>([
    ['a D1 database by id', bindings.d1({ id: 'd1' }), /the shared d1 store, which holds production's data/],
    ['a D1 database by name', bindings.d1({ name: 'notes' }), /the shared d1 store/],
    ['a KV namespace by id', bindings.kv({ id: 'kv' }), /the shared kv store/],
    ['a Hyperdrive configuration', bindings.hyperdrive({ id: 'hd' }), /the shared hyperdrive store/],
    ['a queue', bindings.queue({ name: 'emails' }), /the shared queue/],
    ['a Vectorize index', bindings.vectorize({ name: 'notes' }), /the shared vectorize binding/],
    ['a pipeline', bindings.pipeline({ streamId: 'capture' }), /the shared pipeline binding/],
    ['a private network service', bindings.vpcService({ id: 'db' }), /the shared vpc-service binding/],
    [
      'an analytics dataset',
      bindings.analyticsEngineDataset({ name: 'usage' }),
      /the shared analytics-engine-dataset binding/,
    ],
    [
      'a Workflow',
      bindings.workflow({ name: 'import', worker: 'lookups', exportName: 'Import' }),
      /the shared workflow binding/,
    ],
    [
      "another Worker's Durable Objects",
      bindings.durableObject({ worker: 'rooms', exportName: 'Room' }),
      /the shared durable-object binding/,
    ],
    [
      "another Worker's entrypoint",
      bindings.worker({ worker: 'billing', exportName: 'Ledger' }),
      /the shared entrypoint Ledger, which no token guards/,
    ],
  ])('refuses to inherit %s until the environment states its own', (_, binding, message) => {
    for (const environment of ['preview', 'staging']) {
      expect(() => deployed(options({ SHARED: binding }), environment)).toThrow(message);
      expect(() => deployed(options({ SHARED: binding }), environment)).toThrow(
        `Declare the environment's own SHARED in environments.${environment}.env, or SHARED: false to leave it out.`
      );
      expect(deployed(options({ SHARED: binding }, { SHARED: false }), environment)).toEqual({});
      expect(deployed(options({ SHARED: binding }, { SHARED: bindings.kv() }), environment)).toEqual({
        SHARED: bindings.kv(),
      });
    }
    expect(deployed(options({ SHARED: binding }), 'production')).toEqual({ SHARED: binding });
  });

  it('inherits what names no data, and the stores a deployment creates', () => {
    const env: Env = {
      AI: bindings.ai(),
      NAME: bindings.text('Lookups'),
      CACHE: bindings.kv(),
      PRICING: bindings.worker({ worker: 'pricing' }),
      FILES: bindings.r2({ name: 'lookups-files' }),
    };
    expect(deployed(options(env), 'staging')).toEqual({
      ...env,
      FILES: bindings.r2({ name: 'lookups-files-staging' }),
    });
  });

  it("names the environment's own Worker in a binding to its own classes", () => {
    const env = deployed(options(OWN), 'staging');
    expect(env['SCHEDULES']).toMatchObject({ worker: 'lookups-staging', exportName: 'DaySchedule' });
    expect(env['DIRECTORY']).toMatchObject({ worker: 'lookups-staging', exportName: 'Directory' });
    expect(projectOptions(ROOT, options(OWN), 'production', 'staging').worker.ownExports).toEqual({});
  });

  it('has a Worker Preview read its own classes from exports, never from the deployed Worker', () => {
    expect(deployed(options(OWN), 'preview')).toEqual({});
    const project = projectOptions(ROOT, options(OWN), 'production', 'preview');
    expect(project.worker.ownExports).toEqual({
      SCHEDULES: { exportName: 'DaySchedule' },
      DIRECTORY: { exportName: 'Directory', props: { source: 'api' } },
    });
    // The generated Env still types them.
    expect(Object.keys(project.env.production)).toEqual(['SCHEDULES', 'DIRECTORY']);
    const early = { ...options(OWN), compatibilityDate: '2025-06-01' };
    expect(() => projectOptions(ROOT, early, 'production', 'preview')).toThrow(
      /SCHEDULES, DIRECTORY needs compatibilityDate 2025-11-17 or later/
    );
  });
});
