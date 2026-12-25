/** `@arbol-ai/nube/testing`: what a project's tests use and a Worker never loads. */
import type { AppManifest, OperationShape } from '../core/application/manifest';
import { yamlText as asYaml } from '../core/documents/discovery';
import { createRequestDispatcher } from '../core/http/dispatcher';
import type { HttpOptions } from '../core/http/dispatcher';
import type { Claims } from '../core/identity/principal';
import type { BackgroundContext } from '../core/observability/telemetry';

export { operationMatchesScopes, operationScopes } from '../core/application/manifest';
export { createTestClerk } from './clerk';
export type { TestClerkOptions } from './clerk';
export { createTestIssuer } from './issuer';
export { createTestWorkos } from './workos';
export type { TestLogins, TestWorkosOptions } from './workos';

/** What `createTestHandler` takes: the handler's options, and the stand-in for the issuer. */
export interface TestHandlerOptions<E> extends HttpOptions<E> {
  /** Stands in for the issuer's signature check. */
  verify?: (token: string) => Promise<Claims | null>;
}

/**
 * The API as `createHttpHandler` serves it, for tests: each synthetic token's claims come from `verify`
 * instead of the issuer's keys, and every other check runs as in production.
 */
export const createTestHandler = <E, C, O extends Record<string, OperationShape>>(
  manifest: AppManifest<E, C, O>,
  { verify, ...options }: TestHandlerOptions<E> = {}
) => {
  const dispatch = createRequestDispatcher(manifest, options, verify ? { verify } : {});
  return (request: Request, env: E, background?: BackgroundContext) => dispatch(request, env, background);
};

/**
 * One deployed contract smoke for a Worker that publishes routes (`openapi: true`): its JSON and YAML
 * documents agree, and the paths and operations they list.
 */
export const verifyContract = async (fetch: (request: Request) => Promise<Response>, origin: string) => {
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
