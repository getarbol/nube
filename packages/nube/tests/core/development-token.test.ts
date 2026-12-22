/**
 * The development token: admitted only on a loopback host, only when it equals the token the env binds, which
 * is compared by digest in constant time where the runtime offers `crypto.subtle.timingSafeEqual`.
 */
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { checkTokenPolicy, createTokenAuthorization } from '../../src/core/identity/admission';
import type { TokenPolicy } from '../../src/core/identity/admission';

const TOKEN = 'a-development-token-of-the-test-0123456789';
const authorize = createTokenAuthorization({ development: { binding: 'DEVELOPMENT_TOKEN' } });

/** Whether `token`, presented at `origin`, is admitted with the env binding `bound`. */
const admitted = async (token: string, origin = 'http://localhost:5173', bound = TOKEN) => {
  const request = new Request(`${origin}/v1/notes`, { headers: { authorization: `Bearer ${token}` } });
  const admission = await authorize(
    request,
    { scope: false },
    {
      env: { DEVELOPMENT_TOKEN: bound },
      request,
      surface: 'http',
      applicationScopes: [],
    }
  );
  return admission.ok;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the development token', () => {
  it('admits the bound token on a loopback host and refuses any other', async () => {
    expect(await admitted(TOKEN)).toBe(true);
    expect(await admitted(`${TOKEN}x`)).toBe(false);
    expect(await admitted('short')).toBe(false);
    expect(await admitted(TOKEN, 'https://notes.example.test')).toBe(false);
    expect(await admitted('short-but-bound', 'http://localhost:5173', 'short-but-bound')).toBe(false);
  });

  it("compares the digests with the runtime's timingSafeEqual when it has one", async () => {
    const compare = vi.fn((a: ArrayBuffer, b: ArrayBuffer) => {
      const left = new Uint8Array(a);
      const right = new Uint8Array(b);
      return left.length === right.length && left.every((byte, index) => byte === right[index]);
    });
    Object.defineProperty(crypto.subtle, 'timingSafeEqual', { value: compare, configurable: true });
    try {
      expect(await admitted(TOKEN)).toBe(true);
      expect(await admitted(`${TOKEN}x`)).toBe(false);
      expect(compare).toHaveBeenCalledTimes(2);
      expect(new Uint8Array(compare.mock.calls[0]?.[0] ?? new ArrayBuffer(0))).toHaveLength(32);
    } finally {
      Reflect.deleteProperty(crypto.subtle, 'timingSafeEqual');
    }
  });

  it('says which part of its policy is wrong', () => {
    const stating = (development: object) => () =>
      checkTokenPolicy({ development } as unknown as TokenPolicy<never>);
    expect(stating({ organizationId: 'org_2' })).toThrow('tokens.development.binding names the env binding');
    expect(stating({ binding: 'TOKEN', organizationId: 'org 2' })).toThrow(
      'tokens.development.organizationId is an id'
    );
    expect(stating({ binding: 'TOKEN', organizationId: 'org_2' })).not.toThrow();
  });
});
