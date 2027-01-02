/**
 * The framework's own errors as plain data: code, HTTP status, retryability and Retry-After. `defineErrors`
 * builds their schemas from these same tables.
 */

/** One of the framework's own errors. */
export interface StandardError {
  /** The stable code clients branch on, such as `RATE_LIMITED`. */
  readonly code: string;
  /** The HTTP status that answers it. */
  readonly status: number;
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
  invalidInput: { code: 'INVALID_INPUT', status: 400 },
  unauthorized: { code: 'UNAUTHORIZED', status: 401 },
  forbidden: { code: 'FORBIDDEN', status: 403 },
  notFound: { code: 'NOT_FOUND', status: 404 },
  /** The organization has no usage left for what the call would spend: the meter's `check` refused it. */
  usageLimitReached: { code: 'USAGE_LIMIT_REACHED', status: 402 },
  /** The organization has not turned on a feature the operation `requires`. */
  featureNotEnabled: { code: 'FEATURE_NOT_ENABLED', status: 403 },
  methodNotAllowed: { code: 'HTTP_METHOD_NOT_ALLOWED', status: 405 },
  tooLarge: { code: 'REQUEST_TOO_LARGE', status: 413 },
  unsupportedMedia: { code: 'UNSUPPORTED_MEDIA_TYPE', status: 415 },
  rateLimited: {
    code: 'RATE_LIMITED',
    status: 429,
    retryable: true,
    retryAfter: 60,
  },
  internal: { code: 'INTERNAL_ERROR', status: 500 },
  upstreamUnavailable: {
    code: 'UPSTREAM_UNAVAILABLE',
    status: 503,
    retryable: true,
  },
  upstreamTimeout: {
    code: 'UPSTREAM_TIMEOUT',
    status: 504,
    retryable: true,
  },
  /**
   * A write may have been applied and its answer was lost. Never retried: the caller reconciles (reads the
   * resource or polls the operation) before deciding to repeat anything.
   */
  outcomeUnknown: { code: 'OUTCOME_UNKNOWN', status: 502 },
} as const satisfies Record<string, StandardError>;

/**
 * The errors that several services share, by code: those of an integration with an insurer or another portal,
 * and two of any service. A contract lists those it may answer, and `errors.ts` does not declare them:
 * `errors: ['CONNECTION_NOT_FOUND']`. A portal that does not answer is `UPSTREAM_UNAVAILABLE`.
 */
export const INTEGRATION_ERRORS = {
  /** The organization has not connected this account. An administrator connects it. */
  CONNECTION_NOT_FOUND: { code: 'CONNECTION_NOT_FOUND', status: 404 },
  /** The organization has several accounts: the call says which one with `connectionId`. */
  CONNECTION_REQUIRED: { code: 'CONNECTION_REQUIRED', status: 409 },
  /** Another sign-in of the same account is in progress. */
  CONNECTION_BUSY: { code: 'CONNECTION_BUSY', status: 409, retryable: true, retryAfter: 15 },
  /**
   * The last sign-in failed, and the service waits before the next one so that the portal does not lock the
   * account.
   */
  LOGIN_COOLING_DOWN: { code: 'LOGIN_COOLING_DOWN', status: 429, retryable: true, retryAfter: 120 },
  /** The portal refused the user or the password. An administrator corrects them. */
  CREDENTIALS_REJECTED: { code: 'CREDENTIALS_REJECTED', status: 422 },
  /** The portal showed its login form again and did not say why. */
  LOGIN_FORM_RETURNED: { code: 'LOGIN_FORM_RETURNED', status: 422 },
  /** The account opens several branches and the service cannot choose one. */
  SELECTION_REQUIRED: { code: 'SELECTION_REQUIRED', status: 409 },
  /** The sign-in was sent and its answer was lost. Never repeated: a wrong password would count twice. */
  SIGN_IN_OUTCOME_UNKNOWN: { code: 'SIGN_IN_OUTCOME_UNKNOWN', status: 502 },
  /** The session ended during the call, which signs in again when it is repeated. */
  SESSION_EXPIRED: { code: 'SESSION_EXPIRED', status: 503, retryable: true, retryAfter: 5 },
  /** The portal refused the request itself, whoever asked. */
  PROVIDER_ACCESS_DENIED: { code: 'PROVIDER_ACCESS_DENIED', status: 403 },
  /** The portal answered something the service does not know how to read. */
  PROVIDER_PROTOCOL_CHANGED: { code: 'PROVIDER_PROTOCOL_CHANGED', status: 502 },
  /** The answer could not be confirmed as this person's. It never means that the person is not affiliated. */
  AFFILIATION_UNRESOLVED: { code: 'AFFILIATION_UNRESOLVED', status: 502, retryable: true },
  /** The same of a list of authorizations: a part of it is never given as the whole. */
  AUTHORIZATIONS_UNRESOLVED: { code: 'AUTHORIZATIONS_UNRESOLVED', status: 502 },
  /**
   * The record lacks something that the guide it is written by asks for: `errors` says each field. A route
   * whose output is a guide, such as `AmbulatoryRDA`, answers it without listing it.
   */
  RECORD_INCOMPLETE: { code: 'RECORD_INCOMPLETE', status: 409 },
  /** Somebody changed the resource after the caller read it: read it again before you change it. */
  VERSION_CONFLICT: { code: 'VERSION_CONFLICT', status: 409 },
} as const satisfies Record<string, StandardError>;

/**
 * The code of a standard error, such as `NOT_FOUND`: a table of yours that names each one is a
 * `Record<StandardCode, …>`.
 */
export type StandardCode = (typeof STANDARD_ERRORS)[keyof typeof STANDARD_ERRORS]['code'];
