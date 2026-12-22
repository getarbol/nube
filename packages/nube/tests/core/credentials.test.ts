/**
 * `credentials`: reads the caller's organization credential from that organization's own store, and hands it on
 * only when it matches its schema and names the same organization.
 */
import { Type } from 'typebox';
import { describe, expect, it, vi } from 'vite-plus/test';

import type { Principal } from '../../src/core/identity/principal';

vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));
const { credentials } = await import('../../src/workers/runtime');

const Credential = Type.Object({ organizationId: Type.String(), apiKey: Type.String() });
const principal = { organizationId: 'org_1' } as Principal;

/** A store that answers `answer`, and the names and organizations it was asked for. */
const store = (answer: unknown) => {
  const asked: string[] = [];
  const accounts = {
    getByName: (name: string) => {
      asked.push(name);
      return {
        readCredential: async (organizationId: string) => {
          asked.push(organizationId);
          return { ok: true as const, value: answer };
        },
      };
    },
  };
  return { accounts, asked };
};

describe('credentials', () => {
  it("reads the organization's own store and hands on its credential", async () => {
    const { accounts, asked } = store({ organizationId: 'org_1', apiKey: 'k' });
    const credential = await credentials({ principal, accounts, schema: Credential });
    expect(credential).toEqual({ ok: true, value: { credential: { organizationId: 'org_1', apiKey: 'k' } } });
    expect(asked).toEqual(['org_1', 'org_1']);
  });

  it.each([
    ['another organization', { organizationId: 'org_2', apiKey: 'k' }],
    ['a value that does not match the schema', { organizationId: 'org_1' }],
    ['nothing', null],
  ])('answers an internal failure for a credential of %s', async (_name, answer) => {
    const { accounts } = store(answer);
    const credential = await credentials({ principal, accounts, schema: Credential });
    expect(credential).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
  });

  it('refuses a credential without an organization even when its schema admits one', async () => {
    const { accounts } = store({ apiKey: 'k' });
    const credential = await credentials({
      principal,
      accounts,
      schema: Type.Object({ apiKey: Type.String() }),
    });
    expect(credential.ok).toBe(false);
  });

  it("passes the store's own error on", async () => {
    const failure = { code: 'ACCOUNT_LOCKED', message: 'Locked', retryable: false, data: {} };
    const accounts = {
      getByName: () => ({ readCredential: async () => ({ ok: false as const, error: failure }) }),
    };
    const credential = await credentials({ principal, accounts, schema: Credential });
    expect(credential).toEqual({ ok: false, error: failure });
  });
});
