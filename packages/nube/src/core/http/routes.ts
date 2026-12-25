import type { TSchema } from 'typebox';

/**
 * Where everything an HTTP handler serves lives, checked once at construction: the application's own paths below
 * its base path, its transports and its plain routes. No two of them may claim the same path, and none may claim an
 * operation route's. And what an operation route's path says: its parameters' schemas and the group it names.
 */
import type { TokenPolicy } from '../identity/admission';
import type { OAuthResource } from '../identity/oauth';
import type { SchemaKeywords } from '../schemas/json-schema';
import type { HttpOptions, HttpRoute, HttpTransport } from './dispatcher';
import { createHttpRouteResolver, templateParameters } from './paths';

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
const PLAIN_ROUTE_PATH = /^\/[a-zA-Z0-9._~-]+(?:\/[a-zA-Z0-9._~-]+)*$/;
/** `/v1`, `/v2/…`: the namespace of operation routes, which nothing else may claim. */
export const VERSIONED_PATH = /^\/v[1-9][0-9]*(?:\/|$)/;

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
   * when the application has a base path, other than `/mcp`, and answers discovery at the origin's root;
   * else null.
   */
  readonly restMetadata: string | null;
}

/** Checks where the application's own paths live. */
export const nativePaths = <E>(
  tokens: Pick<TokenPolicy<E>, 'resources'>,
  hooks: HttpOptions<E>
): NativePaths<E> => {
  const base = hooks.basePath === '/' ? '' : (hooks.basePath ?? '');
  if (base && !validPath(base)) {
    throw new TypeError('HTTP basePath must be an absolute path without a trailing slash or dot segments.');
  }
  /** A native path as served below the base path. */
  const mount = (path: string) => (base ? `${base}${path === '/' ? '' : path}` : path);
  /** A served path as the native path it is, or null outside the base path. */
  const local = (path: string): string | null => {
    if (base === '') {
      return path;
    }
    if (path === base) {
      return '/';
    }
    if (!path.startsWith(`${base}/`)) {
      return null;
    }
    return path.slice(base.length);
  };
  const restMetadata = base && base !== '/mcp' ? `/.well-known/oauth-protected-resource${base}` : null;
  const reserved = new Set([
    ...NATIVE_PATHS.map(mount),
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-protected-resource/mcp',
    ...(restMetadata ? [restMetadata] : []),
  ]);
  const health = hooks.healthPath ?? mount('/health');
  if (
    !validPath(health) ||
    (reserved.has(health) && health !== mount('/health')) ||
    VERSIONED_PATH.test(local(health) ?? '')
  ) {
    throw new TypeError('HTTP healthPath must be an unreserved absolute path.');
  }
  reserved.add(health);
  const resources = new Map(Object.entries(tokens.resources ?? {}));
  for (const path of resources.keys()) {
    if (!validPath(path) || !ownsPrefix('/.well-known/oauth-protected-resource', path) || path === health) {
      throw new TypeError('OAuth resources require distinct absolute protected-resource discovery paths.');
    }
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
  mcpConfigured = false
): Transports => {
  const byPath = new Map(transports.map((transport) => [transport.path, transport]));
  const mcpTransports = [...byPath.values()].filter(
    (transport) => transport.protocol === 'mcp' || transport.path === '/mcp'
  );
  if (mcpTransports.length > 1) {
    throw new TypeError('An HTTP handler may mount only one MCP transport.');
  }
  const [mcp] = mcpTransports;
  if (mcpConfigured && !mcp) {
    throw new TypeError('MCP configuration requires the optional MCP transport.');
  }
  if (byPath.size !== transports.length) {
    throw new TypeError('Duplicate transport path.');
  }
  return { byPath, mcp };
};

/** A path's segments, every version as `v1`: whatever takes one version takes the others. */
const comparedSegments = (path: string): string[] =>
  path.split('/').map((segment) => (/^v[1-9][0-9]*$/.test(segment) ? 'v1' : segment));

/**
 * Whether a plain route's template, `/webhooks/{provider}`, starts with a fixed segment and can match nothing the Worker
 * answers otherwise: a version, `/.well-known`, a transport or a path of its own.
 */
export const isFreeTemplate = <E>(
  template: string,
  paths: Pick<NativePaths<E>, 'base' | 'reserved'>,
  transports: Iterable<string>
): boolean => {
  const own = comparedSegments(template);
  const reaches = (path: string) =>
    comparedSegments(path).every((segment, index) => own[index] === segment || own[index]?.startsWith('{'));
  const owners = ['/v1', `${paths.base}/v1`, '/.well-known', ...transports];
  return (
    !own[1]?.startsWith('{') &&
    validPath(template.replaceAll(/\{\w+\}/g, 'name')) &&
    !owners.some(reaches) &&
    ![...paths.reserved].some((path) => path.split('/').length === own.length && reaches(path))
  );
};

/** The router of plain routes with parameters. Their methods are the route's own to answer, so all share one here. */
export const createTemplateResolver = <R>(templates: readonly (readonly [string, R])[]) =>
  createHttpRouteResolver(
    templates.map(([path, route]) => ({ http: { method: 'GET', path } as const, route })),
    templateParameters
  );

/** The plain route a requested path reaches: the path it was declared at and the value of each of its parameters. */
interface PlainRouteMatch<E> {
  path: string;
  route: HttpRoute<E>;
  params: Readonly<Record<string, string>>;
}

/**
 * Checks that every transport and plain route path is well formed and claims nothing the application, an
 * operation route or another of them already owns; answers the plain route a requested path reaches.
 */
export const composition = <E>(
  paths: NativePaths<E>,
  operations: { ownsPath: (path: string) => boolean },
  transports: Transports,
  hooks: Pick<HttpOptions<E>, 'routes'>
): { readonly plainRoute: (path: string) => PlainRouteMatch<E> | null } => {
  /** Whether the application, an operation or a versioned route already owns `path`. */
  const owned = (path: string) => {
    const local = paths.local(path) ?? '';
    return paths.reserved.has(path) || VERSIONED_PATH.test(local) || operations.ownsPath(local);
  };
  const transportPaths = [...transports.byPath.keys()];
  for (const path of transportPaths) {
    const rootMcp = path === '/' && transports.mcp?.path === '/';
    const nested = transportPaths.some(
      (other) => other !== path && (ownsPrefix(other, path) || ownsPrefix(path, other))
    );
    if ((!rootMcp && !validPath(path)) || owned(path) || nested) {
      throw new TypeError(`Transport path is reserved: ${path}`);
    }
  }
  const declared = Object.entries(hooks.routes ?? {});
  const templates = declared.filter(([path]) => path.includes('{'));
  const taken = templates.find(([path]) => !isFreeTemplate(path, paths, transportPaths));
  if (taken) {
    throw new TypeError(`Route path is reserved or malformed: ${taken[0]}`);
  }
  const router = createTemplateResolver(templates);
  const routes = new Map(declared.filter(([path]) => !path.includes('{')));
  for (const path of routes.keys()) {
    // A transport answers exactly its own path, so an explicit route may sit beneath it.
    if ((path !== '/' && !validPath(path)) || owned(path) || transports.byPath.has(path)) {
      throw new TypeError(`Route path is reserved or malformed: ${path}`);
    }
  }
  /** The route declared at exactly this path. */
  const fixedRoute = (path: string): PlainRouteMatch<E> | null => {
    const route = routes.get(path);
    return route ? { path, route, params: {} } : null;
  };
  const plainRoute = (path: string): PlainRouteMatch<E> | null => {
    const exact = fixedRoute(path);
    if (exact) {
      return exact;
    }
    const found = router.match('GET', path);
    if (!found) {
      return null;
    }
    // `/webhooks/%73tatus` is `/webhooks/status`: a fixed route wins its path however it is written.
    return (
      fixedRoute(decodeURIComponent(path)) ?? {
        path: found.path,
        route: found.definition.route,
        params: found.parameters,
      }
    );
  };
  return { plainRoute };
};

/** The parameter's schema in an object input, or in each member of a union. */
export const pathParameterSchemas = (
  operation: string,
  input: TSchema,
  parameter: string
): SchemaKeywords[] => {
  const node: SchemaKeywords = input;
  if (node.type === 'object') {
    const schema = node.properties?.[parameter];
    if (!schema || schema.type !== 'string' || !node.required?.includes(parameter)) {
      throw new TypeError(
        `Operation "${operation}": its path has {${parameter}}, so its input needs ${parameter} as a required string: input: { ${parameter}: t.String() }.`
      );
    }
    return [schema];
  }
  if (Array.isArray(node.anyOf) && node.anyOf.length > 0) {
    return node.anyOf.flatMap((schema) => pathParameterSchemas(operation, schema, parameter));
  }
  throw new TypeError(`Operation "${operation}": a path with parameters needs an object as its input.`);
};

/** A segment's words in lowercase: `task-lists`, `task_lists` and `taskLists` are `task` and `lists`. */
export const segmentWords = (segment: string): string[] =>
  segment
    .replaceAll(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());

/**
 * The group a route's path names, which OpenAPI publishes as its tag: its first fixed segment after the
 * version, in words, such as `Notes` for `/v1/notes/{noteId}` and `Task lists` for `/v1/task-lists`;
 * undefined when only parameters follow the version.
 */
export const routeGroup = (path: string): string | undefined => {
  const segments = path.split('/').filter(Boolean);
  const afterVersion = /^v[1-9][0-9]*$/.test(segments[0] ?? '') ? segments.slice(1) : segments;
  const segment = afterVersion.find((part) => !part.startsWith('{'));
  if (segment === undefined) {
    return undefined;
  }
  const words = segmentWords(segment).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};
