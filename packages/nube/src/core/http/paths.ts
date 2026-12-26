/**
 * `@arbol-ai/nube/http-paths`: versioned route templates, path parameter decoding, and the router that
 * matches a request to exactly one operation, on rou3's route tree.
 */
import { addRoute, createRouter, findRoute } from 'rou3';

import { refuse } from '../internal/checks';

/** A fixed path segment of a route template. */
const STATIC_SEGMENT = /^[a-zA-Z0-9_-]+$/;
/** A parameter segment of a route template, `{name}`, occupying the whole segment. */
const PARAMETER_SEGMENT = /^\{([a-zA-Z][a-zA-Z0-9_]*)\}$/;
/** Parameter names that would reach an object's prototype. */
const UNSAFE_PARAMETERS = new Set(['constructor', 'prototype', '__proto__']);
/** Headers that carry authority or framing: never an operation's input metadata. */
const RESERVED_HEADERS = new Set(['authorization', 'cookie', 'host', 'content-length', 'content-encoding']);

/** Whether a byte operation may read one of its input fields from this header. */
export const isInputHeaderName = (header: string): boolean =>
  /^[A-Za-z0-9-]+$/u.test(header) && !RESERVED_HEADERS.has(header.toLowerCase());

/** The parameter names of an operation's route template, in order. It reads declared templates, never a request's path. */
export const operationPathParameters = (path: string): string[] => {
  const segments = path.split('/');
  refuse(
    segments[0] !== '' || !/^v[1-9][0-9]*$/.test(segments[1] ?? '') || segments.length < 3,
    `Operations require a versioned path, such as /v1/tasks: ${path}`
  );
  return templateParameters(path);
};

/** The parameter names of a template whose first segment is a fixed one, as every route's is. */
export const templateParameters = (path: string): string[] => {
  const segments = path.split('/');
  const parameters: string[] = [];
  for (const segment of segments.slice(2)) {
    const parameter = PARAMETER_SEGMENT.exec(segment)?.[1];
    if (parameter) {
      refuse(
        UNSAFE_PARAMETERS.has(parameter) || parameters.includes(parameter),
        `Path parameter names must be unique and safe: ${path}`
      );
      parameters.push(parameter);
    } else if (!STATIC_SEGMENT.test(segment)) {
      throw new TypeError(
        `Use fixed routes or complete {parameter} segments; empty and malformed segments are forbidden: ${path}`
      );
    }
  }
  return parameters;
};

/**
 * The path without its one trailing slash, or null when it has none, is the root or ends in more than one
 * slash: `/settings/` is `/settings`, while `/` and `/settings//` have no such form.
 */
export const withoutTrailingSlash = (path: string): string | null => {
  if (path === '/' || !path.endsWith('/') || path.endsWith('//')) {
    return null;
  }
  return path.slice(0, -1);
};

/**
 * One path segment, percent-decoded, or null when it does not decode or decodes to a value
 * `isPathParameterValue` refuses, so decoding cannot change which route a path reaches.
 */
export const decodePathParameter = (segment: string): string | null => {
  try {
    const decoded = decodeURIComponent(segment);
    if (!isPathParameterValue(decoded)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
};

/**
 * Whether a value can be a path parameter: a nonempty string other than `.` and `..`, without a slash, a
 * backslash, a control character or a lone surrogate, so it stays one segment when encoded.
 */
export const isPathParameterValue = (value: unknown): value is string => {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value === '.' ||
    value === '..' ||
    /[\\/]/.test(value)
  ) {
    return false;
  }
  for (const character of value) {
    // A lone surrogate has no UTF-8 form, so no URL can carry it.
    const code = character.codePointAt(0) ?? 0;
    if (code < 32 || code === 127 || (code >= 0xd8_00 && code <= 0xdf_ff)) {
      return false;
    }
  }
  return true;
};

/** What the router reads of a definition: its method and path template. */
export interface HttpRouteDefinition {
  /** The method and versioned path template to route, such as `GET /v1/notes/{noteId}`. */
  http?:
    | {
        /** Two definitions may share a path under two methods, never both. */
        method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
        /** The path with its parameters in braces, `/v1/notes/{noteId}`. */
        path: string;
      }
    | undefined;
  /** The file that declares it, from the project's root, which a refusal then names. */
  file?: string;
}
/** The methods an operation route may use. */
const HTTP_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

/** A route's definition and its path template, as the router holds them. */
interface Route<D> {
  definition: D;
  path: string;
}
/** A route as a refusal names it: its method and path template, `GET /v1/notes/{noteId}`, after its file when it is known. */
const routeName = ({ definition: { file, http }, path }: Route<HttpRouteDefinition>): string =>
  file ? `${file} (${http?.method} ${path})` : `${http?.method} ${path}`;
/** A template with parameters, as the overlap refusal compares it with the others of its method. */
interface Template<D> {
  /** The route it serves. */
  route: Route<D>;
  /** Its segments after the leading slash. */
  segments: readonly string[];
}
/** Whether a segment of a template is a parameter, `{noteId}`, which takes any value. */
const isParameter = (segment = ''): boolean => segment.startsWith('{');
/** Whether two templates match a common path. Almost every pair differs in the name of its resource, which settles it. */
const overlap = <D>({ segments }: Template<D>, other: Template<D>): boolean =>
  segments.length === other.segments.length &&
  segments.every((segment, index) => {
    const beside = other.segments[index];
    return segment === beside || isParameter(segment) || isParameter(beside);
  });
/** Refuses two templates of one method that could match the same path. A Worker compares every pair as it starts. */
const refuseOverlaps = <D extends HttpRouteDefinition>(templates: readonly Template<D>[]): void => {
  for (const [index, template] of templates.entries()) {
    const other = templates.slice(0, index).find((earlier) => overlap(earlier, template));
    if (other) {
      const path = template.segments.map((segment, at) =>
        isParameter(segment) ? other.segments[at] : segment
      );
      throw new TypeError(
        `${routeName(other.route)} and ${routeName(template.route)} both match /${path.join('/')}, so nothing says which one answers. Rename one: two routes differ in their length, or in a segment that both write.`
      );
    }
  }
};
/** A matched route: its definition, its path template and its decoded path parameters. */
export interface HttpRouteMatch<D> {
  /** The matched route's definition, as it was passed to the resolver. */
  definition: D;
  /** The path as it was declared, `/v1/notes/{noteId}`: constant, so a span may name it. */
  path: string;
  /** Each path parameter's decoded value, keyed by its name in the template. */
  parameters: Readonly<Record<string, string>>;
}

/**
 * The router for a set of definitions: `match(method, path)` finds the one route a request reaches, with its
 * decoded parameters, and `ownsPath(path)` says whether any route answers a path. Construction throws a
 * TypeError for an unsupported method, a malformed template, a duplicate route, or two templates that could
 * match the same path; a fixed route may share its path with a template, and wins it. Every template lies below a
 * version, unless `parametersOf` reads another kind.
 */
export const createHttpRouteResolver = <D extends HttpRouteDefinition>(
  definitions: readonly D[],
  parametersOf = operationPathParameters
) => {
  const router = createRouter<Route<D>>();
  const fixed = new Set<string>();
  const shapes = new Map<string, Route<D>>();
  const templates = new Map<string, Template<D>[]>();
  for (const definition of definitions) {
    if (!definition.http) {
      continue;
    }
    const { method, path } = definition.http;
    refuse(!HTTP_METHODS.has(method), `Operation routes require a supported HTTP method: ${method} ${path}`);
    const names = parametersOf(path);
    const segments = path.slice(1).split('/');
    const route: Route<D> = { definition, path };
    if (names.length === 0) {
      const key = `${method} ${path}`;
      refuse(fixed.has(key), `Duplicate operation route: ${key}`);
      fixed.add(key);
      addRoute(router, method, path, route);
      continue;
    }
    // The same template under other parameter names: one tree node, two routes.
    const shape = `${method} ${path.replaceAll(/\{\w+\}/g, '{}')}`;
    const same = shapes.get(shape);
    if (same) {
      throw new TypeError(`Ambiguous operation path templates: ${routeName(same)} and ${routeName(route)}`);
    }
    shapes.set(shape, route);
    templates.set(method, [...(templates.get(method) ?? []), { route, segments }]);
    addRoute(router, method, path.replaceAll(/\{(\w+)\}/g, ':$1'), route);
  }
  for (const declared of templates.values()) {
    refuseOverlaps(declared);
  }
  /** The route for a method and the path's segments. */
  const routeOf = (method: string, segments: readonly string[], params = false) => {
    if (segments.some((segment) => !segment)) {
      return undefined;
    }
    return findRoute(router, method, `/${segments.join('/')}`, { params });
  };
  /**
   * The route a request reaches, with its path parameters: every segment is decoded before it is matched, so
   * `/v1/notes/%61rchive` is `/v1/notes/archive` and reaches its route, never a sibling `{noteId}` as the
   * value `archive`. Null when none matches, or a segment is empty or decodes to an unsafe value.
   */
  const match = (method: string, path: string): HttpRouteMatch<D> | null => {
    if (!path.startsWith('/')) {
      return null;
    }
    const segments: string[] = [];
    for (const segment of path.slice(1).split('/')) {
      const decoded = decodePathParameter(segment);
      if (decoded === null) {
        return null;
      }
      segments.push(decoded);
    }
    const found = routeOf(method, segments, true);
    if (!found) {
      return null;
    }
    // The router reads each parameter from the decoded path, one whole segment each.
    return { ...found.data, parameters: { ...found.params } };
  };
  return {
    match,
    /** The methods whose routes answer a requested path, for the `Allow` header of a 405. */
    methods(path: string): string[] {
      return [...HTTP_METHODS].filter((method) => match(method, path) !== null);
    },
    /** Whether any route answers a declared path, so a transport cannot claim an operation's path. */
    ownsPath(path: string): boolean {
      const segments = path.slice(1).split('/');
      return [...HTTP_METHODS].some((method) => routeOf(method, segments) !== undefined);
    },
  };
};
