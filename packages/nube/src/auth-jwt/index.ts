/** Extra claim requirements for verifier.ts, after issuer, signature, expiry and audience verification. */
import { principalOf } from '../core/identity/access-tokens';
import type { Claims, TokenPrincipal } from '../core/identity/principal';
import { refuseUnsetNames } from '../core/internal/settings';

export { verifyAccessToken, principalOf } from '../core/identity/access-tokens';
export type { AccessTokenPolicy } from '../core/identity/access-tokens';

/** What a token has to say beside what every one does. */
interface AuthJwtOptions {
  /**
   * Whether a token without `org_id` is refused. Otherwise its caller has the organization their own id names.
   *
   * @default false
   */
  requireOrganization?: boolean;
  /** The only applications admitted, by the `client_id` or `azp` of their tokens: without it, any of the issuer. */
  clients?: readonly string[];
}

/**
 * The `principal` of a `verifier.ts` whose tokens name the person, the organization and the scopes by their usual claims:
 * it refuses those of another application, or without an organization.
 *
 * @see [docs/guides/authentication-and-scopes.md](https://github.com/getarbol/nube/blob/main/docs/guides/authentication-and-scopes.md#require-an-organization-or-certain-clients)
 * @example
 * // verifier.ts
 * export default defineAuth({ principal: authJwt({ requireOrganization: true, clients: ['client_web'] }) });
 */
export const authJwt = (options: AuthJwtOptions = {}) => {
  refuseUnsetNames(
    options,
    'clients',
    'authJwt: clients takes the client ids of the applications it admits.'
  );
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
