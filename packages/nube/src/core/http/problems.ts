/**
 * A failure as RFC 9457 problem details, which every answer that is no success carries: its address, its code
 * and only the data a caller may read.
 */
import { answeredData, correctsFields } from '../errors/errors';
import type { ErrorCatalog, Failure, FieldIssues } from '../errors/errors';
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
}

/**
 * A failure as RFC 9457 problem details. A client branches on `code`, and no text of a language goes out but
 * what each field of `errors` expected. Only validated data does: `errors`, `features` and, as `data`, what
 * the error's `dataSchema` declares.
 */
export const problem = (
  application: ProblemOwner,
  status: number,
  { code, retryable, data }: Failure,
  { correctsFields: corrects, dataFields, requestId }: ProblemContext,
) => {
  const { issues, features } = data as { issues?: FieldIssues; features?: readonly string[] };
  const answered = Object.entries(data).filter(([name]) => dataFields?.includes(name));
  const base = {
    type: problemType(application, code),
    status,
    code,
    retryable,
    requestId,
    ...(dataFields ? { data: Object.fromEntries(answered) } : {}),
  };
  if (code === 'FEATURE_NOT_ENABLED' && features) {
    return { ...base, features };
  }
  if (!corrects || !issues) {
    return base;
  }
  const errors = issues.map(({ path: pointer, message: detail, code: rule }) => ({
    pointer,
    detail,
    ...(rule ? { code: rule } : {}),
  }));
  return { ...base, errors };
};

/** Writes each failure of an application's catalog as its problem, as a response or an event carries it. */
export const createProblemWriter = (application: ProblemOwner & { errors: ErrorCatalog }) => {
  const { errors } = application;
  const definitions = new Map(
    Object.values(errors.definitions).map((definition) => [definition.code, definition]),
  );
  return (failure: Failure, requestId: string) => {
    const { code } = errors.validate(failure);
    const definition = definitions.get(code);
    const answered = definition && answeredData(definition);
    return problem(application, errors.status(code), failure, {
      correctsFields: definition !== undefined && correctsFields(definition),
      dataFields: answered && Object.keys(answered.properties),
      requestId,
    });
  };
};
