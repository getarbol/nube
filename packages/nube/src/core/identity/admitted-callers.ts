/**
 * Whom each credential named when it was last admitted: who a rate limit counts before a provider is asked
 * again.
 */
import { sha256Hex } from '../internal/identifiers';
import { keepLatest } from '../internal/latest';
import type { TokenPrincipal } from './principal';

/** Who a rate limit counts and a refusal names. */
export type KnownCaller = Pick<TokenPrincipal, 'actorId' | 'actorKind' | 'organizationId'>;

/** How many callers an isolate remembers: past it, the oldest is forgotten and counted once it is verified. */
const CAPACITY = 1024;

/**
 * Remembers callers under a digest of their credential. It admits nobody: each credential is verified on
 * every call.
 */
export const createAdmittedCallers = () => {
  const callers = new Map<string, KnownCaller>();
  return {
    find: async (credential: string): Promise<KnownCaller | undefined> =>
      callers.get(await sha256Hex(credential)),
    admit: async (credential: string, { actorId, actorKind, organizationId }: KnownCaller): Promise<void> => {
      keepLatest(callers, CAPACITY, await sha256Hex(credential), { actorId, actorKind, organizationId });
    },
    forget: async (credential: string): Promise<void> => {
      callers.delete(await sha256Hex(credential));
    },
  };
};
