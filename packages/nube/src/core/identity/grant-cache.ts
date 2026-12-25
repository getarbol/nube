/** What a provider answered about a credential, kept for as long as a project says a revocation may wait. */
import { refuseMistake } from '../internal/checks';
import { sha256Hex } from '../internal/identifiers';
import { keepLatest } from '../internal/latest';
import { isRefused } from './principal';
import type { Admitted, Refused } from './principal';

/** How many answers one environment keeps: past it, the oldest goes. */
const CAPACITY = 256;
/** The longest an answer is kept: five minutes. */
const MAX_TTL_MS = 300_000;

/** Refuses a time no answer may be kept for, which `owner` states. */
export const checkCacheTtl = (owner: string, cacheTtlMs: number): void => {
  refuseMistake(
    !Number.isSafeInteger(cacheTtlMs) || cacheTtlMs < 0 || cacheTtlMs > MAX_TTL_MS,
    `${owner}: cacheTtlMs takes whole milliseconds, from 0 to ${MAX_TTL_MS}.`
  );
};

/** An answer and when it stops being one. */
interface Kept {
  until: number;
  grant: Admitted;
}

/** What an answer is kept under and for how long; zero asks every time. */
export interface GrantLookup {
  credential: string;
  env: unknown;
  cacheTtlMs: number;
}

/**
 * Asks once per credential and environment while the answer is kept. It keeps only a grant, never a refusal or a
 * failure, under a digest of the credential, never past the `exp` of its claims, and hands each caller a copy.
 */
export const createGrantCache = () => {
  const caches = new WeakMap<object, Map<string, Kept>>();

  const keep = (cache: Map<string, Kept>, digest: string, grant: Admitted, cacheTtlMs: number) => {
    const expiry = grant.claims?.exp;
    const until = Math.min(Date.now() + cacheTtlMs, typeof expiry === 'number' ? expiry * 1000 : Infinity);
    keepLatest(cache, CAPACITY, digest, { until, grant: structuredClone(grant) });
  };

  return async (
    { credential, env, cacheTtlMs }: GrantLookup,
    ask: () => Admitted | Refused | null | Promise<Admitted | Refused | null>
  ): Promise<Admitted | Refused | null> => {
    if (!cacheTtlMs || typeof env !== 'object' || !env) {
      return await ask();
    }
    const cache = caches.get(env) ?? new Map<string, Kept>();
    caches.set(env, cache);
    const digest = await sha256Hex(credential);
    const kept = cache.get(digest);
    if (kept && kept.until > Date.now()) {
      return structuredClone(kept.grant);
    }
    cache.delete(digest);
    const answer = await ask();
    if (answer && !isRefused(answer)) {
      keep(cache, digest, answer, cacheTtlMs);
    }
    return answer;
  };
};
