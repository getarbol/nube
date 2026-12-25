/**
 * Callers Auth0 signs in: a person at your own application, a person who allowed another one, such as an MCP client, and
 * a machine. All of them present an access token of one issuer, which Nube verifies before anything here reads it. Auth0
 * cannot say whether one still stands, so what a person loses there ends here when their token expires.
 */
import type { RegisteredEnv } from '../core/application/handler';
import type { TokenPolicy, TokenResolutionContext } from '../core/identity/admission';
import type { Claims, Refused, TokenPrincipal } from '../core/identity/principal';
import { sharedGrants } from '../core/identity/scopes';
import { refuseMistake } from '../core/internal/checks';
import { refuseUnknownSettings } from '../core/internal/settings';
import type { OnlySettingsOf } from '../core/internal/settings';

/** A person's id: the connection they signed in through, and their id there. A visitor, an agent or a client has none. */
const PERSON = /^[\w-]+\|.+$/;
/** An Auth0 Organization's id, never its name, which can change and be given to another. */
const ORGANIZATION = /^org_[A-Za-z0-9]+$/;
/** An application of your own. A third party's id starts with `tpc_` or is the URL that describes it. */
const OWN_CLIENT = /^(?!tpc_)[\w-]+$/;

/** Whom a service admits beside machines, by the Auth0 tenant its environment runs with. */
export interface Auth0AuthSettings {
  /**
   * Admits people signed in to your own applications, over the HTTP API alone, with all that their roles grant. Left out,
   * they are admitted as `connect` admits anybody else, or refused.
   */
  sessions?: {
    /** The client ids of those applications, such as the web app's: `[env.AUTH0_CLIENT_ID]`. */
    clients: readonly string[];
  };
  /**
   * Admits people who allowed an application, such as an MCP client, never beyond what they allowed. Left out, they are
   * refused.
   */
  connect?: {
    /** The client ids of the only applications the HTTP API admits. MCP admits whichever the person allowed. */
    clients?: readonly string[];
  };
  /**
   * The one organization of a service whose tenant has no Auth0 Organizations. Everyone who can sign in belongs to it, and a
   * token that names an organization is refused. Left out, each token names the organization its caller acts in.
   */
  organizationId?: string;
}

/** The client a token was issued to: `client_id` in the RFC 9068 profile, and `azp` in Auth0's own. */
const clientOf = ({ client_id: named, azp }: Claims): unknown => named ?? azp;
/** Whether a token is a machine's, whose subject is its own client. Auth0 adds `@clients` to it unless the API says not to. */
const isMachine = (claims: Claims): boolean =>
  claims.sub === clientOf(claims) || claims.sub === `${String(clientOf(claims))}@clients`;

/**
 * What a token must say to be its caller's own, by the name a log gives each: the first that does not hold is why it is
 * refused.
 */
const OWN_TOKEN: readonly (readonly [name: Lowercase<string>, holds: (claims: Claims) => boolean])[] = [
  ['client_id', (claims) => typeof clientOf(claims) === 'string' && clientOf(claims) !== ''],
  // Someone in the person's place, such as an AI agent.
  ['act', ({ act }) => act === undefined],
  // A key whose proof should come with the token, which Nube does not check.
  ['cnf', ({ cnf }) => cnf === undefined],
  ['sub', (claims) => isMachine(claims) || (typeof claims.sub === 'string' && PERSON.test(claims.sub))],
  // An AI agent that calls for itself, whose id may be written like a person's. The RFC 9068 profile says it in `sub_profile`.
  ['gty', (claims) => isMachine(claims) || claims.gty !== 'client-credentials'],
  [
    'sub_profile',
    (claims) => [undefined, isMachine(claims) ? 'service' : 'user'].includes(claims.sub_profile as undefined),
  ],
];

/** The organization a token's caller acts in, or undefined for a token that does not say it as this service expects. */
const organizationOf = ({ org_id: named }: Claims, only: string | undefined): string | undefined => {
  if (only !== undefined) {
    return named === undefined ? only : undefined;
  }
  return typeof named === 'string' && ORGANIZATION.test(named) ? named : undefined;
};

/** The scopes of `scope`: what this client was given. */
const givenScopes = ({ scope }: Claims): string[] =>
  typeof scope === 'string' ? scope.split(' ').filter(Boolean) : [];
/** The permissions of the person's roles, all of them, which an API puts in its tokens when its settings say so. */
const heldPermissions = ({ permissions }: Claims): string[] =>
  Array.isArray(permissions) ? permissions.filter((permission) => typeof permission === 'string') : [];

/** What a person may do by the application they use, and by what they used it with. */
const personalGrant = (
  claims: Claims,
  { sessions, connect }: Auth0AuthSettings,
  surface: TokenResolutionContext['surface']
): Pick<TokenPrincipal, 'credential' | 'scopes'> | Refused => {
  const clientId = String(clientOf(claims));
  const held = heldPermissions(claims);
  if (surface === 'http' && sessions?.clients.includes(clientId)) {
    return { credential: 'session', scopes: held };
  }
  if (!connect) {
    return { refused: 'connect' };
  }
  if (surface === 'http' && connect.clients && !connect.clients.includes(clientId)) {
    return { refused: 'client_id' };
  }
  return { credential: 'consent', scopes: sharedGrants(held, givenScopes(claims)) };
};

/** Refuses a setting it does not take, and those that would admit nobody, such as a variable the environment does not have. */
const checkSettings = (stated: Auth0AuthSettings): void => {
  const { sessions, connect } = stated;
  refuseUnknownSettings('auth0Auth', stated, ['sessions', 'connect', 'organizationId']);
  refuseUnknownSettings('auth0Auth: sessions', sessions, ['clients']);
  refuseUnknownSettings('auth0Auth: connect', connect, ['clients']);
  refuseMistake(
    sessions && (!sessions.clients?.length || !sessions.clients.every((id) => id && OWN_CLIENT.test(id))),
    'auth0Auth: sessions.clients takes the client ids of your own applications. One that starts with tpc_ or is a URL is a third party.'
  );
  refuseMistake(
    connect && 'clients' in connect && !connect.clients?.every(Boolean),
    'auth0Auth: connect.clients takes the client ids of the applications the HTTP API admits.'
  );
};

/**
 * What `defineAuth` takes in a `verifier.ts` whose callers sign in with Auth0. `settings` reads the Worker's environment,
 * so each one names its own applications; `tokens.issuer` in `nube.config.ts` is the domain people sign in at, as Auth0
 * writes it, final slash included. In a shared package, `defineAuth<E>` names the environment: with `auth0Auth<E>` the
 * compiler reads no setting's name.
 *
 * @example
 * ```ts
 * export default defineAuth(
 *   auth0Auth((env) => ({ sessions: { clients: [env.AUTH0_CLIENT_ID] }, connect: {} }))
 * );
 * ```
 * @see [docs/guides/auth0.md](https://github.com/getarbol/nube/blob/main/docs/guides/auth0.md)
 */
export const auth0Auth = <E = RegisteredEnv, S extends Auth0AuthSettings = Auth0AuthSettings>(
  settings: (env: E) => S & OnlySettingsOf<Auth0AuthSettings, S>
): Required<Pick<TokenPolicy<E>, 'principal'>> => ({
  principal(claims, { env, surface }) {
    const stated: Auth0AuthSettings = settings(env);
    checkSettings(stated);
    const [wrong] = OWN_TOKEN.find(([, holds]) => !holds(claims)) ?? [];
    if (wrong) {
      return { refused: wrong };
    }
    const organizationId = organizationOf(claims, stated.organizationId);
    if (organizationId === undefined) {
      return { refused: 'org_id' };
    }
    const clientId = String(clientOf(claims));
    if (isMachine(claims)) {
      const scopes = givenScopes(claims);
      // Its client, and not `sub`, whose `@clients` goes when the API's settings change.
      return {
        actorId: clientId,
        actorKind: 'service',
        organizationId,
        scopes,
        clientId,
        credential: 'machine',
      };
    }
    const grant = personalGrant(claims, stated, surface);
    return 'refused' in grant
      ? grant
      : { actorId: String(claims.sub), actorKind: 'user', organizationId, clientId, ...grant };
  },
});
