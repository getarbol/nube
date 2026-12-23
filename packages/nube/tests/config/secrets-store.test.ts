/** The secrets a Worker reads from the account's Secrets Store: `secretsStore` names them once, and each is a binding. */
import { bindings } from 'cf/config';
import { describe, expect, it } from 'vite-plus/test';

import { workerConfig } from '../../src/config/options';
import type { NubeOptions } from '../../src/config/options';

const ROOT = '/nonexistent/orders';
const WORKER = { crons: [], queues: [], mcp: false, plainRoutes: [] };

/** The bindings of an orders service that reads two secrets of the account. */
const deployed = (own: Partial<NubeOptions> = {}, environment = 'production') =>
  workerConfig(
    ROOT,
    {
      name: 'orders',
      compatibilityDate: '2026-12-21',
      origin: 'https://orders.example.test',
      secretsStore: { id: 'store', secrets: ['PAYMENTS_KEY', 'EMAIL_KEY'] },
      ...own,
    },
    WORKER,
    { environment }
  ).env;

const stored = (storeId: string, secretName: string) => bindings.secretsStoreSecret({ storeId, secretName });

describe('secretsStore', () => {
  it('binds each secret under its own name, beside env', () => {
    const AI = bindings.ai();
    expect(deployed({ env: { AI } })).toEqual({
      AI,
      PAYMENTS_KEY: stored('store', 'PAYMENTS_KEY'),
      EMAIL_KEY: stored('store', 'EMAIL_KEY'),
    });
  });

  it('is shared with an environment until it states its own', () => {
    const environments = { preview: {}, staging: { secretsStore: { id: 'trial', secrets: ['EMAIL_KEY'] } } };
    expect(deployed({ environments }, 'preview')).toHaveProperty('PAYMENTS_KEY');
    expect(deployed({ environments }, 'staging')).toEqual({ EMAIL_KEY: stored('trial', 'EMAIL_KEY') });
  });

  it('refuses a name that env already binds', () => {
    expect(() => deployed({ env: { EMAIL_KEY: bindings.secret() } })).toThrow(
      'EMAIL_KEY is in env and in secretsStore.secrets of nube.config.ts: keep one of them.'
    );
  });
});
