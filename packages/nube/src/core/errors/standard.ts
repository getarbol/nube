/**
 * `@arbol-ai/nube/standard-errors`: the framework's own errors as plain data: code, HTTP status,
 * message, retryability and Retry-After. No runtime and no schema library, for a dispatcher that presents
 * them, such as an API gateway. `defineErrors` builds their schemas from this same table.
 */

/** One of the framework's own errors. */
export interface StandardError {
  /** The stable code clients branch on, such as `RATE_LIMITED`. */
  readonly code: string;
  /** The HTTP status that answers it. */
  readonly status: number;
  /** A fixed message for people; it never carries request data. */
  readonly message: string;
  /**
   * Whether the same request may succeed later.
   *
   * @default false
   */
  readonly retryable?: boolean;
  /** The seconds a client waits before retrying, sent as `Retry-After`. */
  readonly retryAfter?: number;
}

/** The framework's own errors, by the name `standardErrors` gives each. */
export const STANDARD_ERRORS = {
  invalidInput: {
    code: 'INVALID_INPUT',
    status: 400,
    message: 'The request does not match the published schema.',
  },
  unauthorized: {
    code: 'UNAUTHORIZED',
    status: 401,
    message: 'A valid access token is required.',
  },
  forbidden: { code: 'FORBIDDEN', status: 403, message: 'The token does not authorize this operation.' },
  notFound: { code: 'NOT_FOUND', status: 404, message: 'The requested resource does not exist.' },
  /** The organization has no usage left for what the call would spend: the meter's `check` refused it. */
  usageLimitReached: {
    code: 'USAGE_LIMIT_REACHED',
    status: 402,
    message: 'The organization has no usage left for this operation.',
  },
  /** The organization has not turned on a feature the operation `requires`. */
  featureNotEnabled: {
    code: 'FEATURE_NOT_ENABLED',
    status: 403,
    message: 'The organization does not have this feature enabled.',
  },
  methodNotAllowed: {
    code: 'HTTP_METHOD_NOT_ALLOWED',
    status: 405,
    message: 'The HTTP method is not supported for this resource.',
  },
  tooLarge: { code: 'REQUEST_TOO_LARGE', status: 413, message: 'The request exceeds the allowed size.' },
  unsupportedMedia: {
    code: 'UNSUPPORTED_MEDIA_TYPE',
    status: 415,
    message: 'The request content type is not supported.',
  },
  rateLimited: {
    code: 'RATE_LIMITED',
    status: 429,
    message: 'The request rate limit was exceeded. Try again later.',
    retryable: true,
    retryAfter: 60,
  },
  internal: { code: 'INTERNAL_ERROR', status: 500, message: 'The service could not complete the operation.' },
  upstreamUnavailable: {
    code: 'UPSTREAM_UNAVAILABLE',
    status: 503,
    message: 'The upstream service could not complete the request.',
    retryable: true,
  },
  upstreamTimeout: {
    code: 'UPSTREAM_TIMEOUT',
    status: 504,
    message: 'The upstream service did not respond before its deadline.',
    retryable: true,
  },
  /**
   * A write may have been applied and its answer was lost. Never retried: the caller reconciles (reads
   * the resource or polls the operation) before deciding to repeat anything.
   */
  outcomeUnknown: {
    code: 'OUTCOME_UNKNOWN',
    status: 502,
    message: 'The operation may have been applied; check its result before repeating it.',
  },
} as const satisfies Record<string, StandardError>;

/** The code of a standard error, such as `NOT_FOUND`: a table of yours that names each one is a `Record<StandardCode, …>`. */
export type StandardCode = (typeof STANDARD_ERRORS)[keyof typeof STANDARD_ERRORS]['code'];
