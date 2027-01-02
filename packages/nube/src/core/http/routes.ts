/**
 * Where everything an HTTP handler serves lives, checked once: no two of its routes, transports and plain
 * routes may claim the same path.
 */
import type { TSchema } from 'typebox';

import type { TokenPolicy } from '../identity/admission';
import type { OAuthResource } from '../identity/oauth';
import { refuse } from '../internal/checks';
import type { SchemaKeywords } from '../schemas/json-schema';
import type { HttpOptions, HttpRoute, HttpTransport } from './dispatcher';
import { createHttpRouteResolver, isParameter, isVersion, templateParameters } from './paths';

/** The paths an application answers itself, below its base path: discovery and liveness. */
const NATIVE_PATHS = [
  '/',
  '/health',
  '/openapi.json',
  '/openapi.yaml',
  '/openapi.yml',
  '/.well-known/oauth-protected-resource',
  '/.well-known/oauth-protected-resource/mcp',
];
/** An absolute path of slash-separated unreserved characters. */
const PLAIN_ROUTE_PATH = /^\/[a-zA-Z0-9._~\-]+(?:\/[a-zA-Z0-9._~\-]+)*$/v;
/** `/v1`, `/v2/…`: the namespace of operation routes, which nothing else may claim. */
export const VERSIONED_PATH = /^\/v[1-9][0-9]*(?:\/|$)/v;

/** An absolute path of unreserved characters, without a trailing slash or dot segments. */
const validPath = (path: string): boolean =>
  PLAIN_ROUTE_PATH.test(path) && !path.split('/').some((segment) => segment === '.' || segment === '..');

/** Whether `prefix` owns `path`: the prefix itself, or any slash-delimited descendant. */
export const ownsPrefix = (prefix: string, path: string): boolean =>
  path === prefix || path.startsWith(`${prefix}/`);

/** The application's own paths: its base path, its discovery documents and its liveness check. */
export interface NativePaths<E> {
  /** `''` when the application is mounted at the root. */
  readonly base: string;
  /** A native path (`/openapi.json`) as it is served, below the base path. */
  mount: (path: string) => string;
  /** A served path as the native path it is, or null outside the base path. */
  local: (path: string) => string | null;
  /** Every path only the framework answers. */
  readonly reserved: Set<string>;
  /** The absolute liveness path: `healthPath` when set, else `/health` below the base path. */
  readonly health: string;
  /** Distinct RFC 9728 discovery documents, by absolute path. */
  readonly resources: ReadonlyMap<string, OAuthResource<E>>;
  /**
   * Where the REST API's own RFC 9728 document is served, `/.well-known/oauth-protected-resource<basePath>`,
   * when the application has a base path, other than `/mcp`, and answers discovery at the origin's root; else
   * null.
   */
  readonly restMetadata: string | null;
}

/** Checks where the application's own paths live. */
export const nativePaths = <E>(
  tokens: Pick<TokenPolicy<E>, 'resources'>,
  hooks: HttpOptions<E>,
): NativePaths<E> => {
  const base = hooks.basePath === '/' ? '' : (hooks.basePath ?? '');
  refuse(
    base && !validPath(base),
    'HTTP basePath must be an absolute path without a trailing slash or dot segments.',
  );
  const mount = (path: string) => (base && path === '/' ? base : `${base}${path}`);
  const local = (path: string) => (ownsPrefix(base, path) ? path.slice(base.length) || '/' : null);
  const restMetadata = base && base !== '/mcp' ? `/.well-known/oauth-protected-resource${base}` : null;
  const reserved = new Set([
    ...NATIVE_PATHS.map(mount),
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-protected-resource/mcp',
    ...(restMetadata ? [restMetadata] : []),
  ]);
  const health = hooks.healthPath ?? mount('/health');
  refuse(
    !validPath(health) ||
      (reserved.has(health) && health !== mount('/health')) ||
      VERSIONED_PATH.test(local(health) ?? ''),
    'HTTP healthPath must be an unreserved absolute path.',
  );
  reserved.add(health);
  const resources = new Map(Object.entries(tokens.resources ?? {}));
  for (const path of resources.keys()) {
    refuse(
      !validPath(path) || !ownsPrefix('/.well-known/oauth-protected-resource', path) || path === health,
      'OAuth resources require distinct absolute protected-resource discovery paths.',
    );
    reserved.add(path);
  }
  return { base, mount, local, reserved, health, resources, restMetadata };
};

/** The transports by path, and the one MCP transport among them, if any. */
export interface Transports {
  /** Each transport by the exact path it answers. */
  readonly byPath: ReadonlyMap<string, HttpTransport>;
  /** The MCP transport, identified by its `protocol` or its `/mcp` path; undefined when none is mounted. */
  readonly mcp: HttpTransport | undefined;
}

/**
 * Checks the transports: one per path, at most one MCP transport, and one whenever the application configures
 * MCP.
 */
export const httpTransports = (
  transports: readonly HttpTransport[] = [],
  mcpConfigured = false,
): Transports => {
  const byPath = new Map(transports.map((transport) => [transport.path, transport]));
  const [mcp, ...others] = [...byPath.values()].filter(
    (transport) => transport.protocol === 'mcp' || transport.path === '/mcp',
  );
  refuse(others.length > 0, 'An HTTP handler may mount only one MCP transport.');
  refuse(mcpConfigured && !mcp, 'MCP configuration requires the optional MCP transport.');
  refuse(byPath.size !== transports.length, 'Duplicate transport path.');
  return { byPath, mcp };
};

/** A path's segments, every version as `v1`: whatever takes one version takes the others. */
const comparedSegments = (path: string): string[] =>
  path.split('/').map((segment) => (isVersion(segment) ? 'v1' : segment));

/**
 * Whether a plain route's template, `/webhooks/{provider}`, starts with a fixed segment and can match nothing
 * the Worker answers otherwise: a version, `/.well-known`, a transport or a path of its own.
 */
export const isFreeTemplate = <E>(
  template: string,
  paths: Pick<NativePaths<E>, 'base' | 'reserved'>,
  transports: Iterable<string>,
): boolean => {
  const own = comparedSegments(template);
  const reaches = (path: string) =>
    comparedSegments(path).every((segment, index) => own[index] === segment || isParameter(own[index]));
  const owners = ['/v1', `${paths.base}/v1`, '/.well-known', ...transports];
  return (
    !isParameter(own[1]) &&
    validPath(template.replaceAll(/\{\w+\}/gv, 'name')) &&
    !owners.some(reaches) &&
    ![...paths.reserved].some((path) => path.split('/').length === own.length && reaches(path))
  );
};

/**
 * The router of plain routes with parameters. Their methods are the route's own to answer, so all share one
 * here.
 */
export const createTemplateResolver = <R>(templates: readonly (readonly [string, R])[]) =>
  createHttpRouteResolver(
    templates.map(([path, route]) => ({ http: { method: 'GET', path } as const, route })),
    templateParameters,
  );

/**
 * The plain route a requested path reaches: the path it was declared at and the value of each of its
 * parameters.
 */
interface PlainRouteMatch<E> {
  path: string;
  route: HttpRoute<E>;
  params: Readonly<Record<string, string>>;
}

/**
 * Checks that every transport and plain route path is well formed and claims nothing the application, an
 * operation route or another of them already owns; answers the plain route a requested path reaches.
 */
export const createPlainRouter = <E>(
  paths: NativePaths<E>,
  operations: { ownsPath: (path: string) => boolean },
  transports: Transports,
  hooks: Pick<HttpOptions<E>, 'routes'>,
): ((path: string) => PlainRouteMatch<E> | null) => {
  /** Whether the application, an operation or a versioned route already owns `path`. */
  const owned = (path: string) => {
    const local = paths.local(path) ?? '';
    return paths.reserved.has(path) || VERSIONED_PATH.test(local) || operations.ownsPath(local);
  };
  const transportPaths = [...transports.byPath.keys()];
  for (const path of transportPaths) {
    const rootMcp = path === '/' && transports.mcp?.path === '/';
    const nested = transportPaths.some(
      (other) => other !== path && (ownsPrefix(other, path) || ownsPrefix(path, other)),
    );
    refuse((!rootMcp && !validPath(path)) || owned(path) || nested, `Transport path is reserved: ${path}`);
  }
  const declared = Object.entries(hooks.routes ?? {});
  const templates = declared.filter(([path]) => path.includes('{'));
  const taken = templates.find(([path]) => !isFreeTemplate(path, paths, transportPaths));
  refuse(taken, `Route path is reserved or malformed: ${taken?.[0]}`);
  const router = createTemplateResolver(templates);
  const routes = new Map(declared.filter(([path]) => !path.includes('{')));
  for (const path of routes.keys()) {
    // A transport answers exactly its own path, so an explicit route may sit beneath it.
    refuse(
      (path !== '/' && !validPath(path)) || owned(path) || transports.byPath.has(path),
      `Route path is reserved or malformed: ${path}`,
    );
  }
  /** The route declared at exactly this path. */
  const fixedRoute = (path: string): PlainRouteMatch<E> | null => {
    const route = routes.get(path);
    return route ? { path, route, params: {} } : null;
  };
  return (path) => {
    const found = routes.has(path) ? null : router.match('GET', path);
    if (!found) {
      return fixedRoute(path);
    }
    const { definition, parameters } = found;
    // `/webhooks/%73tatus` is `/webhooks/status`: a fixed route wins its path however it is written.
    const written = fixedRoute(decodeURIComponent(path));
    return written ?? { path: found.path, route: definition.route, params: parameters };
  };
};

/** The parameter's schema in an object input, or in each member of a union. */
export const pathParameterSchemas = (
  operation: string,
  input: TSchema,
  parameter: string,
): SchemaKeywords[] => {
  const node: SchemaKeywords = input;
  if (node.type === 'object') {
    const schema = node.properties?.[parameter];
    if (schema?.type !== 'string' || !node.required?.includes(parameter)) {
      throw new TypeError(
        `Operation "${operation}": its path has {${parameter}}, so its input needs ${parameter} as a required string: input: { ${parameter}: t.String() }.`,
      );
    }
    return [schema];
  }
  if (Array.isArray(node.anyOf) && node.anyOf.length > 0) {
    return node.anyOf.flatMap((schema) => pathParameterSchemas(operation, schema, parameter));
  }
  throw new TypeError(`Operation "${operation}": a path with parameters needs an object as its input.`);
};
