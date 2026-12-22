/** The one execution path every transport calls. */
import {
  ADMISSION_CODES,
  BODY_CODES,
  STANDARD_CODES,
  operationMatchesScopes,
  operationOutputLimit,
} from '../application/manifest';
import type { AppManifest, OperationShape, InvocationAuthority } from '../application/manifest';
import { standardErrors } from '../errors/errors';
import type { ErrorCatalog, Failure } from '../errors/errors';
import { err, ok } from '../errors/result';
import type { Result } from '../errors/result';
import { attachmentProblem, isAttachmentSchema } from '../http/binary';
import type { BinaryBody } from '../http/binary';
import type { Principal } from '../identity/admission';
import { createAuth } from '../identity/auth';
import { refuse } from '../internal/checks';
import { reportUnexpected } from '../observability/telemetry';
import type { BackgroundContext } from '../observability/telemetry';
import { jsonPointer, schemaIssues } from '../schemas/issues';
import { Value } from '../schemas/typebox';
import { admitInput } from '../schemas/validation';
import { accessOf, hasAccess } from './access';
import type { AccessCheck } from './access';
import { UnansweredError } from './ask';
import type { AskingCaller } from './ask';
import type { EventSink } from './events';
import { featureAccess } from './features';
import type { FeatureAccess, FeatureCheck, FeatureName } from './features';
import { operationName, refusedUsage, usageTracker } from './metering';
import type { TrackedEvent } from './metering';

/** What the project answers about one request's caller, each question at most once. */
export interface CallerAnswers {
  readonly features: FeatureAccess;
  readonly access: AccessCheck;
}

/** The answers about a caller, asked of `features.ts` and `access.ts` on the first question. */
export const callerAnswers = <E, C, O extends Record<string, OperationShape>>(
  manifest: AppManifest<E, C, O>,
  caller: AskingCaller<E>
): CallerAnswers => {
  const features = featureAccess(manifest.features, caller);
  const access = accessOf(manifest.access, caller);
  return { features, access };
};

/**
 * What a transport knows of one call beyond its principal and token, and where execution leaves what the
 * recording points read once the call has answered.
 */
export interface ExecutionCall {
  /** On HTTP and MCP, the request's user agent: `Invocation.userAgent`. */
  readonly userAgent?: string;
  /** The task the call runs as, which only the task store sets: `Invocation.taskId`. */
  readonly taskId?: string;
  /** Where the handler sends events, for a caller that asked for them: `Invocation.events`. */
  readonly events?: EventSink;
  /**
   * What the request's caller has, which the transport creates once per request so every call and listing of it
   * shares one answer. Execution creates its own when none is given.
   */
  readonly answers?: CallerAnswers;
  /** Set once the input is admitted: what its schema checked, and the decoded value the handler receives. */
  admitted?: { readonly checked: unknown; readonly decoded: unknown };
  /** Set once preparation answers: the context the handler receives. */
  context?: unknown;
  /** What the handler tracked with `usage.track()`, which the meter sends once the call has answered. */
  usage?: readonly TrackedEvent[];
}

/** One call of an operation, as a transport or the task store hands it over once its caller is admitted. */
export interface Execution<E, C, O extends Record<string, OperationShape>> {
  readonly manifest: AppManifest<E, C, O>;
  readonly operation: OperationShape;
  readonly env: E;
  readonly principal: Principal;
  readonly input: unknown;
  readonly authority?: InvocationAuthority | undefined;
  readonly background?: BackgroundContext | undefined;
  /** The request's bytes, for an operation that reads a byte body. */
  readonly body?: BinaryBody | undefined;
  readonly call?: ExecutionCall | undefined;
}

/** What an operation's handler answers, before execution checks it. */
type Answer = Result<unknown, Failure>;

/** Whether the caller may run the operation: its actor kind, its scopes and, with conditional scopes, an authority. */
const mayRun = ({
  operation,
  principal,
  authority,
}: Pick<
  Execution<unknown, unknown, Record<string, OperationShape>>,
  'operation' | 'principal' | 'authority'
>) => {
  if (operation.actorKinds && !operation.actorKinds.includes(principal.actorKind)) {
    return false;
  }
  if (!authority) {
    return !operation.conditionalScopes?.length;
  }
  return operationMatchesScopes(operation, authority.scopes);
};

/**
 * The input a call runs with, or why it may not run: a feature the organization has not enabled, an input the
 * schema refuses, a resource the caller may not touch, or units the organization cannot spend. An owner codec
 * that fails is the server's error and throws.
 */
const admitCall = async <E, C, O extends Record<string, OperationShape>>(
  execution: Execution<E, C, O>,
  { features, access }: CallerAnswers
): Promise<Answer> => {
  const { manifest, operation, call } = execution;
  // Asked before the input is read; `resolve` runs only for an operation that requires a feature.
  const missing = operation.requires?.length ? await features.missing(operation.requires) : [];
  if (missing.length) {
    return err(standardErrors.featureNotEnabled.create({ features: [...missing] }));
  }
  const admitted = admitInput(operation.input, execution.input);
  if (!admitted.ok) {
    return err(standardErrors.invalidInput.create(admitted.error.data));
  }
  if (call) {
    call.admitted = { checked: admitted.checked, decoded: admitted.value };
  }
  if (operation.access && !(await hasAccess(access, operation.access, admitted.value))) {
    return err(standardErrors.forbidden.create());
  }
  const refused = await refusedUsage(manifest, operation, execution, admitted.value);
  if (refused) {
    return err(refused);
  }
  return ok(admitted.value);
};

/** The caller's authority as its handler reads it: frozen, and without what only the framework uses. */
const trustedAuthority = (authority: InvocationAuthority | undefined): InvocationAuthority | undefined => {
  if (!authority) {
    return undefined;
  }
  const trusted = Object.freeze({
    surface: authority.surface,
    scopes: Object.freeze([...authority.scopes]),
    clientId: authority.clientId,
    ...(authority.token ? { token: authority.token } : {}),
  });
  return trusted;
};

/** What the operation's context, middleware and handler receive of the call. */
const invocationOf = <E, C, O extends Record<string, OperationShape>>(
  execution: Execution<E, C, O>,
  { features, access }: CallerAnswers,
  input: unknown
) => {
  const { manifest, operation, env, principal, background, body, call } = execution;
  const authority = trustedAuthority(execution.authority);
  const featureCheck: FeatureCheck = Object.freeze({
    has: (feature: FeatureName) => features.has(feature),
  });
  const invocation = {
    env,
    claims: execution.authority?.claims ?? {},
    auth: createAuth(principal, authority),
    effect: operation.effect,
    principal,
    input,
    usage: usageTracker(manifest, operationName(manifest.operations, operation), execution),
    features: featureCheck,
    access,
    ...(body ? { body } : {}),
    ...(background ? { background } : {}),
    ...(authority ? { authority } : {}),
    ...(call?.userAgent ? { userAgent: call.userAgent } : {}),
    ...(call?.taskId ? { taskId: call.taskId } : {}),
    ...(call?.events && operation.events ? { events: call.events } : {}),
  };
  return invocation;
};

/**
 * A failure the call answers, from its context, middleware or handler: one of the catalog and, when the
 * operation declares its failures, a declared or standard one. A failure only admission answers, or a body's for
 * an operation that reads no byte body, is never the operation's.
 */
const declaredFailure = (errors: ErrorCatalog, operation: OperationShape, answered: Failure): Failure => {
  const failure = errors.validate(answered);
  refuse(
    ADMISSION_CODES.has(failure.code) || (BODY_CODES.has(failure.code) && operation.http?.body !== 'bytes'),
    `Failure ${failure.code} is answered before an operation runs, never by it`
  );
  refuse(
    operation.errors && !STANDARD_CODES.has(failure.code) && !operation.errors.includes(failure.code),
    `Undeclared failure ${failure.code}`
  );
  return failure;
};

/** Runs each middleware, whose `next` runs the following one at most once, and then the handler. */
const runChain = async (
  chain: readonly ((context: never, next: () => Promise<Answer>) => Promise<Answer>)[],
  context: unknown,
  handler: () => Promise<Answer>
): Promise<Answer> => {
  let latest = -1;
  const runFrom = async (index: number): Promise<Answer> => {
    if (index <= latest) {
      throw new Error('Middleware next() may be called only once.');
    }
    latest = index;
    const middleware = chain[index];
    if (!middleware) {
      return await handler();
    }
    return await middleware(context as never, () => runFrom(index + 1));
  };
  return await runFrom(0);
};

/** Refuses an answer that is not exactly a success with its value or a failure with its error. */
const checkAnswer = (answer: Answer): void => {
  refuse(
    !answer ||
      typeof answer.ok !== 'boolean' ||
      !Object.hasOwn(answer, 'ok') ||
      Object.keys(answer).length !== 2 ||
      !Object.hasOwn(answer, answer.ok ? 'value' : 'error'),
    'Invalid operation result'
  );
};

/** Refuses an output its operation's schema or limit does not admit. */
const checkOutput = (
  manifest: { operations: Readonly<Record<string, OperationShape>>; maxOutputBytes?: number },
  operation: OperationShape,
  output: unknown
): void => {
  const maxOutputBytes = operationOutputLimit(manifest, operation);
  if (isAttachmentSchema(operation.output)) {
    const problem = attachmentProblem(output, maxOutputBytes) ?? '';
    refuse(problem, problem);
    return;
  }
  if (!Value.Check(operation.output, output)) {
    const [issue] = schemaIssues(Value.Errors(operation.output, output));
    const field = issue?.path.length ? jsonPointer(issue.path) : 'the answer';
    const name = operationName(manifest.operations, operation);
    throw new TypeError(
      `Operation "${name}" answered what its output does not declare: ${field} ${issue?.message ?? 'does not match'}.`
    );
  }
  refuse(
    new TextEncoder().encode(JSON.stringify(output)).byteLength > maxOutputBytes,
    'Operation output exceeds its limit'
  );
};

/** Prepares the context, runs the middleware and the handler, and checks what they answer. */
const runOperation = async <E, C, O extends Record<string, OperationShape>>(
  execution: Execution<E, C, O>,
  invocation: ReturnType<typeof invocationOf<E, C, O>>
): Promise<Answer> => {
  const { manifest, operation, call } = execution;
  // Read before any project code runs, which could put another value in its place that no schema checked.
  const { input } = invocation;
  const context = operation.pipeline
    ? await operation.pipeline.context(invocation as never)
    : await manifest.context(invocation);
  if (!context.ok) {
    return err(declaredFailure(manifest.errors, operation, context.error));
  }
  if (call) {
    call.context = context.value;
  }
  const chain = operation.pipeline?.middleware ?? manifest.middleware ?? [];
  const answer = await runChain(chain, context.value, () =>
    (operation.execute as (context: C, input: unknown) => Promise<Answer>)(context.value as C, input)
  );
  checkAnswer(answer);
  if (!answer.ok) {
    return err(declaredFailure(manifest.errors, operation, answer.error));
  }
  checkOutput(manifest, operation, answer.value);
  return answer;
};

/**
 * The execution path every transport shares: checks that the caller may run the operation, that its
 * organization has enabled every feature the operation `requires`, decodes the input, asks whether the caller
 * has the `access` it states and the meter's `check` when it declares one, prepares the context, runs the
 * middleware and the handler, then checks the result against the catalog, the declared errors, the output
 * schema and the output limit. A refused caller answers `FORBIDDEN`, a missing feature `FEATURE_NOT_ENABLED`, a
 * refused input `INVALID_INPUT` and a refused spend `USAGE_LIMIT_REACHED`; features or an access that cannot be
 * decided answer `UPSTREAM_UNAVAILABLE` or `UPSTREAM_TIMEOUT`. An unexpected error becomes `INTERNAL_ERROR`, reported while telemetry is on, and is never
 * thrown. `call` hands the admitted input and the prepared context to the recording points, which only the
 * Result would otherwise reach.
 */
export const executeOperation = async <E, C, O extends Record<string, OperationShape>>(
  execution: Execution<E, C, O>
): Promise<Answer> => {
  const { manifest, env, principal, authority, call } = execution;
  if (!mayRun(execution)) {
    return err(standardErrors.forbidden.create());
  }
  const answers =
    call?.answers ?? callerAnswers(manifest, { principal, claims: authority?.claims ?? {}, env });
  try {
    const admitted = await admitCall(execution, answers);
    if (!admitted.ok) {
      return admitted;
    }
    return await runOperation(execution, invocationOf(execution, answers, admitted.value));
  } catch (error) {
    // Features or an access that cannot be decided fail the call closed, whoever asked; the question logged why.
    if (error instanceof UnansweredError) {
      return err(error.failure);
    }
    reportUnexpected(error, 'operation', principal.requestId);
    return err(standardErrors.internal.create());
  }
};
