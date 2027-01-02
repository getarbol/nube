/**
 * A project's plain routes: the files of `routes/` outside a version, such as a provider's webhook, with no
 * token or schema of Nube's.
 */
import { standardErrors } from '../core/errors/errors';
import type { HttpRoute, HttpTransport } from '../core/http/dispatcher';
import {
  createTemplateResolver,
  isFreeTemplate,
  nativePaths,
  ownsPrefix,
  VERSIONED_PATH,
} from '../core/http/routes';
import type { TokenPolicy } from '../core/identity/admission';
import type { WorkerOptions } from '../workers/runtime';

/** What the Worker answers besides its plain routes, as its options state it; a transport by its path alone. */
export interface RouteNeighbors<E> extends Pick<WorkerOptions<E>, 'http' | 'routes'> {
  transports?: readonly Pick<HttpTransport, 'path'>[];
}

/**
 * Refuses a malformed path, and one the Worker answers otherwise: a version of the API, its documents,
 * `/.well-known` or a transport. Any other is free, so a webhook keeps its address.
 */
export const checkPlainPaths = <E>(
  paths: Iterable<string>,
  tokens: Pick<TokenPolicy<E>, 'resources'>,
  neighbors: RouteNeighbors<E>,
): void => {
  const native = nativePaths(tokens, neighbors.http ?? {});
  const transports = neighbors.transports?.map(({ path }) => path) ?? [];
  const isTaken = (path: string): boolean => {
    if (path.includes('{')) {
      return !isFreeTemplate(path, native, transports);
    }
    return (
      !/^\/(?:[a-zA-Z0-9._~\-]+(?:\/[a-zA-Z0-9._~\-]+)*)?$/v.test(path) ||
      path.split('/').some((segment) => segment === '.' || segment === '..') ||
      native.reserved.has(path) ||
      VERSIONED_PATH.test(path) ||
      VERSIONED_PATH.test(native.local(path) ?? '') ||
      ownsPrefix('/.well-known', path) ||
      transports.some((transport) => ownsPrefix(transport, path))
    );
  };
  const declared = [...paths];
  const taken = declared.find((path) => isTaken(path) || Object.hasOwn(neighbors.routes ?? {}, path));
  if (taken !== undefined) {
    throw new TypeError(
      `The Worker answers ${taken} itself, or it is malformed: rename the file, or move the API with http.basePath.`,
    );
  }
  createTemplateResolver(declared.filter((path) => path.includes('{')).map((path) => [path, path]));
};

/** The methods a plain route may answer; one that answers `GET` also answers `HEAD`. */
export type PlainRouteMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** What answers one path: a native response handler for each method, `{ POST: receive }`. */
export type PlainRoute<E> = Readonly<Partial<Record<PlainRouteMethod, HttpRoute<E>>>>;

/** The methods a plain route may name, in the order an `allow` header lists them. */
const METHODS: readonly string[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] satisfies PlainRouteMethod[];

/**
 * One path as the Worker answers it: by the handler of each method its files declare, `HEAD` as the `GET`
 * without its body, and `405` with an `allow` header for any other.
 */
const answeredPath = <E>(path: string, declared: PlainRoute<E>): HttpRoute<E> => {
  const methods = new Map(Object.entries(declared));
  for (const [method, route] of methods) {
    if (!METHODS.includes(method) || typeof route !== 'function') {
      throw new TypeError(
        `${method} ${path} is outside a version, so its file default-exports a function of the request, or webhook({ … }).`,
      );
    }
  }
  if (methods.size === 0) {
    throw new TypeError(`${path} must answer at least one method.`);
  }
  // `HEAD` goes beside the `GET` that answers it.
  const allow = METHODS.filter((method) => methods.has(method))
    .join(', ')
    .replace('GET', 'GET, HEAD');
  return async (request, env, context) => {
    const isHead = request.method === 'HEAD';
    const route = methods.get(isHead ? 'GET' : request.method);
    if (!route) {
      return context.fail(standardErrors.methodNotAllowed.create(), { allow });
    }
    const response = await route(request, env, context);
    return isHead ? new Response(null, response) : response;
  };
};

/** The project's plain routes by their path, as the Worker's own `routes` takes them. */
export const projectRoutes = <E>(
  declared: Readonly<Record<string, PlainRoute<E>>> | undefined,
  tokens: Parameters<typeof checkPlainPaths<E>>[1],
  options: Parameters<typeof checkPlainPaths<E>>[2],
): Record<string, HttpRoute<E>> => {
  const routes = Object.fromEntries(
    Object.entries(declared ?? {}).map(([path, route]) => [path, answeredPath(path, route)]),
  );
  checkPlainPaths(Object.keys(routes), tokens, options);
  return { ...options.routes, ...routes };
};
