/**
 * A project's plain routes: the files of `routes/` outside a version, each a native response at the path its
 * file names, with no token, schema or contract of Nube's. A provider's webhook, a sign-in callback and a landing page
 * are plain routes. The Worker checks their paths as it starts, and `nube prepare` with the same rule before that.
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
 * Refuses a malformed path, and one the Worker answers otherwise: a version of the API and below it, its index, its
 * discovery and liveness paths, `/.well-known`, a route of its options or a transport. Any other path is free, below
 * the API's base path too, so a webhook keeps the address its provider already calls, such as `/api/webhooks/payments`.
 * A path with `{name}` segments is refused when any value of them would reach one of those.
 */
export const checkPlainPaths = <E>(
  paths: Iterable<string>,
  tokens: Pick<TokenPolicy<E>, 'resources'>,
  neighbors: RouteNeighbors<E>
): void => {
  const native = nativePaths(tokens, neighbors.http ?? {});
  const transports = neighbors.transports?.map(({ path }) => path) ?? [];
  const isTaken = (path: string): boolean => {
    if (path.includes('{')) {
      return !isFreeTemplate(path, native, transports);
    }
    return (
      !/^\/(?:[a-zA-Z0-9._~-]+(?:\/[a-zA-Z0-9._~-]+)*)?$/.test(path) ||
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
      `The Worker answers ${taken} itself, or it is malformed: rename the file, or move the API with http.basePath.`
    );
  }
  createTemplateResolver(declared.filter((path) => path.includes('{')).map((path) => [path, path]));
};

/** The methods a plain route may answer; one that answers `GET` also answers `HEAD`. */
export type PlainRouteMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** What answers one path: a native response handler for each method, `{ POST: receive }`. */
export type PlainRoute<E> = Readonly<Partial<Record<PlainRouteMethod, HttpRoute<E>>>>;

/** The methods a plain route may name. */
const METHODS: ReadonlySet<string> = new Set<PlainRouteMethod>(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
/** The order an `allow` header lists a path's methods in: `HEAD` beside the `GET` that answers it. */
const ALLOW_ORDER = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'];

/**
 * One path as the Worker answers it: by the handler of each method its files declare, `HEAD` as the `GET` without its
 * body, and `405` with an `allow` header for any other.
 */
const answeredPath = <E>(path: string, declared: PlainRoute<E>): HttpRoute<E> => {
  const methods = new Map<string, HttpRoute<E>>();
  for (const [method, route] of Object.entries(declared)) {
    if (!METHODS.has(method) || typeof route !== 'function') {
      throw new TypeError(
        `${method} ${path} is outside a version, so its file default-exports a function of the request, or webhook({ … }).`
      );
    }
    methods.set(method, route);
  }
  if (methods.size === 0) {
    throw new TypeError(`${path} must answer at least one method.`);
  }
  const allow = ALLOW_ORDER.filter((method) => methods.has(method === 'HEAD' ? 'GET' : method)).join(', ');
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
  options: Parameters<typeof checkPlainPaths<E>>[2]
): Record<string, HttpRoute<E>> => {
  const routes = Object.entries(declared ?? {}).map(
    ([path, route]) => [path, answeredPath(path, route)] as const
  );
  checkPlainPaths(
    routes.map(([path]) => path),
    tokens,
    options
  );
  return { ...options.routes, ...Object.fromEntries(routes) };
};
