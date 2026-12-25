/** Opaque bearer keys for verifier.ts. Nube routes issuer JWTs through its own verification path. */
import type { RegisteredEnv } from '../core/application/handler';
import { checkCacheTtl, createGrantCache } from '../core/identity/grant-cache';
import { isRefused } from '../core/identity/principal';
import type { Admitted, Refused } from '../core/identity/principal';

/** A verifier resolves a credential for one environment and returns the caller's actual grants. */
export interface ApiKeyOptions<E> {
  prefix?: string;
  verify: (key: string, env: E) => Admitted | Refused | null | Promise<Admitted | Refused | null>;
  /** Opt in only if revocation can wait this long. Zero, the default, checks every request. */
  cacheTtlMs?: number;
}

/**
 * Build the apiKey callback for defineAuth. Only positive grants are cached, never the plaintext key. The caller presented
 * an `api_key`, unless `verify` says what else it is.
 */
export const apiKey = <E = RegisteredEnv>({ prefix = '', verify, cacheTtlMs = 0 }: ApiKeyOptions<E>) => {
  checkCacheTtl('apiKey', cacheTtlMs);
  const cached = createGrantCache();
  return async (key: string, { env }: { env: E }): Promise<Admitted | Refused | null> => {
    if (!key || !key.startsWith(prefix)) {
      return null;
    }
    return await cached({ credential: key, env, cacheTtlMs }, async () => {
      const caller = await verify(key, env);
      return caller && !isRefused(caller) ? { credential: 'api_key', ...caller } : caller;
    });
  };
};
