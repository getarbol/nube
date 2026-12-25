/**
 * `@arbol-ai/nube/access/authzen`: access decided by any service that speaks the OpenID AuthZEN Authorization
 * API 1.0 (https://openid.net/specs/authorization-api-1_0.html), its Policy Decision Point. AuthZEN is a standard for
 * asking who may do what. It is not Auth0, the company, whose entry is `/auth0`.
 */
import type { RegisteredEnv } from '../core/application/handler';
import type { AccessProvider } from '../core/execution/access-provider';
import { ProjectError, isRecord } from '../core/internal/checks';
import { askService, decisionOf, everyPage, recordsOf, serviceUrl } from './service';

/** The paths the specification gives each endpoint below the service's URL. */
const DEFAULT_ENDPOINTS = {
  evaluation: '/access/v1/evaluation',
  searchResource: '/access/v1/search/resource',
};

/** Where Auth0 and its FGA answer, neither of which speaks AuthZEN. */
const AUTH0_HOST = /(?:^|\.)(?:auth0\.com|fga\.dev)$/;

/** Where the service is, and how this Worker authenticates to it. */
export interface AuthzenOptions<E> {
  /** The Policy Decision Point's HTTPS URL. */
  url: string;
  /** The headers that authenticate this Worker, such as `{ authorization: 'Bearer …' }`. */
  headers?: (env: E) => Record<string, string> | Promise<Record<string, string>>;
  /** The paths its metadata names, when they are not the specification's. */
  endpoints?: Partial<typeof DEFAULT_ENDPOINTS>;
}

/** The ids of a search's results, refused when one is not a resource of the type asked. */
const resourceIds = (results: unknown, type: string): string[] =>
  recordsOf(results).map((found) => {
    if (found.type !== type || typeof found.id !== 'string') {
      throw new ProjectError(`The policy service answered something other than a ${type}.`);
    }
    return found.id;
  });

/** What asks for the page after this one, or undefined on the last, whose token is empty or absent. */
const nextToken = (page: unknown): string | undefined => {
  const token = isRecord(page) ? page.next_token : undefined;
  if (token !== undefined && token !== null && typeof token !== 'string') {
    throw new ProjectError('The policy service answered a page token that is no text.');
  }
  return token || undefined;
};

/**
 * The provider of an `access.ts` whose decisions an AuthZEN service makes. AuthZEN is OpenID's standard, not Auth0:
 * `auth0Access`, of `/auth0`, asks Auth0 FGA. The subject is the verified caller, `user` or `service`, with its
 * `organization_id` among the properties. A search's `parent` travels among the resource's properties.
 */
export const authzenAccess = <E = RegisteredEnv>(
  options: AuthzenOptions<E>
): Required<Pick<AccessProvider<E>, 'evaluate' | 'search'>> => {
  const base = serviceUrl(options.url);
  if (AUTH0_HOST.test(new URL(base).hostname)) {
    throw new TypeError(
      'AuthZEN is a standard that Auth0 FGA does not speak: decide with auth0Access, from @arbol-ai/nube/auth0.'
    );
  }
  const endpoints = { ...DEFAULT_ENDPOINTS, ...options.endpoints };
  /** Sends one request, named by the request it is made for, which the service echoes. */
  const post = async (
    path: string,
    question: object,
    { env, principal, signal }: { env: E; principal: { requestId: string }; signal: AbortSignal }
  ) => {
    const headers = {
      ...(await options.headers?.(env)),
      'content-type': 'application/json',
      accept: 'application/json',
      'x-request-id': principal.requestId,
    };
    const body = JSON.stringify(question);
    // The specification asks with a POST, and a question changes nothing.
    const request = { method: 'POST', headers, body, signal };
    const answer = await askService(`${base}${path}`, request, { repeat: true });
    return answer ?? {};
  };
  return {
    async evaluate(request, context) {
      // A denial is a 200 whose decision is false; an error status decides nothing.
      const { decision } = await post(endpoints.evaluation, request, context);
      return decisionOf(decision);
    },
    async search({ subject, action, resource: { type, parent } }, context) {
      const resource = { type, ...(parent ? { properties: { parent } } : {}) };
      const ids = await everyPage(async (token) => {
        const question = { subject, action, resource, ...(token ? { page: { token } } : {}) };
        const { results, page } = await post(endpoints.searchResource, question, context);
        return { found: resourceIds(results, type), next: nextToken(page) };
      });
      return ids;
    },
  };
};
