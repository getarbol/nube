/**
 * Where each environment's Worker answers. The `preview` environment is the Worker's previews: it keeps the
 * Worker's name, answers at preview URLs alone and states no origin, since no build knows those URLs.
 * Production's deployment turns those URLs on for the Worker once the environment is declared. Another
 * environment apart is a Worker of its own, and production is served at its origin.
 */
import { describe, expect, it } from 'vite-plus/test';

import { projectOptions, workerConfig } from '../../src/config/options';
import type { NubeOptions } from '../../src/config/options';

const ROOT = '/nonexistent/lookups';
const WORKER = { crons: [], queues: [], mcp: false, plainRoutes: [] };

/** The options of a lookups service served at a custom domain, with the environments given. */
const options = (environments: NubeOptions['environments']): NubeOptions => ({
  name: 'lookups',
  compatibilityDate: '2026-12-21',
  origin: 'https://lookups.example.test',
  tokens: { issuer: 'https://auth.example.test' },
  ...(environments ? { environments } : {}),
});

/** Where a Worker configuration is served. */
const served = (config: ReturnType<typeof workerConfig>) => {
  const { name, workersDev, previewUrls, domains, routes } = config as typeof config & {
    domains?: string[];
    routes?: unknown;
  };
  return { name, workersDev, previewUrls, domains, routes };
};

describe('environment hosting', () => {
  it('rejects an undeclared build mode before preparing production modules or bindings', () => {
    const stated = options({ preview: {} });
    for (const name of ['preveiw', 'staging', 'constructor']) {
      const message = `Unknown environment "${name}"`;
      expect(() => projectOptions(ROOT, stated, 'production', name)).toThrow(message);
      expect(() => workerConfig(ROOT, stated, WORKER, { environment: name })).toThrow(message);
    }
    expect(() => workerConfig(ROOT, options(undefined), WORKER, { environment: 'preview' })).toThrow(
      'Unknown environment "preview"'
    );
  });

  it('serves production at its custom domain, without preview URLs until a preview is declared', () => {
    const config = workerConfig(ROOT, options(undefined), WORKER);
    expect(served(config)).toEqual({
      name: 'lookups',
      workersDev: false,
      previewUrls: false,
      domains: ['lookups.example.test'],
      routes: undefined,
    });
  });

  it('turns on the Worker’s preview URLs from production once the preview environment is declared', () => {
    const config = workerConfig(ROOT, options({ preview: {} }), WORKER);
    expect(served(config)).toMatchObject({ workersDev: false, previewUrls: true });
    expect(served(config).domains).toEqual(['lookups.example.test']);
    const stated = workerConfig(ROOT, { ...options({ preview: {} }), previewUrls: false }, WORKER);
    expect(served(stated).previewUrls).toBe(false);
    const staging = workerConfig(ROOT, options({ staging: {} }), WORKER);
    expect(served(staging).previewUrls).toBe(false);
  });

  it('serves the preview environment at preview URLs under the Worker’s name', () => {
    const config = workerConfig(ROOT, options({ preview: {} }), WORKER, { environment: 'preview' });
    expect(served(config)).toEqual({
      name: 'lookups',
      workersDev: false,
      previewUrls: true,
      domains: undefined,
      routes: undefined,
    });
  });

  it('refuses an origin for the Previews, whose URLs no build knows', () => {
    for (const origin of [
      'https://feature-lookups.account.workers.dev',
      'https://preview.lookups.example.test',
    ]) {
      const stated = options({ preview: { origin } });
      for (const environment of ['production', 'preview']) {
        expect(() => workerConfig(ROOT, stated, WORKER, { environment })).toThrow(
          'environments.preview.origin: a Preview names the origin each request reached'
        );
      }
    }
  });

  it('serves another environment apart as a Worker of its own', () => {
    const bare = workerConfig(ROOT, options({ staging: {} }), WORKER, { environment: 'staging' });
    expect(served(bare)).toMatchObject({ name: 'lookups-staging', workersDev: true, previewUrls: false });
    const staging = { origin: 'https://staging.lookups.example.test' };
    const own = workerConfig(ROOT, options({ staging }), WORKER, { environment: 'staging' });
    expect(served(own)).toMatchObject({
      name: 'lookups-staging',
      workersDev: false,
      previewUrls: false,
      domains: ['staging.lookups.example.test'],
    });
  });
});

describe('the origin each environment names', () => {
  /** Whether the prepared application names the origin each request reached. */
  const namesRequest = (phase: 'production' | 'development', environment?: string) =>
    projectOptions(
      ROOT,
      options({ preview: {}, staging: { origin: 'https://staging.lookups.example.test' }, qa: {} }),
      phase,
      environment
    ).application.requestOrigin === true;

  it('pins production and an environment with its own origin, which Service Bindings may call', () => {
    expect(namesRequest('production')).toBe(false);
    expect(namesRequest('production', 'staging')).toBe(false);
  });

  it('names the request origin on a Preview, at an unknown workers.dev host and under vp dev', () => {
    expect(namesRequest('production', 'preview')).toBe(true);
    expect(namesRequest('production', 'qa')).toBe(true);
    expect(namesRequest('development')).toBe(true);
  });
});

it('refuses a compatibility date that is none, of the service or of the environment it builds', () => {
  const dated = (compatibilityDate: string) => options({ staging: { compatibilityDate } });
  for (const date of ['25-12-2026', '2026-25-12', '2026-1-5', 'latest']) {
    const message = `compatibilityDate: "${date}" is no date. Write the year, the month and the day, such as 2026-12-21.`;
    const wrong = { ...options(undefined), compatibilityDate: date };
    expect(() => workerConfig(ROOT, wrong, WORKER)).toThrow(message);
    expect(() => projectOptions(ROOT, dated(date), 'production', 'staging')).toThrow(message);
  }
  expect(() => projectOptions(ROOT, dated('2026-12-25'), 'production', 'staging')).not.toThrow();
});

it('requires separate machine configuration for Preview and staging', () => {
  const machine = {
    issuer: 'https://services.example.test',
    audience: 'test_env',
    clients: [{ clientId: 'service', organizationId: 'org_1' }],
  };
  const stated = options({
    preview: {},
    staging: { tokens: { machine: { ...machine, audience: 'test_staging' } } },
  });
  stated.tokens = { ...stated.tokens, machine };
  const tokens = (mode: string) => projectOptions(ROOT, stated, 'production', mode).application.tokens;
  expect(tokens('production').machine).toEqual(machine);
  expect(tokens('preview').machine).toBeUndefined();
  expect(tokens('staging').machine?.audience).toBe('test_staging');
  expect(tokens('preview').issuer).toBe('https://auth.example.test');
});
