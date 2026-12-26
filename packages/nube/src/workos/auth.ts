import { askService, decisionOf, recordsOf } from '../access/service';
import type { RegisteredEnv } from '../core/application/handler';
import { checkAccessToken, namesIssuer } from '../core/identity/access-tokens';
import type { AccessTokenContext, TokenPolicy } from '../core/identity/admission';
import { DEFAULT_CACHE_TTL_MS, checkCacheTtl, createGrantCache } from '../core/identity/grant-cache';
import { isRefused } from '../core/identity/principal';
import type { Admitted, Claims, Credential, Refused } from '../core/identity/principal';
import { resolveScopeGroups, sharedGrants } from '../core/identity/scopes';
import { ProjectError, isRecord, refuseMistake } from '../core/internal/checks';
/**
 * Callers WorkOS signs in, asked about live: a person's AuthKit session, the token of an application a person allowed
 * (Connect), a machine's token (Connect M2M) and an API key. A token says who calls and the most it may do; WorkOS
 * says what is left of that now, so a removed role, membership, consent or application stops working at once.
 */
import { nowMs, readInstant } from '../core/internal/clock';
import { sha256Hex } from '../core/internal/identifiers';
import { keepLatest } from '../core/internal/latest';
import { secretText } from '../core/internal/secrets';
import type { Secret } from '../core/internal/secrets';
import { refuseUnknownSettings, refuseUnsetNames } from '../core/internal/settings';
import type { OnlySettingsOf } from '../core/internal/settings';
import { activeMembership, everyRecord, isMembershipId, workosClient } from './api';
import type { AskWorkos } from './api';

/** How long WorkOS has to answer each question about a caller, asked once more or not. */
const TIMEOUT_MS = 5000;
/** How far ahead of this clock a token may say it was issued. */
const CLOCK_SKEW_SECONDS = 30;
const USER = /^user_[A-Za-z0-9]+$/;
const ORGANIZATION = /^org_[A-Za-z0-9]+$/;
const CLIENT = /^client_[A-Za-z0-9]+$/;
const API_KEY = /^[A-Za-z0-9_~-]+$/;
const SCOPE_GROUP = /^[a-z][a-z0-9-]*:[a-z][a-z0-9-]*$/;

/** Whom a service admits beside machines and API keys, by the WorkOS environment it runs with. */
export interface WorkosAuthSettings {
  /** The environment's API key, a Worker secret or one of a Secrets Store: `env.WORKOS_API_KEY`. */
  apiKey: Secret;
  /**
   * People signed in to the environment's own applications. A session names no resource, so it opens the HTTP API and
   * never MCP. Without it, no session is admitted.
   */
  sessions?: {
    /**
     * The `iss` of a session: `https://api.workos.com/user_management/<client id>`, or the same path at a custom
     * authentication domain.
     */
    issuer: string;
    /** The ids of the applications admitted, `client_…`: another one of the same environment is refused. */
    clients: readonly string[];
    /** Where the signing keys are, `https://api.workos.com/sso/jwks/<client id>`; without it the issuer's metadata says. */
    jwksUri?: string;
  };
  /**
   * People who allowed an application, such as an MCP client, whose tokens `tokens.issuer` signs: the AuthKit domain.
   * Without it, no consent is admitted, and so no MCP client.
   */
  connect?: {
    /**
     * The client secret of each application that can say whether a consent still stands, by client id. The first is one
     * of your own (first-party) and answers for every client without a secret, as MCP clients are. An application with a
     * secret answers for itself alone, so list it too.
     */
    introspection: Readonly<Record<string, Secret>>;
    /** The only applications the HTTP API admits, when given. MCP admits whichever the person allowed. */
    clients?: readonly string[];
  };
  /**
   * Groups a permission may grant at once, as `<group>:<namespace>` pairs. With `integrations:notebook`, a role, a machine or
   * an API key that holds `integrations:*` or `integrations:notebook:*` reaches the scopes of `notebook`, which keep their names.
   */
  scopeGroups?: readonly string[];
  /**
   * How long an admitted caller is not asked about again, up to 300,000 ms: a revocation takes that much longer. Zero asks
   * on every request.
   *
   * @default 30_000
   */
  cacheTtlMs?: number;
}

/** Where a caller comes in. */
type Surface = AccessTokenContext['surface'];

/** A person a credential names, in one organization, and the most it lets them do. */
interface Person {
  credential: Credential;
  userId: string;
  organizationId: string;
  clientId: string;
  /** The membership the credential names, when it does. */
  membershipId?: string | undefined;
  ceiling: readonly string[];
  claims: Claims;
}

/** What a request expects of the token a person brings. */
interface Expected {
  /** The resources it may be for. A session names one only when a JWT template adds it. */
  audience: readonly string[];
  /** The only applications admitted, or undefined for whichever the person allowed. */
  clients: readonly string[] | undefined;
}
/** What a token must say, by the name a log gives each: the first that does not hold is why it is refused. */
type ClaimChecks = readonly (readonly [
  name: Lowercase<string>,
  holds: (claims: Claims, expected: Expected) => boolean,
])[];

const isId = (pattern: RegExp, value: unknown): value is string =>
  typeof value === 'string' && pattern.test(value);

/** Whether a value is a list of permissions, as a claim or an answer holds them. */
const isPermissions = (list: unknown): list is string[] =>
  Array.isArray(list) && list.every((permission) => typeof permission === 'string');

/** The permissions WorkOS answers, refused when they are none: a malformed answer decides nothing. */
const answeredPermissions = (list: unknown): string[] => {
  if (!isPermissions(list)) {
    throw new ProjectError('WorkOS answered no list of permissions.');
  }
  return list;
};

/**
 * What makes claims a person's own. WorkOS signs several families of tokens with one key, so a valid signature does not say
 * it: `sid` and `auth_time` are what every token of a sign-in has, an agent's names another `sub_profile` and a widget's a
 * `sub_type`. `act` and `impersonator` name who acts in the person's place.
 */
const PERSONAL: ClaimChecks = [
  ['sid', ({ sid }) => typeof sid === 'string'],
  ['auth_time', ({ auth_time: signedIn }) => typeof signedIn === 'number'],
  ['iat', ({ iat }) => typeof iat === 'number' && iat <= nowMs() / 1000 + CLOCK_SKEW_SECONDS],
  ['sub_profile', ({ sub_profile: profile = 'user' }) => profile === 'user'],
  ['sub_type', ({ sub_type: type }) => type === undefined],
  ['act', ({ act }) => act === undefined],
  ['impersonator', ({ impersonator }) => impersonator === undefined],
  ['sub', ({ sub }) => isId(USER, sub)],
  ['org_id', ({ org_id: organization }) => isId(ORGANIZATION, organization)],
  // One that names its membership in a way no membership is named is refused, never looked up instead.
  [
    'organization_membership_id',
    ({ organization_membership_id: id }) => id === undefined || isMembershipId(id),
  ],
  [
    'client_id',
    ({ client_id: client }, { clients }) =>
      typeof client === 'string' && client !== '' && (clients === undefined || clients.includes(client)),
  ],
];
const CHECKS: Readonly<Record<'session' | 'consent', ClaimChecks>> = {
  session: [
    ...PERSONAL,
    // The mark of a consent, which is never a session.
    ['scope', ({ scope }) => scope === undefined],
    // WorkOS adds no `aud`. One of a JWT template is this service's, or the application's own id.
    [
      'aud',
      ({ aud, client_id: own }, { audience }) =>
        aud === undefined ||
        [aud].flat().some((named) => typeof named === 'string' && [own, ...audience].includes(named)),
    ],
    ['permissions', ({ permissions = [] }) => isPermissions(permissions)],
  ],
  consent: [
    ['aud', ({ aud }, { audience }) => typeof aud === 'string' && audience.includes(aud)],
    ['scope', ({ scope }) => typeof scope === 'string'],
    ...PERSONAL,
  ],
};

/** The person that verified claims name, or the first claim that says it is not a credential of this kind. */
const personOf = (
  credential: 'session' | 'consent',
  claims: Claims,
  expected: Expected
): Person | Refused => {
  const [wrong] = CHECKS[credential].find(([, holds]) => !holds(claims, expected)) ?? [];
  if (wrong) {
    return { refused: wrong };
  }
  const { sub, org_id, client_id, organization_membership_id: membershipId, scope, permissions } = claims;
  // The most a consent lets an application do is its `scope`, and a session has the permissions of the roles it was signed with.
  const ceiling = typeof scope === 'string' ? scope.split(' ') : permissions;
  return {
    credential,
    userId: String(sub),
    organizationId: String(org_id),
    clientId: String(client_id),
    membershipId: isMembershipId(membershipId) ? membershipId : undefined,
    ceiling: isPermissions(ceiling) ? ceiling : [],
    claims,
  };
};

/** Whether a consent still stands, asked as the application that can answer for the token's client. */
const consentStands = async (
  token: string,
  { iss, sub, org_id: organization, client_id: client }: Claims,
  introspection: Readonly<Record<string, Secret>>
): Promise<boolean> => {
  const [firstParty = ''] = Object.keys(introspection);
  const clientId = typeof client === 'string' && Object.hasOwn(introspection, client) ? client : firstParty;
  const request = {
    method: 'POST',
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: await secretText(`workosAuth: introspection of ${clientId}`, introspection[clientId]),
      token,
      token_type_hint: 'access_token',
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  };
  const answer = await askService(`${String(iss)}/oauth2/introspection`, request, { repeat: true });
  return (
    decisionOf(answer?.active) &&
    answer?.token_type === 'access_token' &&
    answer.iss === iss &&
    answer.sub === sub &&
    answer.org_id === organization &&
    answer.client_id === client &&
    (answer.exp === undefined || Number(answer.exp) > nowMs() / 1000)
  );
};

/** The slugs of roles, as a membership and an assignment hold them. */
const slugsOf = (roles: readonly unknown[]): string[] =>
  roles.flatMap((role) => (isRecord(role) && typeof role.slug === 'string' ? [role.slug] : []));

/** The slugs of the organization roles a membership was assigned, directly or through a group. */
const assignedRoles = async (ask: AskWorkos, membershipId: string): Promise<string[]> => {
  const path = `/authorization/organization_memberships/${membershipId}/role_assignments`;
  // Without the type, every note or project shared with the member would be read too.
  const assignments = await everyRecord(ask, path, {
    filters: { resource_type_slug: 'organization' },
  });
  const ofOrganization = assignments.filter(
    ({ resource, organization_membership_id: owner }) =>
      owner === membershipId && isRecord(resource) && resource.resource_type_slug === 'organization'
  );
  return slugsOf(ofOrganization.map(({ role }) => role));
};

/** How many memberships are remembered: past it, the oldest goes. */
const REMEMBERED = 1024;

/** What the Worker knows about every person, whoever is asked about. */
interface Known {
  /** The groups a role may grant at once (`scopeGroups`). */
  groups: readonly string[];
  /**
   * The membership each person had last in each organization, for a credential that names none, as an API key. It
   * decides nothing: it says whose roles to read beside the rest, and WorkOS still says which membership is theirs.
   */
  lastMemberships: Map<string, string>;
}

/** The caller a person is now: an active member, with what its roles still grant of what the credential allows. */
const currentMember = async (
  ask: AskWorkos,
  person: Person,
  { groups, lastMemberships }: Known
): Promise<Admitted | Refused> => {
  const { credential, userId, organizationId, clientId, membershipId, ceiling, claims } = person;
  const inOrganization = `${userId}:${organizationId}`;
  const expected = membershipId ?? lastMemberships.get(inOrganization);
  const [member, organizationRoles, expectedRoles] = await Promise.all([
    activeMembership(ask, { userId, organizationId }),
    ask(`/authorization/organizations/${organizationId}/roles`),
    // Read beside the rest when the membership is known. A failure here is no answer: the read below decides.
    expected ? assignedRoles(ask, expected).catch(() => undefined) : undefined,
  ]);
  if (!member || (membershipId && member.id !== membershipId)) {
    return { refused: 'membership' };
  }
  keepLatest(lastMemberships, REMEMBERED, inOrganization, member.id);
  const held = new Set([
    ...slugsOf([member.role, ...(Array.isArray(member.roles) ? member.roles : [])]),
    ...((member.id === expected ? expectedRoles : undefined) ?? (await assignedRoles(ask, member.id))),
  ]);
  const granted = recordsOf(organizationRoles?.data)
    .filter(({ slug, resource_type_slug: type }) => type === 'organization' && held.has(String(slug)))
    .flatMap(({ permissions }) => answeredPermissions(permissions));
  const caller: Admitted = {
    actorId: userId,
    actorKind: 'user',
    organizationId,
    scopes: sharedGrants(resolveScopeGroups(granted, groups), resolveScopeGroups(ceiling, groups)),
    clientId,
    credential,
    claims: {
      ...claims,
      sub: userId,
      org_id: organizationId,
      organization_membership_id: member.id,
      // By the names a session gives them. A token's own are those of the moment it was signed.
      role: slugsOf([member.role])[0],
      roles: [...held],
    },
  };
  return caller;
};

/** The machine a token names, with what its application is granted now of the `scope` that the token was signed with. */
const currentMachine = async (
  ask: AskWorkos,
  claims: Claims,
  groups: readonly string[]
): Promise<Admitted | Refused> => {
  const { sub: clientId, org_id: organizationId, scope } = claims;
  if (!isId(CLIENT, clientId)) {
    return { refused: 'sub' };
  }
  if (!isId(ORGANIZATION, organizationId)) {
    return { refused: 'org_id' };
  }
  if (scope !== undefined && typeof scope !== 'string') {
    return { refused: 'scope' };
  }
  const application = await ask(`/connect/applications/${clientId}`, { mayBeAbsent: true });
  const isItself =
    application?.application_type === 'm2m' &&
    application.client_id === clientId &&
    application.organization_id === organizationId;
  if (!isItself) {
    return { refused: 'revoked' };
  }
  const granted = resolveScopeGroups(answeredPermissions(application.scopes), groups);
  return {
    actorId: clientId,
    actorKind: 'service',
    organizationId,
    scopes:
      scope === undefined ? granted : sharedGrants(granted, resolveScopeGroups(scope.split(' '), groups)),
    clientId,
    credential: 'machine',
    claims,
  };
};

/** The caller of an API key WorkOS knows: its organization, or a member with what the key still allows. */
const keyCaller = async (ask: AskWorkos, presented: string, known: Known): Promise<Admitted | Refused> => {
  const answer = await ask('/api_keys/validations', { body: { value: presented }, repeat: true });
  const key = answer?.api_key;
  // WorkOS answers `null` for a key it does not know. Without the field, it said nothing of the key.
  if (key === null) {
    return { refused: 'revoked' };
  }
  if (!isRecord(key) || typeof key.id !== 'string') {
    throw new ProjectError('WorkOS answered neither a key nor that there is none.');
  }
  const { id: clientId, owner, permissions, expires_at: expiry } = key;
  // A key issued to a registered agent acts for someone else, as a delegated token does.
  if (answer?.agent_registration_id || !isRecord(owner)) {
    return { refused: 'owner' };
  }
  const expires = expiry !== null && expiry !== undefined;
  const expiresAt = expires ? readInstant(String(expiry))?.epochMilliseconds : undefined;
  if (expires && !(expiresAt !== undefined && expiresAt > nowMs())) {
    return { refused: 'exp' };
  }
  // As a token's, the expiry is a claim, which no kept answer outlives.
  const claims = expiresAt === undefined ? {} : { exp: Math.floor(expiresAt / 1000) };
  const scopes = answeredPermissions(permissions);
  const credential = 'api_key';
  if (owner.type === 'organization' && isId(ORGANIZATION, owner.id)) {
    return {
      actorId: owner.id,
      actorKind: 'service',
      organizationId: owner.id,
      scopes: resolveScopeGroups(scopes, known.groups),
      clientId,
      credential,
      claims,
    };
  }
  const isMember = owner.type === 'user' && isId(USER, owner.id) && isId(ORGANIZATION, owner.organization_id);
  return isMember
    ? await currentMember(
        ask,
        {
          credential,
          userId: String(owner.id),
          organizationId: String(owner.organization_id),
          clientId,
          ceiling: scopes,
          claims,
        },
        known
      )
    : { refused: 'owner' };
};

/** Refuses a setting it does not take, and those that would admit nobody, such as a variable the environment does not have. */
const checkSettings = (stated: WorkosAuthSettings): void => {
  const { sessions, connect, scopeGroups, cacheTtlMs = DEFAULT_CACHE_TTL_MS } = stated;
  refuseUnknownSettings('workosAuth', stated, ['apiKey', 'sessions', 'connect', 'scopeGroups', 'cacheTtlMs']);
  refuseUnknownSettings('workosAuth: sessions', sessions, ['issuer', 'clients', 'jwksUri']);
  refuseUnknownSettings('workosAuth: connect', connect, ['introspection', 'clients']);
  refuseMistake(
    sessions &&
      (!sessions.issuer || !sessions.clients.length || !sessions.clients.every((id) => CLIENT.test(id))),
    'workosAuth: sessions takes the issuer of a session and the client ids of the applications it admits.'
  );
  refuseMistake(
    connect && !Object.keys(connect.introspection).length,
    'workosAuth: connect.introspection takes the client secret of a first-party application, by its client id.'
  );
  // An empty list closes the HTTP API to every application. One with no id in it, or no list, is a variable nobody set.
  refuseUnsetNames(
    connect,
    'clients',
    'workosAuth: connect.clients takes the client ids of the applications the HTTP API admits.'
  );
  refuseMistake(
    scopeGroups?.some((pair) => !SCOPE_GROUP.test(pair)),
    'workosAuth: scopeGroups takes <group>:<namespace> pairs, such as integrations:notebook.'
  );
  checkCacheTtl('workosAuth', cacheTtlMs);
};

/**
 * What `defineAuth` takes in a `verifier.ts` whose callers sign in with WorkOS. `settings` reads the Worker's
 * environment, so each one names its own WorkOS environment; `tokens.issuer` in `nube.config.ts` is the AuthKit domain.
 * In a shared package, `defineAuth<E>` names the environment: with `workosAuth<E>` the compiler reads no setting's name.
 *
 * @see [docs/guides/workos.md](https://github.com/getarbol/nube/blob/main/docs/guides/workos.md)
 * @example
 * export default defineAuth(
 *   workosAuth((env) => ({
 *     apiKey: env.WORKOS_API_KEY,
 *     sessions: { issuer: env.WORKOS_SESSION_ISSUER, clients: [env.WORKOS_CLIENT_ID] },
 *     connect: { introspection: { [env.WORKOS_CONNECT_CLIENT_ID]: env.WORKOS_CONNECT_CLIENT_SECRET } },
 *   }))
 * );
 */
export const workosAuth = <E = RegisteredEnv, S extends WorkosAuthSettings = WorkosAuthSettings>(
  settings: (env: E) => S & OnlySettingsOf<WorkosAuthSettings, S>
): Required<Pick<TokenPolicy<E>, 'accessToken' | 'apiKey'>> => {
  const cached = createGrantCache();
  /** Each environment's own: the same person has another membership in another WorkOS environment. */
  const memberships = new WeakMap<object, Map<string, string>>();

  /** The settings of this environment, and the caller WorkOS answers for a credential while its answer is kept. */
  const environment = (env: E) => {
    const stated: WorkosAuthSettings = settings(env);
    checkSettings(stated);
    const { cacheTtlMs = DEFAULT_CACHE_TTL_MS } = stated;
    const lastMemberships = memberships.get(env as object) ?? new Map<string, string>();
    memberships.set(env as object, lastMemberships);
    const current = async (
      credential: string,
      ask: (workos: AskWorkos, key: string) => Promise<Admitted | Refused>
    ) =>
      await cached({ credential, env, cacheTtlMs }, async () => {
        const key = await secretText('workosAuth: apiKey', stated.apiKey);
        const workos: AskWorkos = async (path, question) =>
          await workosClient(key, AbortSignal.timeout(TIMEOUT_MS))(path, question);
        return await ask(workos, key);
      });
    return { ...stated, known: { groups: stated.scopeGroups ?? [], lastMemberships }, current };
  };

  /** The person signed in to one of the environment's own applications. */
  const sessionCaller = async (
    token: string,
    surface: Surface,
    {
      clients,
      audience,
      ...signer
    }: NonNullable<WorkosAuthSettings['sessions']> & Pick<Expected, 'audience'>,
    { known, current }: ReturnType<typeof environment>
  ) => {
    const verified = await checkAccessToken(token, signer);
    if (!verified.ok) {
      return { refused: verified.error };
    }
    // A session names no resource, and an MCP server admits only what names it.
    if (surface !== 'http') {
      return { refused: 'aud' as const };
    }
    const person = personOf('session', verified.value, { audience, clients });
    return isRefused(person)
      ? person
      : await current(token, (workos) => currentMember(workos, person, known));
  };

  /** Whom the token of an application names: a machine, which is the application itself, or the person who allowed it. */
  const applicationCaller = async (
    token: string,
    surface: Surface,
    { audience, ...signer }: NonNullable<AccessTokenContext['expected']>,
    { connect, known, current }: ReturnType<typeof environment>
  ) => {
    // Where AuthKit publishes its keys, so the first token a Worker sees waits for them and not for the metadata before.
    const keys = { jwksUri: `${signer.issuer}/oauth2/jwks`, ...signer };
    // The audience is checked below: a machine's token names the WorkOS environment, and a person's this resource.
    const verified = await checkAccessToken(token, keys);
    if (!verified.ok) {
      return { refused: verified.error };
    }
    const claims = verified.value;
    if (claims.sub === claims.client_id) {
      return await current(token, (workos) => currentMachine(workos, claims, known.groups));
    }
    // A person chooses their own MCP client, so the list holds the HTTP API alone.
    const clients = surface === 'http' ? connect?.clients : undefined;
    const person = personOf('consent', claims, { audience, clients });
    if (isRefused(person)) {
      return person;
    }
    if (!connect) {
      return { refused: 'connect' as const };
    }
    return await current(token, async (workos) => {
      const [stands, member] = await Promise.all([
        consentStands(token, claims, connect.introspection),
        currentMember(workos, person, known),
      ]);
      return stands ? member : { refused: 'revoked' };
    });
  };

  return {
    async accessToken(token, { env, surface, expected }) {
      const stated = environment(env);
      const { sessions, connect } = stated;
      refuseMistake(
        sessions && connect && sessions.issuer === expected?.issuer,
        'workosAuth: sessions.issuer is the iss of a session, never the AuthKit domain that tokens.issuer names.'
      );
      if (sessions && namesIssuer(token, sessions.issuer)) {
        return await sessionCaller(
          token,
          surface,
          { ...sessions, audience: expected?.audience ?? [] },
          stated
        );
      }
      if (expected && namesIssuer(token, expected.issuer)) {
        return await applicationCaller(token, surface, expected, stated);
      }
      return { refused: 'iss' };
    },

    async apiKey(key, { env }) {
      if (!API_KEY.test(key)) {
        return { refused: 'opaque' };
      }
      const { known, current } = environment(env);
      return await current(key, async (workos, own) =>
        // The Worker's own key opens all of WorkOS: it is never a caller's, whatever WorkOS would answer for it.
        (await sha256Hex(key)) === (await sha256Hex(own))
          ? { refused: 'own_key' }
          : await keyCaller(workos, key, known)
      );
    },
  };
};
