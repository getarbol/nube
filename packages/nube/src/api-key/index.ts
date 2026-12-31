/** Opaque bearer keys for auth.ts. Nube routes issuer JWTs through its own verification path. */
import type { RegisteredEnv } from '../core/application/handler';
import { checkCacheTtl, createGrantCache, DEFAULT_CACHE_TTL_MS } from '../core/identity/grant-cache';
import { isRefused } from '../core/identity/principal';
import type { Admitted, Refused } from '../core/identity/principal';

export { matchesSecret } from '../core/identity/secrets';

/** A verifier resolves a credential for one environment and returns the caller's actual grants. */
export interface ApiKeyOptions<E> {
  /**
   * What each of your keys starts with, `sk_`: any other is refused without asking `verify`. Every key is
   * asked about without it.
   */
  prefix?: string;
  /**
   * Whose key it is: the caller with its scopes, `null` for a key you do not know, or `{ refused: 'revoked'
   * }` to say why in the log. Throw when you could not find out: that answers `UPSTREAM_UNAVAILABLE`, never
   * `UNAUTHORIZED`.
   */
  verify: (key: string, env: E) => Admitted | Refused | null | Promise<Admitted | Refused | null>;
  /**
   * How long an admitted key is not asked about again, up to 300,000 ms: a revoked one works that much
   * longer. Zero asks on every request.
   *
   * @default 30_000
   */
  cacheTtlMs?: number;
}

/**
 * The `apiKey` of an `auth.ts`, over a function that says whose key it is. It keeps a grant for a while,
 * never a refusal, under a digest of the key.
 *
 * @example
 *   // auth.ts
 *   export default defineAuth({
 *     apiKey: apiKey({ prefix: 'sk_', verify: (key, env) => findKey(env.DATABASE, key) }),
 *   });
 *
 * @see [docs/guides/authentication-and-scopes.md](https://github.com/getarbol/nube/blob/main/docs/guides/authentication-and-scopes.md#admit-an-api-key)
 */
export const apiKey = <E = RegisteredEnv>({
  prefix = '',
  verify,
  cacheTtlMs = DEFAULT_CACHE_TTL_MS,
}: ApiKeyOptions<E>) => {
  checkCacheTtl('apiKey', cacheTtlMs);
  const cached = createGrantCache();
  return async (
    key: string,
    {
      env,
    }: {
      /** What `verify` reads its own bindings from. */
      env: E;
    },
  ): Promise<Admitted | Refused | null> => {
    if (!key || !key.startsWith(prefix)) {
      return null;
    }
    return await cached({ credential: key, env, cacheTtlMs }, async () => {
      const caller = await verify(key, env);
      return caller && !isRefused(caller) ? { credential: 'api_key', ...caller } : caller;
    });
  };
};
