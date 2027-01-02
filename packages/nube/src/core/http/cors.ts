import { refuse } from '../internal/checks';

/** A serializable policy shared by the Vite project and a hand-built handler. */
export type CorsOptions = (
  | {
      /**
       * The web apps whose pages may read an answer, each exactly as the browser sends it:
       * `https://app.example.com`.
       */
      origin: readonly string[];
      /**
       * Whether a page may send its cookies. An access token in `Authorization` needs none.
       *
       * @default false
       */
      credentials?: boolean;
    }
  | {
      /** Every website, for an API whose answers anyone may read. */
      origin: '*';
      /** Says it on purpose: `'*'` is refused without it. */
      allowAnyOrigin: true;
      /** Browsers refuse cookies with `'*'`. */
      credentials?: false;
    }
) & {
  /**
   * The methods a page may call.
   *
   * @default ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']
   */
  methods?: readonly string[];
  /**
   * The headers a page may send. A list replaces the default, so name those of it you still need.
   *
   * @default ['authorization', 'content-type', 'idempotency-key']
   */
  headers?: readonly string[];
  /**
   * The headers of an answer a page may read, beside those every browser shows.
   *
   * @default ['x-request-id', 'retry-after']
   */
  exposeHeaders?: readonly string[];
  /**
   * How long a browser may remember what it was allowed before it asks again, in seconds.
   *
   * @default 600
   */
  maxAge?: number;
};

/** The name of a method or a header. */
const token = /^[!#$%&'*+.^_`\|~0-9a-z\-]+$/iv;

/** Whether a value is an origin exactly as a browser sends it. */
const isBrowserOrigin = (listed: unknown): boolean => {
  const url = typeof listed === 'string' ? URL.parse(listed) : null;
  return url !== null && url.origin === listed && ['https:', 'http:'].includes(url.protocol);
};

/** Compile the allowlist once. No returned header is copied from untrusted input without a match. */
export const compileCors = (options: CorsOptions) => {
  const { origin, credentials, maxAge = 600 } = options;
  refuse(
    credentials !== undefined && typeof credentials !== 'boolean',
    'CORS credentials must be a boolean.',
  );
  if (origin === '*') {
    refuse(
      options.allowAnyOrigin !== true || credentials,
      'Wildcard CORS needs allowAnyOrigin: true and cannot allow credentials.',
    );
  } else {
    refuse(
      !Array.isArray(origin) || origin.length === 0 || !origin.every(isBrowserOrigin),
      'List exact browser origins for CORS.',
    );
  }
  if (!Number.isSafeInteger(maxAge) || maxAge < 0) {
    throw new RangeError('CORS maxAge must be a nonnegative integer.');
  }
  const origins = origin === '*' ? undefined : new Set(origin);
  const methods = options.methods ?? ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'];
  const allowed = options.headers ?? ['authorization', 'content-type', 'idempotency-key'];
  const expose = options.exposeHeaders ?? ['x-request-id', 'retry-after'];
  for (const list of [methods, allowed, expose]) {
    refuse(
      !Array.isArray(list) ||
        list.some((name) => typeof name !== 'string' || name === '*' || !token.test(name)),
      'CORS expects explicit method and header names.',
    );
  }
  const headers = new Set(allowed.map((name) => name.toLowerCase()));
  const verbs = new Set(methods.map((name) => name.toUpperCase()));

  const apply = (request: Request, response: Headers, method: string): boolean => {
    // A wrapper can receive a response from another origin. Only this policy can grant access.
    for (const field of [
      'allow-origin',
      'allow-credentials',
      'allow-methods',
      'allow-headers',
      'expose-headers',
      'max-age',
      'allow-private-network',
    ]) {
      response.delete(`access-control-${field}`);
    }
    response.append('vary', 'Origin');
    const from = request.headers.get('origin');
    if (!from || !verbs.has(method) || (origins && !origins.has(from))) {
      return false;
    }
    response.set('access-control-allow-origin', origins ? from : '*');
    if (credentials) {
      response.set('access-control-allow-credentials', 'true');
    }
    if (expose.length > 0) {
      response.set('access-control-expose-headers', expose.join(', '));
    }
    return true;
  };

  const preflight = (request: Request, method: string): Response => {
    const names = request.headers.get('access-control-request-headers');
    const requested = names
      ? names
          .toLowerCase()
          .split(',')
          .map((name) => name.trim())
      : [];
    const response = new Headers({ vary: 'Access-Control-Request-Method, Access-Control-Request-Headers' });
    if (!apply(request, response, method) || requested.some((name) => !headers.has(name))) {
      return new Response(null, {
        status: 403,
        headers: { vary: 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers' },
      });
    }
    response.set('access-control-allow-methods', method);
    if (requested.length > 0) {
      response.set('access-control-allow-headers', requested.join(', '));
    }
    response.set('access-control-max-age', String(maxAge));
    return new Response(null, { status: 204, headers: response });
  };
  return { apply, preflight };
};
