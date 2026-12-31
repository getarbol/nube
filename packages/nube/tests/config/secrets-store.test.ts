import { describe, expect, it } from 'bun:test';

/**
 * The secrets a Worker reads from the account's Secrets Store: `secretsStore` names them once, and each is a
 * binding.
 */
import { bindings } from 'cf/config';

import { workerConfig } from '../../src/config/options';
import type { NubeOptions } from '../../src/config/options';

const ROOT = '/nonexistent/clinic';
const WORKER = { crons: [], queues: [], mcp: false, plainRoutes: [] };

/** The bindings of a clinic that reads two secrets of the account. */
const deployed = (own: Partial<NubeOptions> = {}, environment = 'production') =>
  workerConfig(
    ROOT,
    {
      name: 'clinic',
      compatibilityDate: '2026-12-21',
      origin: 'https://clinic.example.test',
      secretsStore: { id: 'store', secrets: ['LABORATORY_KEY', 'EMAIL_KEY'] },
      ...own,
    },
    WORKER,
    { environment },
  ).env;

const stored = (storeId: string, secretName: string) => bindings.secretsStoreSecret({ storeId, secretName });

describe('secretsStore', () => {
  it('binds each secret under its own name, beside env', () => {
    const AI = bindings.ai();
    expect(deployed({ env: { AI } })).toEqual({
      AI,
      LABORATORY_KEY: stored('store', 'LABORATORY_KEY'),
      EMAIL_KEY: stored('store', 'EMAIL_KEY'),
    });
  });

  it('stays with production: an environment apart declares its own under each name, or leaves it out', () => {
    const refusal = (name: string) =>
      `environments.preview: ${name} is a shared secret of the account's Secrets Store, with the value production reads. Declare the environment's own ${name} in environments.preview.env, this same binding to share production's on purpose, or ${name}: false to leave it out.`;
    expect(() => deployed({ environments: { preview: {} } }, 'preview')).toThrow(
      `${refusal('LABORATORY_KEY')}\n${refusal('EMAIL_KEY')}`,
    );
    const env = { LABORATORY_KEY: stored('store', 'LABORATORY_KEY_PREVIEW'), EMAIL_KEY: false } as const;
    expect(deployed({ environments: { preview: { env } } }, 'preview')).toEqual({
      LABORATORY_KEY: stored('store', 'LABORATORY_KEY_PREVIEW'),
    });
  });

  it('gives an environment that names its own secrets those alone', () => {
    const secretsStore = { id: 'store', secrets: ['TRIAL_KEY'] };
    for (const environment of ['production', 'staging']) {
      const environments = { [environment]: { secretsStore } };
      expect(deployed({ environments }, environment)).toEqual({ TRIAL_KEY: stored('store', 'TRIAL_KEY') });
    }
  });

  it('gives way to a binding of the same name that an environment declares', () => {
    const EMAIL_KEY = bindings.secret();
    expect(deployed({ environments: { production: { env: { EMAIL_KEY } } } })).toEqual({
      LABORATORY_KEY: stored('store', 'LABORATORY_KEY'),
      EMAIL_KEY,
    });
  });

  it('refuses a name that env already binds', () => {
    expect(() => deployed({ env: { EMAIL_KEY: bindings.secret() } })).toThrow(
      'EMAIL_KEY is in env and in secretsStore.secrets of nube.config.ts: keep one of them.',
    );
  });
});
