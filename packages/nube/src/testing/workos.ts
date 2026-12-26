import type { AccessHolder } from '../core/execution/access-check';
/**
 * WorkOS for a project's tests: an organization, every kind of caller `workosAuth` admits, what Fine-Grained Authorization
 * decides about its people and the accounts it connected. The project's own `verifier.ts` and `policy.ts` decide about each,
 * over signed tokens: what is invented is what WorkOS holds.
 */
import type { ResourceName } from '../core/execution/policy';
import type { Claims } from '../core/identity/principal';
import { nowMs } from '../core/internal/clock';
import type { WorkosAuthSettings } from '../workos/auth';
import type { VerifiedLogin } from '../workos/connections';
import { createTestIssuer, fetchOf } from './issuer';
import type { TestAnswer } from './issuer';
import { MEMBER, createTestAuthorization } from './workos-access';
import type { TestRoutes } from './workos-access';

/** Where `/workos` asks. */
const API = 'https://api.workos.com';
/** The person at the web app, who allowed an application and has a key of their own, and a machine of the organization. */
const PERSON = 'user_TEST';
const MACHINE = 'client_ROBOT';
/** The web app they sign in to, for a `verifier.ts` that reads which one of the environment. */
const WEB_APP = 'client_APP';

/** How many records a page holds when nobody says how many. */
const DEFAULT_LIMIT = 10;

/**
 * One page of a list, whose records go from the newest, as WorkOS answers it. The next page is in `after` when `order` is
 * `desc`. `normal`, the order of a list whose question states none, has it in `before`
 * (https://workos.com/docs/reference/fga/access-check/list-resources).
 */
export const pageOf = (records: readonly { id: string }[], query: URLSearchParams): object => {
  const next = (query.get('order') ?? 'normal') === 'normal' ? 'before' : 'after';
  const start = records.findIndex(({ id }) => id === query.get(next)) + 1;
  const end = start + Number(query.get('limit') ?? DEFAULT_LIMIT);
  const cursor = end < records.length ? records[end - 1]?.id : null;
  return { data: records.slice(start, end), list_metadata: { before: null, after: null, [next]: cursor } };
};

/** What a test says of the project, and of the organization whose callers reach it. */
export interface TestWorkosOptions {
  /**
   * The scopes everyone has: what the role `member` grants, which every person has until the test says another, what they
   * allowed the application, and what the machine and the keys were given.
   */
  permissions: readonly string[];
  /**
   * `tokens.issuer` of `nube.config.ts`, the AuthKit domain, which signs the tokens of applications and machines: the
   * project admits those of no other. A test of sessions and API keys alone may leave it out.
   *
   * @default 'https://auth.example.test'
   */
  issuer?: string;
  /** Where the test calls the project: `origin` of `nube.config.ts`. State it with `issuer`: a consent is for a resource of it. */
  origin?: string;
  /**
   * The organization every caller acts in, unless the test says another.
   *
   * @default 'org_TEST'
   */
  organizationId?: string;
  /**
   * The application the person allowed, for a `verifier.ts` that lists some in `connect.clients`, or in `introspection` with
   * the secret of `env`.
   *
   * @default 'client_TEST'
   */
  clientId?: string;
  /**
   * What that application may call. WorkOS signs each token for one resource, so name `${origin}/mcp` to call the MCP server
   * with it. Left out, the HTTP API below `/api` of `origin`.
   */
  audience?: string;
  /**
   * The `sessions` of a `verifier.ts` that writes them itself. Left out, those that `env` names, for one that reads them
   * there. People sign in to the first of `clients`.
   */
  sessions?: NonNullable<WorkosAuthSettings['sessions']>;
  /**
   * The permissions of each role, as your WorkOS Dashboard has them: `{ 'project-owner': ['project:read', 'project:edit'] }`.
   * A role lets whoever has it do that to the resource it was given on and to all that is in it. Left out, there is no role
   * but `member`.
   */
  roles?: Readonly<Record<string, readonly string[]>>;
}

/** The part of `workosLogins` that names an account and seals its login. */
export interface TestLogins<Login> {
  /** The name its connections are recorded under. */
  readonly provider: string;
  /** The account a login opens, which the test seals as the service that connects it would. */
  readonly verified: (organizationId: string, login: Login) => Promise<VerifiedLogin<Login>>;
}

/** The object of the Vault that holds the login of an account the organization connected. */
interface TestSecret {
  /** The resource that stands for the account. */
  readonly connectionId: string;
  readonly name: string;
  readonly proof: VerifiedLogin<unknown>;
  /** How many times its login was sealed. */
  readonly version: number;
}

/** What answers at an address, with the parts of it that the route names, or undefined when no route is there. */
const routeAt = (routes: TestRoutes, address: string) => {
  for (const [route, answer] of Object.entries(routes)) {
    const named = new RegExp(`^${route.replaceAll(/\{(\w+)\}/g, '(?<$1>[^/]+)')}$`).exec(address);
    if (named) {
      const parts = Object.entries(named.groups ?? {});
      return {
        answer,
        parts: Object.fromEntries(parts.map(([name, part]) => [name, decodeURIComponent(part)])),
      };
    }
  }
  return undefined;
};

/** The claims that every token of a person who signed in has. */
const signedIn = (userId: string) => ({ sub: userId, auth_time: Math.floor(nowMs() / 1000) });

/** What a request sends: its JSON, or the form that AuthKit's introspection takes. */
const sentIn = async (request: Request): Promise<Readonly<Record<string, string>>> => {
  const text = await request.text();
  const isForm = request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded');
  return isForm ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text || '{}');
};

/**
 * Stands in for WorkOS in a test of a project whose callers sign in there. The project's own `verifier.ts` and `policy.ts`
 * decide, as in production, so its `createTestHandler` takes no `verify`.
 *
 * @example
 * ```ts
 * const { origin, tokens } = application;
 * const workos = createTestWorkos({ issuer: tokens.issuer, origin, permissions: [Scope.NOTES_READ] });
 * vi.stubGlobal('fetch', workos.fetch());
 *
 * const headers = { authorization: `Bearer ${workos.tokens.session}` };
 * const response = await handler(new Request(`${origin}/api/v1/notes`, { headers }), workos.env);
 * ```
 * @see [docs/guides/workos.md](https://github.com/getarbol/nube/blob/main/docs/guides/workos.md#test-it)
 */
export const createTestWorkos = ({
  permissions,
  issuer = 'https://auth.example.test',
  origin,
  organizationId = 'org_TEST',
  clientId = 'client_TEST',
  audience = origin && `${origin}/api`,
  sessions = { issuer: `${API}/user_management/${WEB_APP}`, clients: [WEB_APP] },
  roles = {},
}: TestWorkosOptions) => {
  const { issuer: sessionIssuer, clients, ...signer } = sessions;
  const [webApp = WEB_APP] = clients;
  const app = createTestIssuer(sessionIssuer, signer);
  // Where WorkOS publishes the keys of an AuthKit domain, which `tokens.jwksUri` may name.
  const authkit = createTestIssuer(issuer, { jwksUri: `${issuer}/oauth2/jwks` });
  const authorization = createTestAuthorization({ [MEMBER]: permissions, ...roles }, organizationId);

  /** The claims of every token signed here. */
  const signed = new Map<string, Claims>();
  const sign = (by: typeof app, claims: Claims): string => {
    const token = by.sign(claims);
    signed.set(token, claims);
    return token;
  };
  const sessionOf = (userId: string, org_id = organizationId, role?: string): string => {
    const membership = authorization.signIn(userId, org_id, role);
    return sign(app, { ...signedIn(userId), org_id, client_id: webApp, sid: 'session_TEST', ...membership });
  };
  // The person is a member before any token of theirs is read, since a key of theirs needs none.
  authorization.signIn(PERSON);

  const scope = permissions.join(' ');
  const [organizationKey, userKey] = [`sk_${organizationId}`, `sk_${organizationId}_${PERSON}`];
  const owners = new Map([
    [organizationKey, { type: 'organization', id: organizationId }],
    [userKey, { type: 'user', id: PERSON, organization_id: organizationId }],
  ]);
  const env = {
    /** The key this Worker asks WorkOS with, which is no caller's. */
    WORKOS_API_KEY: 'sk_ENVIRONMENT',
    /** The `iss` of a session. */
    WORKOS_SESSION_ISSUER: sessionIssuer,
    /** The application people sign in to. */
    WORKOS_CLIENT_ID: webApp,
    /** The application that says whether a consent stands. */
    WORKOS_CONNECT_CLIENT_ID: 'client_GATEWAY',
    /** The secret of that one. */
    WORKOS_CONNECT_CLIENT_SECRET: 'secret_GATEWAY',
  };
  const vault = new Map<string, TestSecret>();
  const asked: string[] = [];
  const outage = {
    /** Whether WorkOS answers 503 to everything. Its keys stay, as a Worker keeps them. */
    isDown: false,
  };

  const routes: TestRoutes = {
    ...authorization.routes,
    'POST /api_keys/validations': ({ value = '' }) => {
      const owner = owners.get(value);
      return { api_key: owner ? { id: 'api_key_TEST', owner, permissions } : null };
    },
    'GET /connect/applications/{client}': ({ client }) =>
      client === MACHINE
        ? {
            application_type: 'm2m',
            client_id: MACHINE,
            organization_id: organizationId,
            scopes: permissions,
          }
        : undefined,
    'GET /vault/v1/kv/name/{name}': ({ name = '' }) => {
      const secret = vault.get(name);
      return (
        secret && {
          id: `secret_${secret.connectionId}`,
          name,
          value: JSON.stringify(secret.proof),
          metadata: {
            context: { organization_id: organizationId, account: secret.proof.account },
            version_id: `version_${secret.version}`,
            updated_at: '2026-01-01T00:00:00.000Z',
          },
        }
      );
    },
    [`POST ${issuer}/oauth2/introspection`]: ({
      token = '',
      client_id: asking = '',
      client_secret: secret,
    }) => {
      // An application with a secret of its own answers for itself.
      if (
        ![env.WORKOS_CONNECT_CLIENT_ID, clientId].includes(asking) ||
        secret !== env.WORKOS_CONNECT_CLIENT_SECRET
      ) {
        return 401;
      }
      const claims = signed.get(token);
      return claims
        ? { active: true, token_type: 'access_token', iss: issuer, ...claims }
        : { active: false };
    },
  };

  /** What WorkOS answers a request, its keys included, or undefined for one that `/workos` does not send. */
  const answer: TestAnswer = async (request) => {
    const { origin: host, pathname, searchParams } = new URL(request.url);
    const route = routeAt(routes, `${request.method} ${host === API ? '' : host}${pathname}`);
    if (!route) {
      return (await app.answer(request)) ?? (await authkit.answer(request));
    }
    asked.push(`${request.method} ${pathname}`);
    if (outage.isDown) {
      return new Response(null, { status: 503 });
    }
    if (host === API && request.headers.get('authorization') !== `Bearer ${env.WORKOS_API_KEY}`) {
      return new Response(null, { status: 401 });
    }
    const sent = await sentIn(request);
    const held = route.answer({ ...Object.fromEntries(searchParams), ...sent, ...route.parts }, sent);
    if (Array.isArray(held)) {
      return Response.json(pageOf(held.toReversed(), searchParams));
    }
    return typeof held === 'object' ? Response.json(held) : new Response(null, { status: held ?? 404 });
  };

  return {
    /** The organization every caller acts in, unless the test says another. */
    organizationId,
    /**
     * What `verifier.ts` and `policy.ts` read of the environment, by the names of the guide. WorkOS answers 401 to any other
     * key or secret. Add the bindings the operation reads: `{ ...workos.env, DB }`.
     */
    env,
    /** The bearer token of each kind of caller. The first three are signed when you read them. */
    tokens: {
      /** The person at the project's own web app, which the HTTP API alone admits. */
      get session(): string {
        return sessionOf(PERSON);
      },
      /** An application the person allowed, such as an MCP client, for the resource that `audience` names. */
      get consent(): string {
        const consent = { org_id: organizationId, client_id: clientId, sid: 'app_consent_TEST', scope };
        return sign(authkit, { ...signedIn(PERSON), ...consent, aud: audience });
      },
      /** A machine of the organization, with client credentials. */
      get machine(): string {
        const machine = { sub: MACHINE, client_id: MACHINE, org_id: organizationId, scope };
        return sign(authkit, { ...machine, aud: webApp });
      },
      /** A service with the organization's API key. */
      organizationKey,
      /** The person, with an API key of their own. */
      userKey,
    },
    /** Every question WorkOS was asked, who calls included, such as `GET /authorization/resources`. */
    asked,
    /** Makes WorkOS stop answering, and answer again. */
    outage,
    /**
     * The token of a session of anybody, for a test of what one person may do and another may not. They are a member of the
     * organization from then on, with the role they had there: `member`, until the test says another.
     */
    sessionOf: (
      /** Their id as WorkOS writes it, such as `user_ANA`: the `principal.actorId` of a handler. */
      userId: string,
      {
        organizationId: organization,
        role,
      }: {
        /** Another organization, such as another customer's. */
        organizationId?: string;
        /** Their role in it: one of `roles`. Without it, the one they had there. */
        role?: string;
      } = {}
    ): string => sessionOf(userId, organization, role),
    /** Registers a resource that is there before the test starts, or moves one, as `access.register` does. */
    register: (
      /** Its type, as `policy.ts` names it. */
      resource: ResourceName,
      /** The project's own id of it. */
      id: string,
      placement: {
        /** What it is in: the organization itself without it. */
        parent?: {
          /** The type of that resource, as `policy.ts` names it. */
          type: ResourceName;
          /** The project's own id of it. */
          id: string;
        };
        /** What people call it. */
        name?: string;
      } = {}
    ): void => {
      authorization.register(resource, id, placement);
    },
    /** Gives a person or a group its one role on a resource before the test starts, as `access.grant` does. */
    grant: (
      /** The type of the resource, as `policy.ts` names it. */
      resource: ResourceName,
      /** The project's own id of the resource. */
      id: string,
      /** Who is given the role, `{ user }` or `{ group }`. A person is a member from then on. */
      grant: AccessHolder & {
        /** Which of `roles`. */
        role: string;
      }
    ): void => {
      authorization.grant(resource, id, grant);
    },
    /** Makes a group of the organization, which only WorkOS can do, and answers the id that `access.grant` takes. */
    group: (
      /** What it is called, as `access.listPeople` tells it. */
      name: string,
      /** The ids of its people, who are members of the organization from then on. */
      people: readonly string[]
    ): string => authorization.group(name, people),
    /**
     * Connects an account as the service where a person does it, and answers the connection's id. Connecting it again seals
     * the new login over the old one.
     */
    connect: async <Login>(
      /** The project's own `workosLogins`. */
      { provider, verified }: TestLogins<Login>,
      /** The login of the account, invented. */
      login: Login
    ): Promise<string> => {
      const proof = await verified(organizationId, login);
      const own = [...vault.values()].filter(({ name }) => name.startsWith(`${provider}-`));
      const known = own.find(({ proof: { account } }) => account === proof.account);
      const isFirst = !vault.has(`${provider}-${organizationId}`);
      const key = isFirst ? '' : `.${proof.account.slice(0, 16)}`;
      const { name, connectionId, version } = known ?? {
        name: `${provider}-${organizationId}${key}`,
        connectionId: authorization.register('integration', `${provider}${key}`),
        version: 0,
      };
      vault.set(name, { name, connectionId, proof, version: version + 1 });
      return connectionId;
    },
    /** Removes the account a connection's id names, and its login. It says whether there was one. */
    disconnect: (connectionId: string): boolean => {
      const secret = [...vault.values()].find((other) => other.connectionId === connectionId);
      return secret !== undefined && vault.delete(secret.name) && authorization.forget(connectionId);
    },
    /**
     * The `fetch` of a test: WorkOS answers what `/workos` asks, and `others` everything else, what your own code asks WorkOS
     * too. Without `others`, that fails as it does without a network.
     */
    fetch: fetchOf(answer),
  };
};
