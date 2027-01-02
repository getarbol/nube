/**
 * Clerk for a project's tests: an organization, a person, an application they allowed and an API key. The
 * project's own `auth.ts` reads signed tokens; only what Clerk holds is invented.
 */
import { decodeJwt } from 'jose';

import { isDevelopment } from '../clerk/api';
import { toPermission } from '../clerk/permissions';
import { nowMs } from '../core/internal/clock';
import { createTestIssuer } from './issuer';
import { answerQuestion, createTestFetch, findRoute, hasKey } from './service';
import type { TestAnswer, TestRoutes } from './service';

/** Where `/clerk` asks. */
const API = 'https://api.clerk.com';
/** The person, at the web app and through the application they allowed. */
const PERSON = 'user_TEST';
/** How long Clerk's tokens live, in seconds: a session's, and an application's. */
const SESSION_LIFE = 60;
const CONSENT_LIFE = 86_400;
/** What Clerk says of a key or a token that nobody revoked. */
const STANDING = { revoked: false, expired: false };

/** What a test says of the project, and of the organization whose callers reach it. */
export interface TestClerkOptions {
  /**
   * `tokens.issuer` of `nube.config.ts`, which signs every token. When it is a development instance's, the
   * secret key of `env` is one too.
   */
  issuer: string;
  /** Where the test calls the project: `origin` of `nube.config.ts`. The person signed in at a page there. */
  origin: string;
  /**
   * The scopes everyone has: what the person's role grants, what they allowed the application, and the key's
   * own.
   */
  permissions: readonly string[];
  /**
   * The organization every caller acts in. A second stand-in with another one is another customer.
   *
   * @default 'org_TEST'
   */
  organizationId?: string;
  /**
   * The application the person allowed, for an `auth.ts` that lists some in `connect.clients`.
   *
   * @default 'client_TEST'
   */
  clientId?: string;
  /**
   * What the application may call. Left out, the HTTP API below `/api` and the MCP server at `/mcp`, both of
   * `origin`.
   */
  audience?: readonly string[];
}

/** So many seconds from now, as a claim says it. */
const after = (seconds: number): number => Math.floor(nowMs() / 1000) + seconds;

/**
 * What a role grants, as a session lists it: the features, the actions once, and for each feature a number
 * whose bits say which of those actions, the first the lowest.
 */
const encodeGrants = (permissions: readonly string[]) => {
  const parts = permissions.map((permission) => permission.split(':').slice(1));
  const features = [...new Set(parts.map(([feature]) => feature))];
  const actions = [...new Set(parts.map(([, action]) => action))];
  const masks = features.map((feature) =>
    actions
      .map((action, bit) => (permissions.includes(`org:${feature}:${action}`) ? 2n ** BigInt(bit) : 0n))
      .reduce((mask, bit) => mask + bit, 0n),
  );
  return {
    fea: features.map((feature) => `o:${feature}`).join(','),
    per: actions.join(','),
    fpm: masks.join(','),
  };
};

/**
 * What Clerk answers about an application's token: what the token itself says, and that it stands. It knows
 * no opaque one.
 */
const describeConsent = (token: string): object | 404 => {
  if (token.startsWith('oat_')) {
    return 404;
  }
  const { sub: subject, client_id, org_id, scope, aud } = decodeJwt(token);
  return { ...STANDING, subject, client_id, org_id, scopes: String(scope).split(' '), aud };
};

/**
 * Stands in for Clerk in a test of a project whose callers sign in there. The project's own `auth.ts` decides
 * whom it admits, so its `createTestHandler` takes no `verify`.
 *
 * @example
 *   const { origin, tokens } = application;
 *   const clerk = createTestClerk({ issuer: tokens.issuer, origin, permissions: [Scope.NOTES_READ] });
 *   vi.stubGlobal('fetch', clerk.fetch());
 *
 *   const headers = { authorization: `Bearer ${clerk.tokens.session}` };
 *   const response = await handler(new Request(`${origin}/api/v1/notes`, { headers }), clerk.env);
 *
 * @see [docs/guides/clerk.md](https://github.com/getarbol/nube/blob/main/docs/guides/clerk.md)
 */
export const createTestClerk = ({
  issuer,
  origin,
  permissions,
  organizationId = 'org_TEST',
  clientId = 'client_TEST',
  audience = [`${origin}/api`, `${origin}/mcp`],
}: TestClerkOptions) => {
  const signer = createTestIssuer(issuer);
  const granted = permissions.map(toPermission);
  const { fea, ...grants } = encodeGrants(granted);
  const organizationKey = `ak_${organizationId}`;
  const secretKey = `sk_${isDevelopment(issuer) ? 'test' : 'live'}_TEST`;
  const asked: string[] = [];
  const outage = {
    /** Whether Clerk's API answers 503 to everything. Its keys stay, so a session is admitted all the same. */
    isDown: false,
  };

  /** What Clerk answers at each address that `/clerk` asks. */
  const routes: TestRoutes = {
    '/v1/api_keys/verify': ({ secret }) =>
      secret === organizationKey
        ? { ...STANDING, id: 'ak_TEST', subject: organizationId, scopes: permissions }
        : 404,
    '/v1/oauth_applications/access_tokens/verify': ({ access_token: token = '' }) => describeConsent(token),
    '/v1/organizations/{organization}/memberships': ({ organization: id }) => {
      const person = { user_id: PERSON, banned: false };
      const membership = { organization: { id }, permissions: granted, public_user_data: person };
      return id === organizationId ? { data: [membership], total_count: 1 } : 404;
    },
  };

  /** What Clerk answers a request, its keys included, or undefined for one that `/clerk` does not send. */
  const answer: TestAnswer = async (request) => {
    const { origin: host, pathname } = new URL(request.url);
    if (host !== API) {
      return await signer.answer(request);
    }
    return await answerQuestion(request, { asked, outage }, async () => {
      const ask = findRoute(routes, pathname);
      return ask && !hasKey(request, secretKey) ? 401 : await ask?.(request);
    });
  };

  return {
    /** The organization every caller acts in. */
    organizationId,
    /** What `auth.ts` reads of the environment. Add the bindings the operation reads: `{ ...clerk.env, DB }`. */
    env: {
      /** The secret key of the instance `issuer` is: Clerk's API answers 401 to any other. */
      CLERK_SECRET_KEY: secretKey,
    },
    /** The bearer token of each kind of caller. The first two are signed when you read them. */
    tokens: {
      /**
       * The person at a page of the project's own web app. It lives a minute, and the HTTP API alone admits
       * it.
       */
      get session(): string {
        const o = { id: organizationId, rol: 'member', ...grants };
        const claims = { v: 2, sub: PERSON, sid: 'sess_TEST', azp: origin, fea, o };
        return signer.sign({ ...claims, exp: after(SESSION_LIFE) }, { typ: 'JWT' });
      },
      /** The application the person allowed, which the HTTP API and MCP both admit. */
      get consent(): string {
        const scope = permissions.join(' ');
        const claims = { sub: PERSON, client_id: clientId, org_id: organizationId, scope, aud: audience };
        return signer.sign({ ...claims, exp: after(CONSENT_LIFE) });
      },
      /** A machine with the organization's API key. */
      organizationKey,
    },
    /** Every question Clerk's API was asked, such as `POST /v1/api_keys/verify`. */
    asked,
    /** Makes Clerk's API stop answering, and answer again. */
    outage,
    /**
     * The `fetch` of a test: Clerk answers what `/clerk` asks, and `others` everything else, what your own
     * code asks Clerk too. Without `others`, that fails as it does without a network.
     */
    fetch: createTestFetch(answer),
  };
};
