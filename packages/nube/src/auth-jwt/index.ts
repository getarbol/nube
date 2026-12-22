/** Extra claim requirements for verifier.ts, after issuer, signature, expiry and audience verification. */
import { principalOf } from '../core/identity/access-tokens';
import type { Claims, TokenPrincipal } from '../core/identity/principal';

export { verifyAccessToken, principalOf } from '../core/identity/access-tokens';
export type { AccessTokenPolicy } from '../core/identity/access-tokens';

/** Require an explicit tenant or restrict the OAuth clients that may invoke this service. */
export const authJwt = (options: { requireOrganization?: boolean; clients?: readonly string[] } = {}) => {
  const clients = options.clients && new Set(options.clients);
  const principal = (claims: Claims): TokenPrincipal | null => {
    if (options.requireOrganization && (typeof claims.org_id !== 'string' || !claims.org_id.trim())) {
      return null;
    }
    const caller = principalOf(claims);
    if (!caller || (clients && (!caller.clientId || !clients.has(caller.clientId)))) {
      return null;
    }
    return caller;
  };
  return principal;
};
