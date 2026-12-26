/**
 * A failure as RFC 9457 problem details, which every answer that is no success carries: its address, what a developer does
 * next, and only the data a caller may read.
 */
import type { ErrorDefinition, Failure } from '../errors/errors';
import { STANDARD_ERRORS } from '../errors/standard';
import type { StandardCode } from '../errors/standard';

/** The codes of the standard errors, which Nube owns in every catalog. */
const STANDARD_CODES: ReadonlySet<string> = new Set(
  Object.values(STANDARD_ERRORS).map((failure) => failure.code)
);

/** An error's message in every language it states, English at least. */
export const translations = (definition: ErrorDefinition) =>
  definition.messages ?? { en: definition.message };
/** What the `type` of a problem starts with, before its code in kebab case. */
export interface ProblemTypes {
  /** For the standard errors; `urn:nube:problem:nube:` by default. */
  standard?: string;
  /** For the errors of `errors.ts`; `urn:nube:problem:<namespace>:` by default. */
  project?: string;
}
/** What an application names its problems by. */
export interface ProblemOwner {
  namespace: string;
  problemTypes?: ProblemTypes;
}
/** The URI that names a failure, the identifier RFC 9457 has a client read: the start its owner states, and its code. */
export const problemType = ({ namespace, problemTypes = {} }: ProblemOwner, code: string): string => {
  const { standard = 'urn:nube:problem:nube:', project = `urn:nube:problem:${namespace}:` } = problemTypes;
  const start = STANDARD_CODES.has(code) ? standard : project;
  return `${start}${code.toLowerCase().replaceAll('_', '-')}`;
};
/** What a developer does next about a failure that lists fields to correct. */
const CORRECT_FIELDS = 'Correct the fields `errors` lists; the OpenAPI document describes each one.';
/** What a developer does next for each standard error that is always answered the same way. */
const NEXT_STEP: Partial<Record<StandardCode, string>> = {
  INVALID_INPUT: 'Send the input the OpenAPI document describes for this operation.',
  REQUEST_TOO_LARGE: 'Send a smaller body: the operation refuses one above its size limit.',
  UNSUPPORTED_MEDIA_TYPE: 'Send the body with a content type the OpenAPI document lists for this operation.',
  RATE_LIMITED: 'Wait the seconds Retry-After gives before sending another request.',
  USAGE_LIMIT_REACHED:
    "The organization's plan or balance does not cover this call: upgrade the plan or add credit, then retry.",
  FEATURE_NOT_ENABLED:
    'The organization has not enabled every feature this operation requires; `features` lists the missing ones. An administrator of the organization can enable them; retrying will not help.',
  INTERNAL_ERROR: "Quote the requestId to the service's operators: the error is in their logs, not here.",
  UPSTREAM_UNAVAILABLE: 'A service this API depends on failed; retry later.',
  UPSTREAM_TIMEOUT: 'A service this API depends on did not answer in time; retry later.',
  OUTCOME_UNKNOWN: 'Read the resource before repeating the request: it may already have been applied.',
};

/** What an answer adds to its failure: the request's id, and a detail of this occurrence when known. */
export interface ProblemContext {
  /** The failure's data lists fields to correct. */
  correctsFields?: boolean;
  /** The names of the data the answer carries, when the error declares some. */
  dataFields?: readonly string[] | undefined;
  requestId: string;
  retryable: boolean;
  detail?: string;
}

/** The fields of a value that have these names. */
const pick = (fields: object, names: readonly string[]) =>
  Object.fromEntries(Object.entries(fields).filter(([name]) => names.includes(name)));

/**
 * A failure as RFC 9457 problem details: `type`, `status`, `title` (the catalog's fixed message) and `code`,
 * which a client branches on, then `retryable`, the `requestId` the response's `x-request-id` repeats, and a
 * `detail` that tells a developer what to do. Only validated data crosses the HTTP boundary: the fields to
 * correct as `errors`, the missing features of `FEATURE_NOT_ENABLED` as `features`, and as `data` what the error's
 * `dataSchema` declares.
 */
export const problem = (
  application: ProblemOwner,
  status: number,
  failure: Failure,
  context: ProblemContext
) => {
  const { code, message: title, data } = failure;
  const { issues, features } = data as {
    issues?: { path: string; message: string; code?: string }[];
    features?: readonly string[];
  };
  const corrections = context.correctsFields ? issues : undefined;
  const nextStep = corrections ? CORRECT_FIELDS : NEXT_STEP[code as keyof typeof NEXT_STEP];
  const detail = context.detail ?? nextStep;
  const base = {
    type: problemType(application, code),
    status,
    title,
    code,
    ...(detail ? { detail } : {}),
    retryable: context.retryable,
    requestId: context.requestId,
    ...(context.dataFields ? { data: pick(data, context.dataFields) } : {}),
  };
  if (code === 'FEATURE_NOT_ENABLED' && features) {
    return { ...base, features: [...features] };
  }
  if (!corrections) {
    return base;
  }
  const errors = corrections.map(({ path: pointer, message: issue, code: rule }) => ({
    pointer,
    detail: issue,
    ...(rule ? { code: rule } : {}),
  }));
  return { ...base, errors };
};
