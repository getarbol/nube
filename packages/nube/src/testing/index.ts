/** `@arbol-ai/nube/testing`: what a project's tests use and a Worker never loads. */
import type { AppManifest, OperationShape } from '../core/application/manifest';
import { yamlText as asYaml } from '../core/documents/discovery';
import { createRequestDispatcher } from '../core/http/dispatcher';
import type { HttpOptions } from '../core/http/dispatcher';
import type { Claims } from '../core/identity/principal';
import type { BackgroundContext } from '../core/observability/telemetry';

export { operationMatchesScopes, operationScopes } from '../core/application/manifest';
export { createTestAuth0 } from './auth0';
export type { TestAuth0Options } from './auth0';
export { createTestClerk } from './clerk';
export type { TestClerkOptions } from './clerk';
export { createTestIssuer } from './issuer';
export { createTestWorkos } from './workos';
export type { TestLogins, TestWorkosOptions } from './workos';

/** Any text in place of a certain one, and everything else as it is. */
type AnyText<T> = T extends string ? string : T;
/**
 * The environment a test hands over: that of the project, where a text it configures may be any other. `Env` types
 * `bindings.text('client_1')` as `'client_1'`, and a stand-in has values of its own.
 */
type TestEnv<E> = { [Name in keyof E]: AnyText<E[Name]> };

/** What `createTestHandler` takes: the handler's options, and the stand-in for the issuer. */
export interface TestHandlerOptions<E> extends HttpOptions<E> {
  /**
   * Stands in for the issuer's signature check, and for the `accessToken` of `verifier.ts`: the claims of a token, or `null`
   * to refuse it. No claim says what a person presented, so an operation that states `credentials` refuses them, unless the
   * `principal` of `verifier.ts` says it. Test that operation without `verify`: over your provider's stand-in, such as
   * `createTestWorkos`, or over `createTestIssuer` when that `principal` is your own. Left out, `verifier.ts` decides.
   */
  verify?: (token: string) => Promise<Claims | null>;
}

/**
 * The API as `createHttpHandler` serves it, for tests: each synthetic token's claims come from `verify`
 * instead of the issuer's keys, and every other check runs as in production.
 *
 * @see [.agents/skills/nube/references/testing.md](https://github.com/getarbol/nube/blob/main/.agents/skills/nube/references/testing.md)
 * @example
 * const handler = createTestHandler(app, {
 *   ...worker.http,
 *   verify: async (token) => ({ sub: 'user_1', client_id: 'client_web', org_id: 'org_1', scope: token }),
 * });
 * const headers = { authorization: `Bearer ${Scope.NOTES_READ}` };
 * const response = await handler(new Request('https://notes.example.test/api/v1/notes', { headers }), env);
 */
export const createTestHandler = <E, C, O extends Record<string, OperationShape>>(
  /** The project's `application`, or what `.build()` answered. */
  manifest: AppManifest<E, C, O>,
  { verify, ...options }: TestHandlerOptions<E> = {}
) => {
  const dispatch = createRequestDispatcher(manifest, options, verify ? { verify } : {});
  return (request: Request, env: TestEnv<E>, background?: BackgroundContext) =>
    dispatch(request, env as E, background);
};

/**
 * One deployed contract smoke for a Worker that publishes routes (`openapi: true`): its JSON and YAML
 * documents agree, and the paths and operations they list.
 */
export const verifyContract = async (
  /** Answers a request as the Worker does. */
  fetch: (request: Request) => Promise<Response>,
  /** Where the Worker says it is. */
  origin: string
) => {
  const json = await fetch(new Request(`${origin}/openapi.json`));
  const yaml = await fetch(new Request(`${origin}/openapi.yaml`));
  if (json.status === 404) {
    throw new Error('The Worker serves no OpenAPI document: no route says openapi: true.');
  }
  if (!json.ok || !yaml.ok) {
    throw new Error('OpenAPI is unavailable.');
  }
  const schema = (await json.json()) as { paths: Record<string, Record<string, { operationId: string }>> };
  const yamlText = await yaml.text();
  if (asYaml(schema) !== yamlText) {
    throw new Error('OpenAPI JSON/YAML differ.');
  }
  const paths = Object.keys(schema.paths);
  const operations = Object.values(schema.paths).flatMap((path) =>
    Object.values(path).map((op) => op.operationId)
  );
  return { paths, operations };
};
