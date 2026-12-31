import { describe, expect, it } from 'bun:test';

/**
 * What an environment apart from production inherits of its bindings: nothing that reaches production's data.
 * It states its own stores; a binding to the service's own classes follows the environment's Worker, and a
 * Worker Preview reads its own from `exports`, since by name Cloudflare binds what production deployed.
 */
import { bindings } from 'cf/config';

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
    ['a D1 database by id', bindings.d1({ id: 'd1' }), /the shared d1 store, which holds production's data/v],
    ['a D1 database by name', bindings.d1({ name: 'notes' }), /the shared d1 store/v],
    ['a KV namespace by id', bindings.kv({ id: 'kv' }), /the shared kv store/v],
    ['a Hyperdrive configuration', bindings.hyperdrive({ id: 'hd' }), /the shared hyperdrive store/v],
    ['a queue', bindings.queue({ name: 'emails' }), /the shared queue/v],
    ['a Vectorize index', bindings.vectorize({ name: 'notes' }), /the shared vectorize binding/v],
    ['a pipeline', bindings.pipeline({ streamId: 'capture' }), /the shared pipeline binding/v],
    ['a private network service', bindings.vpcService({ id: 'db' }), /the shared vpc-service binding/v],
    ['a private network', bindings.vpcNetwork({ tunnelId: 'site' }), /the shared vpc-network binding/v],
    [
      "a secret of the account's store",
      bindings.secretsStoreSecret({ storeId: 'store', secretName: 'LABORATORY_KEY' }),
      /a shared secret of the account's Secrets Store, with the value production reads/v,
    ],
    [
      'a client certificate',
      bindings.mtlsCertificate({ id: 'certificate' }),
      /the shared client certificate, which production's Worker is known by/v,
    ],
    [
      'an analytics dataset',
      bindings.analyticsEngineDataset({ name: 'usage' }),
      /the shared analytics-engine-dataset binding/v,
    ],
    [
      'a Workflow',
      bindings.workflow({ name: 'import', worker: 'lookups', exportName: 'Import' }),
      /the shared workflow binding/v,
    ],
    [
      "another Worker's Durable Objects",
      bindings.durableObject({ worker: 'rooms', exportName: 'Room' }),
      /the shared durable-object binding/v,
    ],
    [
      "another Worker's entrypoint",
      bindings.worker({ worker: 'laboratory', exportName: 'Results' }),
      /the shared entrypoint Results, which no token guards/v,
    ],
  ])('refuses to inherit %s until the environment states its own', (_, binding, message) => {
    for (const environment of ['preview', 'staging']) {
      expect(() => deployed(options({ SHARED: binding }), environment)).toThrow(message);
      expect(() => deployed(options({ SHARED: binding }), environment)).toThrow(
        `Declare the environment's own SHARED in environments.${environment}.env, this same binding to share production's on purpose, or SHARED: false to leave it out.`,
      );
      expect(deployed(options({ SHARED: binding }, { SHARED: false }), environment)).toEqual({});
      const namespace = bindings.kv({ id: 'own' });
      expect(deployed(options({ SHARED: binding }, { SHARED: namespace }), environment)).toEqual({
        SHARED: namespace,
      });
    }
    expect(deployed(options({ SHARED: binding }), 'production')).toEqual({ SHARED: binding });
  });

  it('names every binding it refuses in one error', () => {
    const env: Env = {
      DATABASE: bindings.hyperdrive({ id: 'hd' }),
      EMAILS: bindings.queue({ name: 'emails' }),
    };
    expect(() => deployed(options(env), 'preview')).toThrow(
      /preview: DATABASE is the shared hyperdrive store.*\nenvironments\.preview: EMAILS is the shared queue/v,
    );
  });

  it("shares production's data with a Preview that names the same binding on purpose", () => {
    const production: Env = {
      DATABASE: bindings.hyperdrive({ id: 'hd' }),
      FILES: bindings.r2({ name: 'lookups-files' }),
    };
    expect(deployed(options(production, production), 'preview')).toEqual(production);
  });

  it('inherits what names nothing of production, and the stores a deployment creates', () => {
    const env: Env = {
      AI: bindings.ai(),
      NAME: bindings.text('Lookups'),
      SESSION_KEY: bindings.secret(),
      IDENTITY: bindings.oidcToken({ audience: 'https://records.example.test' }),
      CACHE: bindings.kv(),
      PAYER: bindings.worker({ worker: 'payer' }),
      FILES: bindings.r2({ name: 'lookups-files' }),
    };
    expect(deployed(options(env), 'staging')).toEqual({
      ...env,
      FILES: bindings.r2({ name: 'lookups-files-staging' }),
    });
  });

  it.each<[string, Env[string], string, Env[string]]>([
    ['a KV namespace', bindings.kv(), 'kv store with no id', bindings.kv({ id: 'own' })],
    ['a D1 database', bindings.d1(), 'd1 store with no id', bindings.d1({ id: 'own' })],
    [
      'a D1 database by name',
      bindings.d1({ name: 'own' }),
      'd1 store with no id',
      bindings.d1({ id: 'own' }),
    ],
    ['an R2 bucket', bindings.r2(), 'r2 store with no name', bindings.r2({ name: 'own' })],
  ])('refuses %s that a Preview would be deployed without', (_, unnamed, reason, named) => {
    const refusal = `environments.preview: CACHE is a ${reason}, and a Preview would run without it`;
    expect(() => deployed(options({}, { CACHE: unnamed }), 'preview')).toThrow(refusal);
    expect(deployed(options({ CACHE: unnamed }, { CACHE: named }), 'preview')).toEqual({ CACHE: named });
    expect(deployed(options({ CACHE: unnamed }, { CACHE: false }), 'preview')).toEqual({});
    // Everywhere else a deployment creates it.
    expect(deployed(options({}, { CACHE: unnamed }), 'staging')).toEqual({ CACHE: unnamed });
    expect(deployed(options({ CACHE: unnamed }), 'production')).toEqual({ CACHE: unnamed });
  });

  it('refuses in one error what reaches production and what a Preview would run without', () => {
    const env: Env = { DATABASE: bindings.hyperdrive({ id: 'hd' }), CACHE: bindings.kv() };
    expect(() => deployed(options(env), 'preview')).toThrow(
      /DATABASE is the shared hyperdrive store.*\nenvironments\.preview: CACHE is a kv store with no id/v,
    );
  });

  it("names the environment's own Worker in a binding to its own classes", () => {
    const env = deployed(options(OWN), 'staging');
    expect(env.SCHEDULES).toMatchObject({ worker: 'lookups-staging', exportName: 'DaySchedule' });
    expect(env.DIRECTORY).toMatchObject({ worker: 'lookups-staging', exportName: 'Directory' });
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
      /SCHEDULES, DIRECTORY needs compatibilityDate 2025-11-17 or later/v,
    );
  });

  it("gives a Worker Preview production's own object when it states the binding on purpose", () => {
    const schedules = { SCHEDULES: bindings.durableObject({ worker: 'lookups', exportName: 'DaySchedule' }) };
    const clinic = options(OWN, schedules);
    expect(deployed(clinic, 'preview')).toEqual(schedules);
    expect(projectOptions(ROOT, clinic, 'production', 'preview').worker.ownExports).toEqual({
      DIRECTORY: { exportName: 'Directory', props: { source: 'api' } },
    });
  });
});
