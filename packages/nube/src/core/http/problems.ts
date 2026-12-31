/**
 * A failure as RFC 9457 problem details, which every answer that is no success carries: its address, its code
 * and only the data a caller may read.
 */
import type { Failure } from '../errors/errors';
import { STANDARD_ERRORS } from '../errors/standard';

/** The codes of the standard errors, which Nube owns in every catalog. */
const STANDARD_CODES: ReadonlySet<string> = new Set(
  Object.values(STANDARD_ERRORS).map((failure) => failure.code),
);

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
/**
 * The URI that names a failure, the identifier RFC 9457 has a client read: the start its owner states, and
 * its code.
 */
export const problemType = ({ namespace, problemTypes = {} }: ProblemOwner, code: string): string => {
  const { standard = 'urn:nube:problem:nube:', project = `urn:nube:problem:${namespace}:` } = problemTypes;
  const start = STANDARD_CODES.has(code) ? standard : project;
  return `${start}${code.toLowerCase().replaceAll('_', '-')}`;
};
/** What an answer adds to its failure. */
export interface ProblemContext {
  /** The failure's data lists fields to correct. */
  correctsFields?: boolean;
  /** The names of the data the answer carries, when the error declares some. */
  dataFields?: readonly string[] | undefined;
  requestId: string;
  retryable: boolean;
}

/** The fields of a value that have these names. */
const pick = (fields: object, names: readonly string[]) =>
  Object.fromEntries(Object.entries(fields).filter(([name]) => names.includes(name)));

/**
 * A failure as RFC 9457 problem details. A client branches on `code`, and no text of a language goes out but
 * what each field of `errors` expected. Only validated data does: `errors`, `features` and, as `data`, what
 * the error's `dataSchema` declares.
 */
export const problem = (
  application: ProblemOwner,
  status: number,
  failure: Failure,
  context: ProblemContext,
) => {
  const { code, data } = failure;
  const { issues, features } = data as {
    issues?: { path: string; message: string; code?: string }[];
    features?: readonly string[];
  };
  const corrections = context.correctsFields ? issues : undefined;
  const base = {
    type: problemType(application, code),
    status,
    code,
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
