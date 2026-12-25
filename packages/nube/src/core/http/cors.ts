/** A serializable policy shared by the Vite project and a hand-built handler. */
export type CorsOptions = (
  | { origin: readonly string[]; credentials?: boolean }
  | { origin: '*'; allowAnyOrigin: true; credentials?: false }
) & {
  methods?: readonly string[];
  headers?: readonly string[];
  exposeHeaders?: readonly string[];
  maxAge?: number;
};

/** The name of a method or a header. */
const token = /^[!#$%&'*+.^_`|~0-9a-z-]+$/i;

/** Compile the allowlist once. No returned header is copied from untrusted input without a match. */
export const compileCors = (options: CorsOptions) => {
  const { origin, credentials, maxAge = 600 } = options;
  if (credentials !== undefined && typeof credentials !== 'boolean') {
    throw new TypeError('CORS credentials must be a boolean.');
  }
  if (origin === '*') {
    if (options.allowAnyOrigin !== true || credentials) {
      throw new TypeError('Wildcard CORS needs allowAnyOrigin: true and cannot allow credentials.');
    }
  } else if (
    !Array.isArray(origin) ||
    !origin.length ||
    origin.some((listed) => {
      if (typeof listed !== 'string') {
        return true;
      }
      const url = URL.parse(listed);
      return !url || url.origin !== listed || !['https:', 'http:'].includes(url.protocol);
    })
  ) {
    throw new TypeError('List exact browser origins for CORS.');
  }
  if (!Number.isSafeInteger(maxAge) || maxAge < 0) {
    throw new RangeError('CORS maxAge must be a nonnegative integer.');
  }
  const origins = origin === '*' ? undefined : new Set(origin);
  const methods = options.methods ?? ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'];
  const allowed = options.headers ?? ['authorization', 'content-type', 'idempotency-key'];
  const expose = options.exposeHeaders ?? ['x-request-id', 'retry-after'];
  for (const list of [methods, allowed, expose]) {
    if (
      !Array.isArray(list) ||
      list.some((name) => typeof name !== 'string' || name === '*' || !token.test(name))
    ) {
      throw new TypeError('CORS expects explicit method and header names.');
    }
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
    if (expose.length) {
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
    if (requested.length) {
      response.set('access-control-allow-headers', requested.join(', '));
    }
    response.set('access-control-max-age', String(maxAge));
    return new Response(null, { status: 204, headers: response });
  };
  return { apply, preflight };
};
