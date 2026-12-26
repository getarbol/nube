import { refuseMistake } from '../internal/checks';
/** What a provider answered about a credential, kept for as long as a project says a revocation may wait. */
import { nowMs } from '../internal/clock';
import { sha256Hex } from '../internal/identifiers';
import { keepLatest } from '../internal/latest';
import { delay } from '../internal/wait';
import { isRefused } from './principal';
import type { Admitted, Refused } from './principal';

/** How many answers one environment keeps: past it, the oldest goes. */
const CAPACITY = 256;
/** How long an answer is kept when the project does not say: thirty seconds. */
export const DEFAULT_CACHE_TTL_MS = 30_000;
/** The longest an answer is kept: five minutes. */
const MAX_TTL_MS = 300_000;
/** How long a request waits for what another is already asking, and how often it looks. */
const WAIT_MS = 1000;
const LOOK_MS = 10;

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

/** What one environment knows, by the digest of each credential. */
interface Grants {
  kept: Map<string, Kept>;
  /** The questions under way, and until when another request waits for each. */
  asking: Map<string, number>;
}

/** What an answer is kept under and for how long; zero asks every time. */
export interface GrantLookup {
  credential: string;
  env: unknown;
  cacheTtlMs: number;
}

/** The answer kept about a credential, unless its time is over. */
const keptGrant = ({ kept }: Grants, digest: string): Admitted | undefined => {
  const known = kept.get(digest);
  return known && known.until > nowMs() ? known.grant : undefined;
};

/**
 * The answer to what another request is asking about the same credential, or nothing when nobody asks or it takes too
 * long. It looks on a timer of its own: the promise of another request never settles once that request is cancelled.
 */
const answerUnderWay = async (grants: Grants, digest: string): Promise<Admitted | undefined> => {
  while ((grants.asking.get(digest) ?? 0) > nowMs()) {
    // oxlint-disable-next-line no-await-in-loop -- Each look waits for the one before it.
    await delay(LOOK_MS);
  }
  return keptGrant(grants, digest);
};

/**
 * Asks once per credential and environment while the answer is kept, also when many requests bring the credential at once.
 * It keeps only a grant, never a refusal or a failure, under a digest of the credential, never past the `exp` of its
 * claims, and hands each caller a copy.
 */
export const createGrantCache = () => {
  const environments = new WeakMap<object, Grants>();

  const grantsOf = (env: object): Grants => {
    const grants = environments.get(env) ?? { kept: new Map(), asking: new Map() };
    environments.set(env, grants);
    return grants;
  };

  const keep = ({ kept }: Grants, digest: string, grant: Admitted, cacheTtlMs: number) => {
    const expiry = grant.claims?.exp;
    const until = Math.min(nowMs() + cacheTtlMs, typeof expiry === 'number' ? expiry * 1000 : Infinity);
    keepLatest(kept, CAPACITY, digest, { until, grant: structuredClone(grant) });
  };

  return async (
    { credential, env, cacheTtlMs }: GrantLookup,
    ask: () => Admitted | Refused | null | Promise<Admitted | Refused | null>
  ): Promise<Admitted | Refused | null> => {
    if (!cacheTtlMs || typeof env !== 'object' || !env) {
      return await ask();
    }
    const grants = grantsOf(env);
    const digest = await sha256Hex(credential);
    const known = keptGrant(grants, digest) ?? (await answerUnderWay(grants, digest));
    if (known) {
      return structuredClone(known);
    }
    grants.kept.delete(digest);
    keepLatest(grants.asking, CAPACITY, digest, nowMs() + WAIT_MS);
    try {
      const answer = await ask();
      if (answer && !isRefused(answer)) {
        keep(grants, digest, answer, cacheTtlMs);
      }
      return answer;
    } finally {
      grants.asking.delete(digest);
    }
  };
};
