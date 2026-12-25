/**
 * Auth0 for a project's tests: an organization, every kind of caller `auth0Auth` admits, and what Auth0 FGA decides about its
 * people. The project's own `verifier.ts` and `access.ts` decide about each, over signed tokens: what is invented is what
 * Auth0 holds.
 */
import type { Auth0AuthSettings } from '../auth0/auth';
import type { ResourceName } from '../core/execution/access';
import type { AccessHolder } from '../core/execution/access-check';
import { refuse } from '../core/internal/checks';
import { createTestStore } from './auth0-access';
import { createTestIssuer, fetchOf } from './issuer';
import type { TestAnswer } from './issuer';

/** Where `/auth0` asks: the store of a region, and whoever signs the tokens it takes. */
const FGA = 'https://api.us1.fga.dev';
const FGA_TOKENS = 'https://auth.fga.dev/oauth/token';
const FGA_TOKEN = 'token_FGA';
const STORE = 'store_TEST';
/** The person at the web app, who allowed an application, and a machine of the organization. */
const PERSON = 'auth0|TEST';
const MACHINE = 'ROBOT';
/** The web app they sign in to, for a `verifier.ts` that reads which one of the environment. */
const WEB_APP = 'APP';

/** What a test says of the project, and of the organization whose callers reach it. */
export interface TestAuth0Options {
  /** `tokens.issuer` of `nube.config.ts`, final slash included, which signs every token. */
  issuer: string;
  /** Where the test calls the project: `origin` of `nube.config.ts`. */
  origin: string;
  /** The scopes everyone has: what the person's roles grant, what they allowed the application, and what the machine was given. */
  permissions: readonly string[];
  /**
   * The organization every caller acts in, unless the test says another.
   *
   * @default 'org_TEST'
   */
  organizationId?: string;
  /**
   * Whether tokens name it, in `org_id`. Say `false` for a `verifier.ts` that states the one `organizationId` of its service,
   * and state that one here.
   *
   * @default true
   */
  namesOrganization?: boolean;
  /**
   * The application the person allowed, for a `verifier.ts` that lists some in `connect.clients`.
   *
   * @default 'tpc_TEST'
   */
  clientId?: string;
  /**
   * What that application may call. Auth0 signs each token for one API, so name `${origin}/mcp` to call the MCP server with it.
   * Left out, the HTTP API below `/api` of `origin`.
   */
  audience?: string;
  /**
   * The `sessions` of a `verifier.ts` that writes them itself. Left out, those that `env` names, for one that reads them
   * there. People sign in to the first of `clients`.
   */
  sessions?: NonNullable<Auth0AuthSettings['sessions']>;
  /**
   * The relations of each role, as your authorization model has them: `{ 'project-owner': ['project:read', 'project:edit'] }`.
   * A role lets whoever has it do that to the resource it was given on and to all that is in it. Left out, there is no role.
   */
  roles?: Readonly<Record<string, readonly string[]>>;
}

/**
 * Stands in for Auth0 and Auth0 FGA in a test of a project whose callers sign in there. The project's own `verifier.ts` and
 * `access.ts` decide, as in production, so its `createTestHandler` takes no `verify`.
 *
 * @example
 * ```ts
 * const { origin, tokens } = application;
 * const auth0 = createTestAuth0({ issuer: tokens.issuer, origin, permissions: [Scope.NOTES_READ] });
 * vi.stubGlobal('fetch', auth0.fetch());
 *
 * const headers = { authorization: `Bearer ${auth0.tokens.session}` };
 * const response = await handler(new Request(`${origin}/api/v1/notes`, { headers }), auth0.env);
 * ```
 * @see [docs/guides/auth0.md](https://github.com/getarbol/nube/blob/main/docs/guides/auth0.md#test-it)
 */
export const createTestAuth0 = ({
  issuer,
  origin,
  permissions,
  organizationId = 'org_TEST',
  namesOrganization = true,
  clientId = 'tpc_TEST',
  audience = `${origin}/api`,
  sessions: { clients: [webApp = WEB_APP] } = { clients: [] },
  roles = {},
}: TestAuth0Options) => {
  const signer = createTestIssuer(issuer);
  const store = createTestStore(roles, organizationId);
  const asked: string[] = [];
  const outage = {
    /** Whether Auth0 FGA answers 503 to everything. Auth0's keys stay, so everybody is admitted all the same. */
    isDown: false,
  };
  // The person is a member before any token of theirs is read, for a test that only gives them a role.
  store.join(PERSON);

  /** What a token says of the organization its caller acts in. */
  const acting = (organization: string) => {
    refuse(
      namesOrganization ? !/^org_[A-Za-z0-9]+$/.test(organization) : organization !== organizationId,
      `createTestAuth0: no token names ${organization}. An organization of Auth0 is org_ and then letters or digits, such as org_TEST.`
    );
    return namesOrganization ? { org_id: organization } : {};
  };
  const scope = permissions.join(' ');
  /** Tokens in Auth0's own profile, which says nothing in its header. */
  const JWT = { typ: 'JWT' };
  const sessionOf = (userId: string, organization: string, granted: readonly string[]): string => {
    refuse(
      !/^[\w-]+\|./.test(userId),
      `createTestAuth0: ${userId} is no person Auth0 signs in, whose id is a connection and one of their own, such as auth0|TEST.`
    );
    store.join(userId, organization);
    const claims = { sub: userId, azp: webApp, aud: [`${origin}/api`, `${issuer}userinfo`] };
    const grants = { scope: 'openid profile email', permissions: granted };
    return signer.sign({ ...claims, ...grants, ...acting(organization) }, JWT);
  };

  /** What Auth0 and its FGA answer a request, or undefined for one that `/auth0` does not send. */
  const answer: TestAnswer = async (request) => {
    const { href, origin: host, pathname } = new URL(request.url);
    if (host !== FGA && href !== FGA_TOKENS) {
      return await signer.answer(request);
    }
    asked.push(`${request.method} ${pathname}`);
    if (outage.isDown) {
      return new Response(null, { status: 503 });
    }
    if (href === FGA_TOKENS) {
      return Response.json({ access_token: FGA_TOKEN, expires_in: 86_400, token_type: 'Bearer' });
    }
    if (request.headers.get('authorization') !== `Bearer ${FGA_TOKEN}`) {
      return new Response(null, { status: 401 });
    }
    // The address of an authorization model ends in its id, when `access.ts` names one.
    const [question = ''] = pathname.replace(`/stores/${STORE}/`, '').split('/');
    const held = store.answer(question, JSON.parse((await request.text()) || '{}'));
    return held ? Response.json(held) : new Response(null, { status: 400 });
  };

  return {
    /** The organization every caller acts in, unless the test says another. */
    organizationId,
    /**
     * What `verifier.ts` and `access.ts` read of the environment, by the names of the guide. Add the bindings the operation
     * reads: `{ ...auth0.env, DB }`.
     */
    env: {
      /** The application people sign in to. */
      AUTH0_CLIENT_ID: webApp,
      /** Where the store is. */
      FGA_API_URL: FGA,
      /** The store. */
      FGA_STORE_ID: STORE,
      /** The client this Worker asks it as, which is no caller's. */
      FGA_CLIENT_ID: 'client_FGA',
      /** The secret of that one. */
      FGA_CLIENT_SECRET: 'secret_FGA',
    },
    /** The bearer token of each kind of caller, signed when you read it. */
    tokens: {
      /** The person at the project's own web app, which the HTTP API alone admits. */
      get session(): string {
        return sessionOf(PERSON, organizationId, permissions);
      },
      /** An application the person allowed, such as an MCP client, for the API that `audience` names. */
      get consent(): string {
        const claims = { sub: PERSON, client_id: clientId, aud: audience, scope, permissions };
        return signer.sign({ ...claims, ...acting(organizationId) });
      },
      /** A machine of the organization, with client credentials. */
      get machine(): string {
        const claims = { sub: `${MACHINE}@clients`, azp: MACHINE, gty: 'client-credentials' };
        return signer.sign({ ...claims, aud: `${origin}/api`, scope, ...acting(organizationId) }, JWT);
      },
    },
    /** Every question Auth0 FGA was asked, such as `POST /stores/store_TEST/batch-check`. */
    asked,
    /** Makes Auth0 FGA stop answering, and answer again. */
    outage,
    /**
     * The token of a session of anybody, for a test of what one person may do and another may not. The store has them as a
     * member of the organization from then on.
     */
    sessionOf: (
      /** Their id as Auth0 writes it, such as `auth0|ANA`: the `principal.actorId` of a handler. */
      userId: string,
      {
        organizationId: organization = organizationId,
        permissions: granted = permissions,
      }: {
        /** Another organization, such as another customer's. */
        organizationId?: string;
        /** The scopes their roles grant, when they are not everybody's. */
        permissions?: readonly string[];
      } = {}
    ): string => sessionOf(userId, organization, granted),
    /** Registers a resource that is there before the test starts, or moves one, as `access.register` does. */
    register: (
      /** Its type, as `access.ts` names it. */
      resource: ResourceName,
      /** The project's own id of it. */
      id: string,
      {
        parent,
      }: {
        /** What it is in: the organization itself without it. */
        parent?: {
          /** The type of that resource, as `access.ts` names it. */
          type: ResourceName;
          /** The project's own id of it. */
          id: string;
        };
      } = {}
    ): void => {
      store.register({ type: resource, id }, parent);
    },
    /**
     * Gives a person or a group its one role on a resource before the test starts, as `access.grant` does. The person may be
     * one that another service signs in.
     */
    grant: (
      /** The type of the resource, as `access.ts` names it. */
      resource: ResourceName,
      /** The project's own id of the resource. */
      id: string,
      /** Who is given the role, `{ user }` or `{ group }`. A person is a member from then on. */
      grant: AccessHolder & {
        /** Which of `roles`. */
        role: string;
      }
    ): void => {
      store.grant({ type: resource, id }, grant);
    },
    /** Makes a group of the organization and answers its id, which `access.grant` takes. */
    group: (
      /** Its id, without spaces: a store knows a group by nothing else. */
      id: string,
      /** The ids of its people, who are members of the organization from then on. */
      people: readonly string[]
    ): string => {
      store.group(id, people);
      return id;
    },
    /**
     * The `fetch` of a test: Auth0 answers what `/auth0` asks, and `others` everything else, what your own code asks Auth0
     * too. Without `others`, that fails as it does without a network.
     */
    fetch: fetchOf(answer),
  };
};
