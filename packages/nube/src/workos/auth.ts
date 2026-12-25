/**
 * Callers WorkOS signs in, asked about live: a person's AuthKit session, the token of an application a person allowed
 * (Connect), a machine's token (Connect M2M) and an API key. A token says who calls and the most it may do; WorkOS
 * says what is left of that now, so a removed role, membership, consent or application stops working at once.
 */
import { askService, decisionOf, recordsOf } from '../access/service';
import type { RegisteredEnv } from '../core/application/handler';
import { namesIssuer, verifyAccessToken } from '../core/identity/access-tokens';
import type { AccessTokenContext, TokenPolicy } from '../core/identity/admission';
import { checkCacheTtl, createGrantCache } from '../core/identity/grant-cache';
import type { Admitted, Claims, Credential } from '../core/identity/principal';
import { resolveScopeGroups, sharedGrants } from '../core/identity/scopes';
import { ProjectError, isRecord, refuseMistake } from '../core/internal/checks';
import { sha256Hex } from '../core/internal/identifiers';
import { secretText } from '../core/internal/secrets';
import type { Secret } from '../core/internal/secrets';
import { refuseUnknownSettings } from '../core/internal/settings';
import type { OnlySettingsOf } from '../core/internal/settings';
import { activeMembership, everyRecord, isMembershipId, workosClient } from './api';
import type { AskWorkos } from './api';

/** How long WorkOS has to answer about one caller. */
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
   * never MCP. `issuer` is the `iss` of a session, `https://api.workos.com/user_management/<client id>` or the same
   * path at a custom authentication domain, and `clients` the ids of the applications admitted. `jwksUri` says where the
   * signing keys are, `https://api.workos.com/sso/jwks/<client id>`; without it the issuer's metadata does.
   */
  sessions?: { issuer: string; clients: readonly string[]; jwksUri?: string };
  /**
   * People who allowed an application, such as an MCP client, whose tokens `tokens.issuer` signs: the AuthKit domain.
   *
   * `introspection` holds the client secret of each application that can say whether a consent still stands, by client
   * id. The first is one of your own (first-party) and answers for every client without a secret, as MCP clients are.
   * An application with a secret answers for itself alone, so list it too. `clients`, when given, are the only
   * applications the HTTP API admits; MCP admits whichever the person allowed.
   */
  connect?: { introspection: Readonly<Record<string, Secret>>; clients?: readonly string[] };
  /**
   * Groups a role may grant at once, as `<group>:<namespace>` pairs. With `integrations:notebook`, a role that holds
   * `integrations:*` or `integrations:notebook:*` reaches the scopes of `notebook`, which keep their names.
   */
  scopeGroups?: readonly string[];
  /** Opt in only if a revocation can wait this long, up to 300,000. Zero, the default, asks on every request. */
  cacheTtlMs?: number;
}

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
 * Whether claims are those of a person's own token. WorkOS signs several families of tokens with one key, so a valid
 * signature does not say it: `sid` and `auth_time` are what every token of a sign-in has, an agent's names another
 * `sub_profile` and a widget's a `sub_type`. `act` and `impersonator` name who acts in the person's place.
 */
const isPersonal = ({
  sid,
  auth_time: signedIn,
  iat,
  sub_profile: profile = 'user',
  ...claims
}: Claims): boolean =>
  typeof sid === 'string' &&
  typeof signedIn === 'number' &&
  typeof iat === 'number' &&
  iat <= Date.now() / 1000 + CLOCK_SKEW_SECONDS &&
  profile === 'user' &&
  [claims.sub_type, claims.act, claims.impersonator].every((claim) => claim === undefined);

/** The person verified claims name, or `null` when they are not a person's own. */
const personOf = (
  claims: Claims,
  credential: 'session' | 'consent',
  ceiling: readonly string[]
): Person | null => {
  const {
    sub,
    org_id: organizationId,
    client_id: clientId,
    organization_membership_id: membershipId,
  } = claims;
  if (!isPersonal(claims) || typeof clientId !== 'string' || !clientId) {
    return null;
  }
  // A token that names its membership in a way no membership is named is refused, never looked up instead.
  if (membershipId !== undefined && !isMembershipId(membershipId)) {
    return null;
  }
  return isId(USER, sub) && isId(ORGANIZATION, organizationId)
    ? { credential, userId: sub, organizationId, clientId, membershipId, ceiling, claims }
    : null;
};

/** The person of a session, whose `permissions` are those of the roles it was signed in with. */
const sessionPerson = async (
  token: string,
  { clients, ...signer }: NonNullable<WorkosAuthSettings['sessions']>
): Promise<Person | null> => {
  const claims = await verifyAccessToken(token, signer);
  const { permissions = [] } = claims ?? {};
  const person = claims && isPermissions(permissions) ? personOf(claims, 'session', permissions) : null;
  if (!person || !clients.includes(person.clientId)) {
    return null;
  }
  // A `scope` is the mark of a consent, which is never a session, and a session is for its own application alone.
  const { scope, aud } = person.claims;
  return scope === undefined && (aud === undefined || aud === person.clientId) ? person : null;
};

/** The person who allowed an application to use this very resource, as `scope` says how far. */
const consentPerson = (
  claims: Claims,
  { surface, expected }: AccessTokenContext,
  clients: readonly string[] | undefined
): Person | null => {
  const { scope, aud } = claims;
  if (typeof scope !== 'string' || typeof aud !== 'string' || !expected?.audience.includes(aud)) {
    return null;
  }
  const person = personOf(claims, 'consent', scope.split(' '));
  return person && surface === 'http' && clients && !clients.includes(person.clientId) ? null : person;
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
    (answer.exp === undefined || Number(answer.exp) > Date.now() / 1000)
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

/** The caller a person is now: an active member, with what its roles still grant of what the credential allows. */
const currentMember = async (
  ask: AskWorkos,
  person: Person,
  groups: readonly string[]
): Promise<Admitted | null> => {
  const { credential, userId, organizationId, clientId, membershipId, ceiling, claims } = person;
  const [member, organizationRoles, claimedRoles] = await Promise.all([
    activeMembership(ask, { userId, organizationId }),
    ask(`/authorization/organizations/${organizationId}/roles`),
    // Read beside the rest when the token names its membership. A failure here is no answer: the read below decides.
    membershipId ? assignedRoles(ask, membershipId).catch(() => undefined) : undefined,
  ]);
  if (!member || (membershipId && member.id !== membershipId)) {
    return null;
  }
  const held = new Set([
    ...slugsOf([member.role, ...(Array.isArray(member.roles) ? member.roles : [])]),
    ...(claimedRoles ?? (await assignedRoles(ask, member.id))),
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

/** The machine a token names, with what its application is granted now rather than when the token was signed. */
const currentMachine = async (ask: AskWorkos, claims: Claims): Promise<Admitted | null> => {
  const { sub: clientId, org_id: organizationId } = claims;
  if (!isId(CLIENT, clientId) || !isId(ORGANIZATION, organizationId)) {
    return null;
  }
  const application = await ask(`/connect/applications/${clientId}`, { mayBeAbsent: true });
  const isItself =
    application?.application_type === 'm2m' &&
    application.client_id === clientId &&
    application.organization_id === organizationId;
  return isItself
    ? {
        actorId: clientId,
        actorKind: 'service',
        organizationId,
        scopes: answeredPermissions(application.scopes),
        clientId,
        credential: 'machine',
        claims,
      }
    : null;
};

/** The caller of an API key WorkOS knows: its organization, or a member with what the key still allows. */
const keyCaller = async (
  ask: AskWorkos,
  presented: string,
  groups: readonly string[]
): Promise<Admitted | null> => {
  const answer = await ask('/api_keys/validations', { body: { value: presented }, repeat: true });
  const key = answer?.api_key;
  // WorkOS answers `null` for a key it does not know. Without the field, it said nothing of the key.
  if (key === null) {
    return null;
  }
  if (!isRecord(key)) {
    throw new ProjectError('WorkOS answered neither a key nor that there is none.');
  }
  // A key issued to a registered agent acts for someone else, as a delegated token does.
  if (answer?.agent_registration_id || !isRecord(key.owner) || typeof key.id !== 'string') {
    return null;
  }
  const { id: clientId, owner, permissions, expires_at: expiry } = key;
  const expiresAt = expiry === null || expiry === undefined ? undefined : Date.parse(String(expiry));
  if (expiresAt !== undefined && !(expiresAt > Date.now())) {
    return null;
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
      scopes,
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
        groups
      )
    : null;
};

/** Refuses a setting it does not take, and those that would admit nobody, such as a variable the environment does not have. */
const checkSettings = (stated: WorkosAuthSettings): void => {
  const { sessions, connect, scopeGroups, cacheTtlMs = 0 } = stated;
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
  // An empty list closes the HTTP API to every application. One with no id in it is a variable nobody set.
  refuseMistake(
    connect?.clients?.some((id) => !id),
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
 * ```ts
 * export default defineAuth(
 *   workosAuth((env) => ({
 *     apiKey: env.WORKOS_API_KEY,
 *     sessions: { issuer: env.WORKOS_SESSION_ISSUER, clients: [env.WORKOS_CLIENT_ID] },
 *     connect: { introspection: { [env.WORKOS_CONNECT_CLIENT_ID]: env.WORKOS_CONNECT_CLIENT_SECRET } },
 *   }))
 * );
 * ```
 */
export const workosAuth = <E = RegisteredEnv, S extends WorkosAuthSettings = WorkosAuthSettings>(
  settings: (env: E) => S & OnlySettingsOf<WorkosAuthSettings, S>
): Required<Pick<TokenPolicy<E>, 'accessToken' | 'apiKey'>> => {
  const cached = createGrantCache();

  /** The settings of this environment, and the caller WorkOS answers for a credential while its answer is kept. */
  const environment = (env: E) => {
    const stated: WorkosAuthSettings = settings(env);
    checkSettings(stated);
    const { cacheTtlMs = 0 } = stated;
    const current = async (
      credential: string,
      ask: (workos: AskWorkos, key: string) => Promise<Admitted | null>
    ) =>
      await cached({ credential, env, cacheTtlMs }, async () => {
        const key = await secretText('workosAuth: apiKey', stated.apiKey);
        return await ask(workosClient(key, AbortSignal.timeout(TIMEOUT_MS)), key);
      });
    return { ...stated, groups: stated.scopeGroups ?? [], current };
  };

  return {
    async accessToken(token, context) {
      const { sessions, connect, groups, current } = environment(context.env);
      refuseMistake(
        sessions && connect && sessions.issuer === context.expected?.issuer,
        'workosAuth: sessions.issuer is the iss of a session, never the AuthKit domain that tokens.issuer names.'
      );
      if (sessions && namesIssuer(token, sessions.issuer)) {
        const person = context.surface === 'http' ? await sessionPerson(token, sessions) : null;
        return person && (await current(token, (workos) => currentMember(workos, person, groups)));
      }
      if (!context.expected || !namesIssuer(token, context.expected.issuer)) {
        return null;
      }
      // The audience is checked below: a machine's token names the WorkOS environment, and a person's this resource.
      const { audience: _, ...signer } = context.expected;
      const claims = await verifyAccessToken(token, signer);
      if (claims && claims.sub === claims.client_id) {
        return await current(token, (workos) => currentMachine(workos, claims));
      }
      const person = claims && connect ? consentPerson(claims, context, connect.clients) : null;
      if (!person || !connect) {
        return null;
      }
      return await current(token, async (workos) => {
        const [stands, member] = await Promise.all([
          consentStands(token, person.claims, connect.introspection),
          currentMember(workos, person, groups),
        ]);
        return stands ? member : null;
      });
    },

    async apiKey(key, { env }) {
      if (!API_KEY.test(key)) {
        return null;
      }
      const { groups, current } = environment(env);
      return await current(key, async (workos, own) =>
        // The Worker's own key opens all of WorkOS: it is never a caller's, whatever WorkOS would answer for it.
        (await sha256Hex(key)) === (await sha256Hex(own)) ? null : await keyCaller(workos, key, groups)
      );
    },
  };
};
