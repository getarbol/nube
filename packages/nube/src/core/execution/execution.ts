/** The one execution path every transport calls. */
import {
  ADMISSION_CODES,
  BODY_CODES,
  operationMatchesScopes,
  operationOutputLimit,
  STANDARD_CODES,
} from '../application/manifest';
import type { AppManifest, InvocationAuthority, OperationShape } from '../application/manifest';
import { INTEGRATION_ERRORS, MAX_FIELD_ISSUES, standardErrors } from '../errors/errors';
import type { ErrorCatalog, Failure } from '../errors/errors';
import { errorThrownWith } from '../errors/operation-error';
import { err, ok } from '../errors/result';
import type { Result } from '../errors/result';
import { attachmentProblem, isAttachmentSchema } from '../http/binary';
import type { BinaryBody } from '../http/binary';
import { forbiddenFor, forbiddenWithout } from '../identity/admission';
import type { Principal } from '../identity/admission';
import { createAuth } from '../identity/auth';
import { takesCredential } from '../identity/principal';
import { matchesScopes } from '../identity/scopes';
import { isRecord, refuseMistake } from '../internal/checks';
import { logFailed, logUnexpected } from '../observability/telemetry';
import type { BackgroundContext } from '../observability/telemetry';
import { askedScopes } from '../schemas/expand';
import { declaredPointers, refuseMismatch } from '../schemas/issues';
import { pointerSegments } from '../schemas/json-schema';
import { saysUrl } from '../schemas/pagination';
import { writeAnswer } from '../schemas/typebox';
import { admitInput } from '../schemas/validation';
import { awaitedAccess } from './access-answers';
import { createAccess, hasAccess } from './access-check';
import type { AccessCheck } from './access-check';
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

/** The answers about a caller, asked of `features.ts` and `policy.ts` on the first question. */
export const callerAnswers = <E, C, O extends Record<string, OperationShape>>(
  manifest: AppManifest<E, C, O>,
  caller: AskingCaller<E>,
): CallerAnswers => {
  const features = featureAccess(manifest.features, caller);
  const access = createAccess(manifest.policy, caller);
  return { features, access };
};

/**
 * What a transport knows of one call beyond its principal and token, and where execution leaves what the
 * recording points read once the call has answered.
 */
export interface ExecutionCall {
  /** On HTTP and MCP, the request's user agent: `Invocation.userAgent`. */
  readonly userAgent?: string;
  /** On HTTP, the path the request asked, which a page that says its `url` answers. */
  readonly path?: string;
  /** The task the call runs as, which only the task store sets: `Invocation.taskId`. */
  readonly taskId?: string;
  /** Where the handler sends events, for a caller that asked for them: `Invocation.events`. */
  readonly events?: EventSink;
  /**
   * What the request's caller has, which the transport creates once per request so every call and listing of
   * it shares one answer. Execution creates its own when none is given.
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

/**
 * Whether the caller may run the operation: its actor kind, its scopes and, with conditional scopes, an
 * authority.
 */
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

/** The scopes the caller does not hold for what its input asks to expand. */
const scopesToExpand = (
  { operation, authority }: { operation: OperationShape; authority?: InvocationAuthority | undefined },
  input: unknown,
): string[] =>
  askedScopes(operation.input, input).filter((scope) => !matchesScopes([scope], authority?.scopes ?? []));

/**
 * The input a call runs with, or why it may not run: a missing feature, a refused input, a related object the
 * caller may not read, a resource out of reach or no units left. An owner codec that fails is the server's
 * error.
 */
const admitCall = async <E, C, O extends Record<string, OperationShape>>(
  execution: Execution<E, C, O>,
  { features, access }: CallerAnswers,
): Promise<Answer> => {
  const { manifest, operation, call } = execution;
  // Asked before the input is read; `resolve` runs only for an operation that requires a feature.
  const missing = operation.requires?.length ? await features.missing(operation.requires) : [];
  if (missing.length > 0) {
    return err(standardErrors.featureNotEnabled.create({ features: [...missing] }));
  }
  const admitted = admitInput(operation.input, execution.input);
  if (!admitted.ok) {
    return err(standardErrors.invalidInput.create(admitted.error.data));
  }
  if (call) {
    call.admitted = { checked: admitted.checked, decoded: admitted.value };
  }
  const unread = scopesToExpand(execution, admitted.value);
  if (unread.length > 0) {
    return err(forbiddenWithout(unread));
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
    ...(authority.credential ? { credential: authority.credential } : {}),
    ...(authority.token ? { token: authority.token } : {}),
  });
  return trusted;
};

/** What the operation's context, middleware and handler receive of the call. */
const createInvocation = <E, C, O extends Record<string, OperationShape>>(
  execution: Execution<E, C, O>,
  { features, access }: CallerAnswers,
  input: unknown,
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

/** A call's operation, and the name a mistake in it is told by. */
interface Called {
  readonly name: string;
  readonly operation: OperationShape;
}

/**
 * A failure the call may answer: one of the catalog and, when the operation declares its failures, a declared
 * or standard one.
 */
const declaredFailure = (errors: ErrorCatalog, { name, operation }: Called, answered: Failure): Failure => {
  const failure = errors.validate(answered);
  const { code } = failure;
  refuseMistake(
    ADMISSION_CODES.has(code) || (BODY_CODES.has(code) && operation.http?.body !== 'bytes'),
    `Operation "${name}" answered ${code}, which only Nube answers, before an operation runs. Answer an error of errors.ts.`,
  );
  refuseMistake(
    operation.errors && !STANDARD_CODES.has(code) && !operation.errors.includes(code),
    `Operation "${name}" answered ${code}, which its errors do not list. Write errors: ['${code}'], beside the others it answers.`,
  );
  return failure;
};

/** Runs each middleware, whose `next` runs the following one at most once, and then the handler. */
const runChain = async (
  chain: readonly ((context: never, next: () => Promise<Answer>) => Promise<Answer>)[],
  context: unknown,
  handler: () => Promise<Answer>,
): Promise<Answer> => {
  let latest = -1;
  const runFrom = async (index: number): Promise<Answer> => {
    refuseMistake(index <= latest, 'A middleware called next twice: what it wraps runs once.');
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
const checkAnswer = (name: string, answer: Answer): void => {
  refuseMistake(
    !answer ||
      typeof answer.ok !== 'boolean' ||
      !Object.hasOwn(answer, 'ok') ||
      Object.keys(answer).length !== 2 ||
      !Object.hasOwn(answer, answer.ok ? 'value' : 'error'),
    `Operation "${name}" answered neither ok(value) nor err(failure).`,
  );
};

/** Refuses an output its operation's schema or limit does not admit. */
const checkOutput = ({ name, operation }: Called, output: unknown, maxOutputBytes: number): void => {
  if (isAttachmentSchema(operation.output)) {
    const problem = attachmentProblem(output, maxOutputBytes);
    refuseMistake(problem, `Operation "${name}": ${problem}`);
    return;
  }
  refuseMismatch(`Operation "${name}" answered what its output does not declare`, operation.output, output);
  const { byteLength } = new TextEncoder().encode(JSON.stringify(output));
  refuseMistake(
    byteLength > maxOutputBytes,
    `Operation "${name}" answered ${byteLength} bytes, over its limit of ${maxOutputBytes}. Answer a page of it, or raise its maxOutputBytes.`,
  );
};

/** A page that says its `url`, with the path of the request, unless the handler wrote another. */
const withUrl = (schema: OperationShape['output'], output: unknown, path: string | undefined): unknown => {
  if (path === undefined || !isRecord(output) || !saysUrl(schema)) {
    return output;
  }
  const { object, url = path, ...page } = output;
  return { object, url, ...page };
};

/** Prepares the context, runs the middleware and the handler, and checks what they answer. */
const runOperation = async <E, C, O extends Record<string, OperationShape>>(
  execution: Execution<E, C, O>,
  answers: CallerAnswers,
  admitted: unknown,
): Promise<Answer> => {
  const { manifest, operation, call } = execution;
  const { access, refuseUnawaited } = awaitedAccess(answers.access);
  const invocation = createInvocation(execution, { ...answers, access }, admitted);
  const called: Called = { name: operationName(manifest.operations, operation), operation };
  // Read before any project code runs, which could put another value in its place that no schema checked.
  const { input } = invocation;
  const context = operation.pipeline
    ? await operation.pipeline.context(invocation as never)
    : await manifest.context(invocation);
  if (!context.ok) {
    return err(declaredFailure(manifest.errors, called, context.error));
  }
  if (call) {
    call.context = context.value;
  }
  const chain = operation.pipeline?.middleware ?? manifest.middleware ?? [];
  const answer = await runChain(chain, context.value, () =>
    (operation.execute as (context: C, input: unknown) => Promise<Answer>)(context.value as C, input),
  );
  checkAnswer(called.name, answer);
  if (!answer.ok) {
    return err(declaredFailure(manifest.errors, called, answer.error));
  }
  refuseUnawaited();
  const { json, issues } = writeAnswer(operation.output, answer.value);
  if (issues.length > 0) {
    return err(standardErrors.RECORD_INCOMPLETE.create({ issues: issues.slice(0, MAX_FIELD_ISSUES) }));
  }
  const output = withUrl(operation.output, json, call?.path);
  checkOutput(called, output, operationOutputLimit(manifest, operation));
  return ok(output);
};

/**
 * The declared fields a failure asks to correct, whichever code carries them: names, never a value. Those
 * that a guide misses in an answer are the guide's own names, which the input does not declare.
 */
const fieldsToCorrect = ({ input }: OperationShape, failure: Failure): string[] => {
  const { issues } = failure.data as { issues?: readonly { path?: unknown; code?: unknown }[] };
  const asked = Array.isArray(issues) ? issues : [];
  const isOfGuide =
    failure.code === INTEGRATION_ERRORS.RECORD_INCOMPLETE.code &&
    // A handler that throws the error itself writes its own paths.
    errorThrownWith(failure)?.name !== 'OperationError';
  const pointers = asked.flatMap(({ path, code }) =>
    isOfGuide && code === 'MISSING'
      ? [String(path).replaceAll(/\/\d+(?=\/|$)/gv, '/*')]
      : declaredPointers(input, [pointerSegments(String(path ?? ''))]),
  );
  return [...new Set(pointers)];
};

/** Logs the failure a call answers, and gives it back. */
const answerFailure = <E, C, O extends Record<string, OperationShape>>(
  { manifest, operation, principal, authority }: Execution<E, C, O>,
  failure: Failure,
): Answer => {
  const fields = fieldsToCorrect(operation, failure);
  const call = {
    operation: operationName(manifest.operations, operation),
    surface: authority?.surface,
    requestId: principal.requestId,
    errorCode: failure.code,
    httpStatus: manifest.errors.status(failure.code),
    ...(fields.length > 0 ? { fields } : {}),
  };
  logFailed(call, errorThrownWith(failure));
  return err(failure);
};

/**
 * The path every call takes: scopes, features, input, access and meter, then the context, the middleware and
 * the handler, then the check of the answer. It never throws: an unexpected error is `INTERNAL_ERROR`, and
 * the log explains it.
 */
export const executeOperation = async <E, C, O extends Record<string, OperationShape>>(
  execution: Execution<E, C, O>,
): Promise<Answer> => {
  const { manifest, env, principal, authority, call } = execution;
  if (!takesCredential(execution.operation, authority)) {
    return answerFailure(execution, forbiddenFor('credential'));
  }
  if (!mayRun(execution)) {
    return answerFailure(execution, standardErrors.forbidden.create());
  }
  const answers =
    call?.answers ?? callerAnswers(manifest, { principal, claims: authority?.claims ?? {}, env });
  try {
    const admitted = await admitCall(execution, answers);
    const answer = admitted.ok ? await runOperation(execution, answers, admitted.value) : admitted;
    return answer.ok ? answer : answerFailure(execution, answer.error);
  } catch (error) {
    // Features or an access that cannot be decided fail the call closed, whoever asked; the question logged why.
    if (error instanceof UnansweredError) {
      return err(error.failure);
    }
    const operation = operationName(manifest.operations, execution.operation);
    logUnexpected(error, { surface: 'operation', operation, requestId: principal.requestId });
    return err(standardErrors.internal.create());
  }
};
