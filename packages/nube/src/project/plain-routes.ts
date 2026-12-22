/**
 * A project's plain routes: the files of `routes/` outside a version, each a native response at the fixed path its
 * file names, with no token, schema or contract of Nube's. A provider's webhook, a sign-in callback and a landing page
 * are plain routes. The Worker checks their paths as it starts, and `nube prepare` with the same rule before that.
 */
import { standardErrors } from '../core/errors/errors';
import type { HttpOptions, HttpRoute, HttpTransport } from '../core/http/dispatcher';
import { withoutTrailingSlash } from '../core/http/paths';
import { nativePaths, ownsPrefix, VERSIONED_PATH } from '../core/http/routes';
import type { TokenPolicy } from '../core/identity/admission';
import type { WorkerOptions } from '../workers/runtime';

/** What the Worker answers besides its plain routes, as its options state it; a transport by its path alone. */
export interface RouteNeighbors<E> extends Pick<WorkerOptions<E>, 'http' | 'routes'> {
  transports?: readonly Pick<HttpTransport, 'path'>[];
}

/**
 * Refuses a malformed path, and one the Worker answers otherwise: the API's base path and below it, its
 * discovery and liveness paths, versioned operation paths, `/.well-known`, a route of its options, a
 * mount or a transport.
 */
export const checkPlainPaths = <E>(
  paths: Iterable<string>,
  tokens: Pick<TokenPolicy<E>, 'resources'>,
  neighbors: RouteNeighbors<E>
): void => {
  const native = nativePaths(tokens, neighbors.http ?? {});
  for (const path of paths) {
    if (
      !/^\/(?:[a-zA-Z0-9._~-]+(?:\/[a-zA-Z0-9._~-]+)*)?$/.test(path) ||
      path.split('/').some((segment) => segment === '.' || segment === '..') ||
      native.reserved.has(path) ||
      (native.base && ownsPrefix(native.base, path)) ||
      VERSIONED_PATH.test(path) ||
      ownsPrefix('/.well-known', path) ||
      Object.hasOwn(neighbors.routes ?? {}, path) ||
      neighbors.transports?.some((transport) => ownsPrefix(transport.path, path))
    ) {
      throw new TypeError(
        `The Worker answers ${path} itself, or it is malformed: rename the file, or move the API with http.basePath.`
      );
    }
  }
};

/** The methods a plain route may answer; one that answers `GET` also answers `HEAD`. */
export type PlainRouteMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** What answers one path: a native response handler for each method, `{ POST: receive }`. */
export type PlainRoute<E> = Readonly<Partial<Record<PlainRouteMethod, HttpRoute<E>>>>;

/** The methods a plain route may name. */
const METHODS: ReadonlySet<string> = new Set<PlainRouteMethod>(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
/** The order an `allow` header lists a path's methods in: `HEAD` beside the `GET` that answers it. */
const ALLOW_ORDER = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'];

/** A path as the Worker answers it. */
interface AnsweredPath<E> {
  /** The handler for each method its files declare, keyed by the method. */
  methods: ReadonlyMap<string, HttpRoute<E>>;
  /** The `allow` header a refused method is answered with: the declared methods, and `HEAD` with `GET`. */
  allow: string;
}

/** Each method a path answers, with its handler. */
const answeredPath = <E>(path: string, declared: PlainRoute<E>): AnsweredPath<E> => {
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
  return { methods, allow };
};

/**
 * What answers a path no operation owns: the project's plain route there, by the methods it declares and `405` with
 * an `allow` header for any other, or `unmatched`, or `NOT_FOUND`.
 */
export const projectFallback = <E>(
  declared: Readonly<Record<string, PlainRoute<E>>> | undefined,
  tokens: Parameters<typeof checkPlainPaths<E>>[1],
  options: Parameters<typeof checkPlainPaths<E>>[2],
  unmatched: HttpOptions<E>['fallback']
): NonNullable<HttpOptions<E>['fallback']> => {
  const routes = new Map(
    Object.entries(declared ?? {}).map(([path, route]) => [path, answeredPath(path, route)] as const)
  );
  checkPlainPaths(routes.keys(), tokens, options);
  return async (request, env, context) => {
    const url = new URL(request.url);
    const answered = routes.get(url.pathname);
    // A link written with a trailing slash moves to the path's own address instead of NOT_FOUND.
    const slashless = withoutTrailingSlash(url.pathname);
    const isRead = request.method === 'GET' || request.method === 'HEAD';
    if (!answered && slashless && isRead && routes.get(slashless)?.methods.has('GET')) {
      const address = new URL(`${slashless}${url.search}`, url.origin).href;
      return Response.redirect(address, 308);
    }
    if (answered) {
      const route = answered.methods.get(request.method === 'HEAD' ? 'GET' : request.method);
      if (!route) {
        return context.fail(standardErrors.methodNotAllowed.create(), { allow: answered.allow });
      }
      const response = await route(request, env, context);
      if (request.method !== 'HEAD') {
        return response;
      }
      return new Response(null, response);
    }
    if (!unmatched) {
      return context.fail(standardErrors.notFound.create());
    }
    return await unmatched(request, env, context);
  };
};
