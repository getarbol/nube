/** Opaque bearer keys for verifier.ts. Nube routes issuer JWTs through its own verification path. */
import type { RegisteredEnv } from '../core/application/handler';
import { checkCacheTtl, createGrantCache } from '../core/identity/grant-cache';
import type { Admitted } from '../core/identity/principal';

/** A verifier resolves a credential for one environment and returns the caller's actual grants. */
export interface ApiKeyOptions<E> {
  prefix?: string;
  verify: (key: string, env: E) => Admitted | null | Promise<Admitted | null>;
  /** Opt in only if revocation can wait this long. Zero, the default, checks every request. */
  cacheTtlMs?: number;
}

/** Build the apiKey callback for defineAuth. Only positive grants are cached, never the plaintext key. */
export const apiKey = <E = RegisteredEnv>({ prefix = '', verify, cacheTtlMs = 0 }: ApiKeyOptions<E>) => {
  checkCacheTtl(cacheTtlMs);
  const cached = createGrantCache();
  return async (key: string, { env }: { env: E }): Promise<Admitted | null> =>
    key && key.startsWith(prefix)
      ? await cached({ credential: key, env, cacheTtlMs }, () => verify(key, env))
      : null;
};
