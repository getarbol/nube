/**
 * Callers Clerk signs in: a person's session, the token of an application a person allowed and an organization's API key.
 * A session lives a minute, so its signature decides alone. The other two outlive a role, a consent and a key, so Clerk
 * is asked about them, and what it says now is what they may do.
 */
import { decodeProtectedHeader } from 'jose';

import { decisionOf, recordsOf } from '../access/service';
import type { RegisteredEnv } from '../core/application/handler';
import { LOOPBACK_HOSTS } from '../core/http/origin';
import { checkAccessToken } from '../core/identity/access-tokens';
import type { AccessTokenContext, TokenPolicy } from '../core/identity/admission';
import { checkCacheTtl, createGrantCache } from '../core/identity/grant-cache';
import { isRefused } from '../core/identity/principal';
import type { Admitted, Claims, Refused } from '../core/identity/principal';
import { sharedGrants } from '../core/identity/scopes';
import { ProjectError, isRecord, refuseMistake } from '../core/internal/checks';
import { secretText } from '../core/internal/secrets';
import type { Secret } from '../core/internal/secrets';
import { refuseUnknownSettings } from '../core/internal/settings';
import type { OnlySettingsOf } from '../core/internal/settings';
import { clerkClient } from './api';
import type { AskClerk } from './api';
import { scopesOf, sessionPermissions } from './permissions';

/** How long Clerk has to answer about one caller. */
const TIMEOUT_MS = 5000;
/** The longest a session's token may live to be taken at its word. Clerk's live a minute. */
const MAX_SESSION_SECONDS = 300;
/** The scope that puts the organization a person chose in an application's token. */
const ORGANIZATION_SCOPE = 'user:org:read';
/** The host of a development instance, `lcl.dev` in the oldest. */
const DEVELOPMENT_ISSUER = /\.(?:accounts|lcl)\.dev$/;
const USER = /^user_\w+$/;
const ORGANIZATION = /^org_\w+$/;
const API_KEY = /^ak_[\w-]+$/;
const OAUTH_TOKEN = /^oat_[\w-]+$/;
/** The `typ` of an application's token (RFC 9068), which no session carries. */
const OAUTH_TYPES: ReadonlySet<unknown> = new Set(['at+jwt', 'application/at+jwt']);

/** Whom a service admits beside organizations' API keys, by the Clerk instance its environment runs with. */
export interface ClerkAuthSettings {
  /** The secret key of the instance that issues the tokens, `sk_…`: a Worker secret or one of a Secrets Store. */
  secretKey: Secret;
  /**
   * Admits people signed in to your own web app, over the HTTP API alone: a session names no resource, so it never opens
   * MCP. Left out, they are refused.
   */
  sessions?: {
    /** The origins whose pages may call beside this service's own, which needs no naming: `https://app.example.com`. */
    origins?: readonly string[];
  };
  /**
   * Admits people who allowed an application, such as an MCP client, to call this very service for one of their
   * organizations, never beyond what they allowed. Left out, they are refused.
   */
  connect?: {
    /** The client ids of the only applications the HTTP API admits. MCP admits whichever the person allowed. */
    clients?: readonly string[];
  };
  /**
   * How many milliseconds what Clerk answers about a caller is kept, up to 300,000. Zero asks on every request; more lets
   * a revocation wait that long.
   *
   * @default 0
   */
  cacheTtlMs?: number;
}

/** What a request expects of the token it brings, whatever its kind. */
interface Expected {
  surface: AccessTokenContext['surface'];
  audience: readonly string[];
  /** The origins whose pages may bring a session. */
  origins: readonly string[];
  /** The only applications admitted, or undefined for whichever the person allowed. */
  clients: readonly string[] | undefined;
}
/** Whether claims say what one of them must. */
type Holds = (claims: Claims, expected: Expected) => boolean;
/** What a token must say, by the name a log gives each: the first that does not hold is why it is refused. */
type ClaimChecks = readonly (readonly [name: Lowercase<string>, holds: Holds])[];

const isId = (pattern: RegExp, value: unknown): value is string =>
  typeof value === 'string' && pattern.test(value);

/** Whether an `aud`, one or a list, names a resource this request may reach. */
const namesResource = (aud: unknown, audience: readonly string[]): boolean =>
  [aud].flat().some((resource) => typeof resource === 'string' && audience.includes(resource));

/**
 * What makes claims a person's own session in their browser. Clerk signs several kinds of token with one key, so a valid
 * signature does not say it: `sid` and `v` are what only a session has, and `sub` says whose a token is.
 */
const SESSION: ClaimChecks = [
  ['sub', ({ sub }) => isId(USER, sub)],
  ['sid', ({ sid }) => typeof sid === 'string'],
  ['v', ({ v }) => v === 2],
  ['lifetime', ({ iat, exp }) => Number(exp) - Number(iat) <= MAX_SESSION_SECONDS],
  // Someone in the person's place: Clerk's staff or your own, and an AI agent in a browser.
  ['act', ({ act }) => act === undefined],
  ['agt', ({ agt }) => agt === undefined],
  // `pending` until the person ends a task, such as setting up a second factor.
  ['sts', ({ sts }) => sts === undefined || sts === 'active'],
  ['azp', ({ azp }, { origins }) => typeof azp === 'string' && origins.includes(azp)],
  // It names no resource unless the instance adds one, which must then be this.
  [
    'aud',
    ({ aud }, { surface, audience }) =>
      surface === 'http' && (aud === undefined || namesResource(aud, audience)),
  ],
  ['o', ({ o }) => isRecord(o) && isId(ORGANIZATION, o.id)],
];
/** What makes claims the token of an application a person allowed to call this very service for one organization. */
const CONSENT: ClaimChecks = [
  ['sub', ({ sub }) => isId(USER, sub)],
  ['act', ({ act }) => act === undefined],
  ['aud', ({ aud }, { audience }) => namesResource(aud, audience)],
  [
    'client_id',
    ({ client_id: client }, { clients }) =>
      typeof client === 'string' && (clients === undefined || clients.includes(client)),
  ],
  ['org_id', ({ org_id: organization }) => isId(ORGANIZATION, organization)],
];
/** The first of a token's checks that does not hold, or undefined when all do. */
const wrongClaim = (checks: ClaimChecks, claims: Claims, expected: Expected): Lowercase<string> | undefined =>
  checks.find(([, holds]) => !holds(claims, expected))?.[0];

/** The scopes of an application's token: `scope`, or the list `scp`. */
const scopesOfToken = ({ scope, scp }: Claims): string[] =>
  [scope, scp].flat().flatMap((entry) => (typeof entry === 'string' ? entry.split(' ').filter(Boolean) : []));

/** A list of names Clerk answers, refused when it is none: a malformed answer decides nothing. */
const answeredNames = (list: unknown): string[] => {
  if (!Array.isArray(list) || !list.every((name) => typeof name === 'string')) {
    throw new ProjectError('Clerk answered no list of names.');
  }
  return list;
};
/** The `exp` of a claim, in seconds, for an expiry Clerk answers in milliseconds: none for what never expires. */
const expiryOf = (expiration: unknown): Claims =>
  typeof expiration === 'number' ? { exp: Math.floor(expiration / 1000) } : {};
/** Whether Clerk says a key or a token still stands. An answer that does not say it throws. */
const stands = ({ revoked, expired }: Readonly<Record<string, unknown>>): boolean =>
  !decisionOf(revoked) && !decisionOf(expired);

/** The person of a session, with what its role granted less than a minute ago. */
const sessionCaller = (claims: Claims, applicationScopes: readonly string[]): Admitted => {
  const { sub, azp, o } = claims;
  const organizationId = String(isRecord(o) && o.id);
  return {
    actorId: String(sub),
    actorKind: 'user',
    organizationId,
    scopes: scopesOf(sessionPermissions(claims), applicationScopes),
    clientId: String(azp),
    credential: 'session',
    claims: { ...claims, org_id: organizationId },
  };
};

/** The claims of an application's token as Clerk answers them now, or `null` when it no longer stands. */
const currentConsent = async (ask: AskClerk, token: string): Promise<Claims | null> => {
  const answer = await ask('/oauth_applications/access_tokens/verify', { access_token: token });
  // A JWT that expired is answered `active: false` alone.
  if (!answer || answer.active === false || !stands(answer)) {
    return null;
  }
  const { subject: sub, client_id, org_id, scopes, aud, act, expiration } = answer;
  return {
    sub,
    client_id,
    org_id,
    scope: answeredNames(scopes).join(' '),
    aud,
    act,
    ...expiryOf(expiration),
  };
};

/** The permissions of a person's role in an organization now, or `null` when they are no member of it. */
const currentPermissions = async (ask: AskClerk, { sub, org_id }: Claims): Promise<string[] | null> => {
  if (!isId(USER, sub) || !isId(ORGANIZATION, org_id)) {
    return null;
  }
  const answer = await ask(`/organizations/${org_id}/memberships?${new URLSearchParams({ user_id: sub })}`);
  // Clerk ignores a user it does not know, and answers the others: only a record that names both is theirs.
  const membership = recordsOf(answer ? answer.data : []).find(
    ({ organization, public_user_data: person }) =>
      isRecord(organization) && organization.id === org_id && isRecord(person) && person.user_id === sub
  );
  const { banned, deprovisioned } = isRecord(membership?.public_user_data) ? membership.public_user_data : {};
  return membership && !banned && !deprovisioned ? answeredNames(membership.permissions) : null;
};

/** The person an application acts for, with what both the consent and their role grant. */
const consentCaller = (claims: Claims, granted: readonly string[]): Admitted => ({
  actorId: String(claims.sub),
  actorKind: 'user',
  organizationId: String(claims.org_id),
  scopes: sharedGrants(granted, scopesOfToken(claims)),
  clientId: String(claims.client_id),
  credential: 'consent',
  claims,
});

/** The organization whose API key Clerk knows. The key of a person or of a machine names no organization. */
const keyCaller = async (ask: AskClerk, presented: string): Promise<Admitted | Refused> => {
  const key = await ask('/api_keys/verify', { secret: presented });
  if (!key || !stands(key)) {
    return { refused: 'revoked' };
  }
  const { id: clientId, subject, scopes, expiration } = key;
  if (!isId(ORGANIZATION, subject) || typeof clientId !== 'string') {
    return { refused: 'subject' };
  }
  return {
    actorId: subject,
    actorKind: 'service',
    organizationId: subject,
    scopes: answeredNames(scopes),
    clientId,
    credential: 'api_key',
    claims: expiryOf(expiration),
  };
};

/** Whether a text is an origin exactly as a browser writes it: HTTPS, or HTTP on this machine. */
const isWebOrigin = (origin: string): boolean => {
  const url = URL.parse(origin);
  return (
    url?.origin === origin &&
    (url.protocol === 'https:' || (url.protocol === 'http:' && LOOPBACK_HOSTS.has(url.hostname)))
  );
};

/** Where this service's own pages are: the origins of the resources it is, which a Preview and `vp dev` name as reached. */
const ownOrigins = (audience: readonly string[]): string[] =>
  audience.flatMap((resource) => URL.parse(resource)?.origin ?? []).filter(isWebOrigin);

/** Refuses a setting it does not take, and those that would admit nobody, such as a variable the environment does not have. */
const checkSettings = (stated: ClerkAuthSettings): void => {
  const { sessions, connect, cacheTtlMs = 0 } = stated;
  refuseUnknownSettings('clerkAuth', stated, ['secretKey', 'sessions', 'connect', 'cacheTtlMs']);
  refuseUnknownSettings('clerkAuth: sessions', sessions, ['origins']);
  refuseUnknownSettings('clerkAuth: connect', connect, ['clients']);
  refuseMistake(
    !(sessions?.origins ?? []).every(isWebOrigin),
    'clerkAuth: sessions.origins takes origins as a browser writes them, without a path, such as https://app.example.com.'
  );
  refuseMistake(
    connect?.clients && !connect.clients.every(Boolean),
    'clerkAuth: connect.clients takes the client ids of the applications the HTTP API admits.'
  );
  checkCacheTtl('clerkAuth', cacheTtlMs);
};

/** The key Clerk is asked with, refused when it is not the secret key of the instance that issues the tokens. */
const secretKeyOf = async (secret: Secret, issuer: string): Promise<string> => {
  const key = await secretText('clerkAuth: secretKey', secret);
  refuseMistake(
    /^(?:pk|ak)_/.test(key),
    'clerkAuth: secretKey takes the secret key of the instance, sk_…, never its publishable key or the key of a machine.'
  );
  refuseMistake(
    /^(?:sk_)?test_/.test(key) !== DEVELOPMENT_ISSUER.test(issuer),
    'clerkAuth: secretKey and tokens.issuer are of two Clerk instances, one of development and one of production.'
  );
  return key;
};

/**
 * What `defineAuth` takes in a `verifier.ts` whose callers sign in with Clerk. `settings` reads the Worker's environment,
 * so each one names its own instance; `tokens.issuer` in `nube.config.ts` is that instance's Frontend API URL.
 * In a shared package, `defineAuth<E>` names the environment: with `clerkAuth<E>` the compiler reads no setting's name.
 *
 * @see [docs/guides/clerk.md](https://github.com/getarbol/nube/blob/main/docs/guides/clerk.md)
 * @example
 * export default defineAuth(
 *   clerkAuth((env) => ({ secretKey: env.CLERK_SECRET_KEY, sessions: {}, connect: {} }))
 * );
 */
export const clerkAuth = <E = RegisteredEnv, S extends ClerkAuthSettings = ClerkAuthSettings>(
  settings: (env: E) => S & OnlySettingsOf<ClerkAuthSettings, S>
): Required<Pick<TokenPolicy<E>, 'accessToken' | 'apiKey' | 'issuerScopes'>> => {
  const cached = createGrantCache();

  /** One request's settings, what it expects of a token and how it asks Clerk about one. */
  const requestOf = ({ env, surface, applicationScopes, expected: configured }: AccessTokenContext<E>) => {
    const stated: ClerkAuthSettings = settings(env);
    checkSettings(stated);
    if (!configured) {
      throw new ProjectError(
        'clerkAuth: tokens.issuer in nube.config.ts takes the Frontend API URL of the instance.'
      );
    }
    const { secretKey, sessions, connect, cacheTtlMs = 0 } = stated;
    const { issuer, audience, jwksUri = `${issuer}/.well-known/jwks.json` } = configured;
    const expected: Expected = {
      surface,
      audience,
      origins: [...ownOrigins(audience), ...(sessions?.origins ?? [])],
      clients: surface === 'http' ? connect?.clients : undefined,
    };
    /** The caller Clerk answers for a credential, asked again unless its answer is kept. */
    const current = async (credential: string, answer: (ask: AskClerk) => Promise<Admitted | Refused>) =>
      await cached({ credential, env, cacheTtlMs }, async () => {
        const key = await secretKeyOf(secretKey, issuer);
        return await answer(clerkClient(key, AbortSignal.timeout(TIMEOUT_MS)));
      });
    /** The scopes a person's role grants now in the organization a token names, or `null` for no member. */
    const roleScopes = async (ask: AskClerk, claims: Claims) => {
      const permissions = await currentPermissions(ask, claims);
      return permissions && scopesOf(permissions, applicationScopes);
    };
    return { sessions, connect, signer: { issuer, jwksUri }, expected, current, roleScopes };
  };

  return {
    issuerScopes: [ORGANIZATION_SCOPE],

    async accessToken(token, context) {
      const { sessions, connect, signer, expected, current, roleScopes } = requestOf(context);
      const verified = await checkAccessToken(token, signer);
      if (!verified.ok) {
        return { refused: verified.error };
      }
      const claims = verified.value;
      if (!OAUTH_TYPES.has(decodeProtectedHeader(token).typ)) {
        const wrong = wrongClaim(SESSION, claims, expected) ?? (sessions ? undefined : 'sessions');
        return wrong ? { refused: wrong } : sessionCaller(claims, context.applicationScopes);
      }
      const wrong = wrongClaim(CONSENT, claims, expected) ?? (connect ? undefined : 'connect');
      if (wrong) {
        return { refused: wrong };
      }
      return await current(token, async (ask) => {
        const [consent, granted] = await Promise.all([currentConsent(ask, token), roleScopes(ask, claims)]);
        const isSame = ['sub', 'client_id', 'org_id'].every((name) => consent?.[name] === claims[name]);
        if (!consent || !isSame) {
          return { refused: 'revoked' };
        }
        return granted ? consentCaller(claims, granted) : { refused: 'membership' };
      });
    },

    async apiKey(key, context) {
      const { connect, expected, current, roleScopes } = requestOf(context);
      if (API_KEY.test(key)) {
        return await current(key, async (ask) => await keyCaller(ask, key));
      }
      if (!OAUTH_TOKEN.test(key)) {
        return { refused: 'opaque' };
      }
      if (!connect) {
        return { refused: 'connect' };
      }
      const admitted = await current(key, async (ask) => {
        const claims = await currentConsent(ask, key);
        const granted = claims && (await roleScopes(ask, claims));
        return granted ? consentCaller(claims, granted) : { refused: claims ? 'membership' : 'revoked' };
      });
      if (!admitted || isRefused(admitted)) {
        return admitted;
      }
      // Checked after the answer, which may be one kept from a request that expected another resource.
      const wrong = wrongClaim(CONSENT, admitted.claims ?? {}, expected);
      return wrong ? { refused: wrong } : admitted;
    },
  };
};
