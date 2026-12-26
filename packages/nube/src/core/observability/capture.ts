import { operationScopes, ownName } from '../application/manifest';
import type { InvocationAuthority, OperationName, OperationShape } from '../application/manifest';
import type { ErrorCatalog, Failure } from '../errors/errors';
import type { Result } from '../errors/result';
import type { ExecutionCall } from '../execution/execution';
import { callUsage } from '../execution/metering';
import type { MeterConfig } from '../execution/metering';
import type { Attachment } from '../http/attachment';
import { isAttachmentSchema } from '../http/binary';
import type { Principal } from '../identity/admission';
import type { Credential } from '../identity/principal';
/**
 * Capture: one complete record of every operation call and refusal, built and handed to the project's own
 * `send` as background work, so it always states what the caller received and never changes it.
 */
import { nowMs } from '../internal/clock';
import { sha256Hex } from '../internal/identifiers';
import { delay } from '../internal/wait';
import { timeOrderedUuid } from '../schemas/ids';
import { holdsSecrets, withoutSecrets } from '../schemas/secrets';
import type { CaptureRecord } from './capture-record';
import { activeTraceId, elapsedMicros, logFailure, switchedOn } from './telemetry';
import type { BackgroundContext, TelemetryConfig } from './telemetry';

/** The most entries a `dimensions` callback's answer keeps. */
const MAX_DIMENSIONS = 32;
/** The longest value of one entry a `dimensions` callback's answer keeps. */
const MAX_DIMENSION_LENGTH = 256;

/** What a context is read as unless `defineCapture` names its type. */
// oxlint-disable-next-line typescript/no-explicit-any -- a service reads its own context's fields by name.
export type AnyContext = Record<string, any>;

/** What a `dimensions` callback learns of a call. */
export interface CaptureInvocation<E, C = AnyContext> {
  /** The Worker's bindings. */
  readonly env: E;
  /**
   * The operation's own name, at a former address of its route too, whose record keeps the name of that address; null
   * when a refusal names none.
   */
  readonly operation: OperationName | null;
  /** The transport that admitted the call. */
  readonly surface: CaptureRecord['surface'];
  /** The verified caller; null when the refusal came before it was verified. */
  readonly principal: Principal | null;
  /** What admission verified about the token, without the token. Absent as `Invocation.authority` is. */
  readonly authority?: Omit<InvocationAuthority, 'token'>;
  /** On HTTP and MCP, the request's user agent. What the caller claims. */
  readonly userAgent?: string;
  /** What the handler received, when the call got that far; empty before its context was prepared. */
  readonly context: Partial<C>;
  /** The decoded input, secrets included, for the callback to read ids from; absent for a refused input. */
  readonly input?: unknown;
}
/** What a call is about, in the service's own words: `{ agentId, conversationId }`. */
export type CaptureDimensions = Readonly<Record<string, string | null | undefined>>;
/** What a project's `capture.ts` declares, and what `nube()` takes as `capture`. */
export interface CaptureConfig<E = unknown, C = AnyContext> {
  /**
   * Whether calls are captured, or a function that decides it by the environment.
   *
   * @default true
   */
  enabled?: boolean | ((env: E) => boolean);
  /** Keeps the records of one call, such as `env.CALLS.send(records)` on a Pipelines binding. */
  send: (records: CaptureRecord[], env: E) => Promise<unknown>;
  /**
   * `all` also records each decoded input, checked output and failure data, without what their schemas mark
   * `secret: true`; `none` records the metadata alone.
   *
   * @default 'none'
   */
  payloads?: 'all' | 'none';
  /** What the call is about, as `record.dimensions`. */
  dimensions?: (invocation: CaptureInvocation<E, C>) => CaptureDimensions;
}
/** What a recording point reads of the application. */
interface CaptureApplication<E> {
  name: string;
  version: string;
  origin: string;
  operations: Readonly<Record<string, OperationShape>>;
  errors: ErrorCatalog;
  capture?: CaptureConfig<E>;
  telemetry?: TelemetryConfig;
  meter?: MeterConfig<E>;
}
/** What admission verified about a token, once it has. */
export interface VerifiedCaller {
  /** The scopes the token grants. */
  readonly scopes: readonly string[];
  /** The id of the OAuth client it was issued to, when it names one. */
  readonly clientId?: string;
  /** What it is, when who verified it said so. */
  readonly credential?: Credential;
  /** The token as presented, which only its digest leaves this module as. */
  readonly token?: string;
}
/** One call, or one refusal, as a transport hands it to `recordCapture`. */
export interface CapturedCall {
  /** The operation's name; null when a refusal names none. */
  operation: string | null;
  /** The transport that admitted the call. */
  surface: CaptureRecord['surface'];
  /** The request's id. */
  requestId: string;
  /** The verified caller; null before it was verified. */
  principal: Principal | null;
  /** What admission verified about the token; absent before it did. */
  verified?: VerifiedCaller;
  /** A `performance.now()` reading when the transport began admitting the call. */
  requestStarted: number;
  /** A `performance.now()` reading when execution began; absent for a refusal before it. */
  executionStarted?: number;
  /** What the caller received. */
  result: Result<unknown, Failure>;
  /** What the transport knows of the call beyond this, and what execution left for the record. */
  call?: ExecutionCall;
}

/** The input a record carries. */
const recordedInput = (schema: OperationShape['input'], admitted: ExecutionCall['admitted']): unknown => {
  if (!admitted) {
    return null;
  }
  if (holdsSecrets(schema)) {
    return withoutSecrets(schema, admitted.checked) ?? null;
  }
  if (admitted.decoded === admitted.checked) {
    return admitted.checked;
  }
  try {
    // Decoded values may be class instances: the record states what JSON makes of them.
    // oxlint-disable-next-line unicorn/prefer-structured-clone
    const asJson: unknown = JSON.parse(JSON.stringify(admitted.decoded));
    return asJson;
  } catch {
    return admitted.checked;
  }
};

/** The output a record carries: never an attachment's bytes, and never what its schema marks. */
const recordedOutput = (schema: OperationShape['output'], value: unknown): unknown => {
  if (isAttachmentSchema(schema)) {
    const { contentType, filename, byteLength } = value as Attachment;
    return { contentType, filename, byteLength };
  }
  if (!holdsSecrets(schema)) {
    return value;
  }
  return withoutSecrets(schema, value) ?? null;
};

/** The failure's data a record carries, without what its code's schema marks. */
const recordedFailureData = (errors: ErrorCatalog, failure: Failure): unknown => {
  const schema = Object.values(errors.definitions).find(({ code }) => code === failure.code)?.dataSchema;
  if (!schema || !holdsSecrets(schema)) {
    return failure.data ?? null;
  }
  return withoutSecrets(schema, failure.data) ?? null;
};

/** What the `dimensions` callback names for this call: bounded identifiers, or nothing when it throws. */
const recordedDimensions = <E>(
  application: CaptureApplication<E>,
  env: E,
  captured: CapturedCall
): Record<string, string> => {
  const dimensions = application.capture?.dimensions;
  if (!dimensions) {
    return {};
  }
  try {
    const { operation, surface, principal, verified, call } = captured;
    const named = dimensions({
      env,
      operation: operation && ownName(operation, declaredOperation(application, operation)),
      surface,
      principal,
      ...(verified?.clientId
        ? {
            authority: {
              surface,
              scopes: verified.scopes,
              clientId: verified.clientId,
              ...(verified.credential ? { credential: verified.credential } : {}),
            },
          }
        : {}),
      ...(call?.userAgent ? { userAgent: call.userAgent } : {}),
      context: (call?.context ?? {}) as AnyContext,
      ...(call?.admitted ? { input: call.admitted.decoded } : {}),
    });
    const kept = Object.fromEntries(
      Object.entries(named)
        .filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== '')
        .slice(0, MAX_DIMENSIONS)
        .map(([name, value]) => [name, value.slice(0, MAX_DIMENSION_LENGTH)])
    );
    return kept;
  } catch (error) {
    logFailure('nube.capture.dimensions_failed', { requestId: captured.requestId }, error);
    return {};
  }
};

/** What is read of the clock and the active trace as a call answers, on the transport's own turn. */
interface CallMoment {
  occurredAt: number;
  startedAt: number;
  durationMicros: number;
  admissionMicros: number;
  traceId: string | null;
}

/**
 * The usage events of a call that ran, as the meter sends them, so the store can be checked against what the
 * billing provider counted; none for a refusal before execution.
 */
const recordedUsage = <E>(
  application: CaptureApplication<E>,
  captured: CapturedCall
): CaptureRecord['usage'] => {
  const { operation, principal, result, call, executionStarted } = captured;
  if (!application.meter || operation === null || principal === null || executionStarted === undefined) {
    return [];
  }
  const events = callUsage(application, { operation, principal, result, ...(call ? { call } : {}) });
  const usage = events.map(({ id, type, data }) => ({
    id,
    feature: type,
    value: data.value,
    properties: data.properties ? { ...data.properties } : null,
  }));
  return usage;
};

/** The operation a call ran, as its application declares it, or undefined for a refusal that names none. */
const declaredOperation = <E>(
  application: CaptureApplication<E>,
  operation: string | null
): OperationShape | undefined => {
  const declared = operation !== null && Object.hasOwn(application.operations, operation);
  return declared ? application.operations[operation] : undefined;
};

/** What a record states of the operation it is about, on the surface that served it. */
const recordedOperation = (declared: OperationShape | undefined, surface: CapturedCall['surface']) => {
  const http = surface === 'http' ? declared?.http : undefined;
  const tool = surface === 'mcp' ? declared?.mcp : undefined;
  return {
    effect: declared?.effect ?? null,
    scopes: declared ? [...operationScopes(declared)] : [],
    httpMethod: http?.method ?? null,
    httpPath: http?.path ?? null,
    mcpTool: tool?.name ?? null,
  };
};

/** What a record states of the caller: nothing of a token but its digest. */
const recordedCaller = async ({ principal, verified, call }: CapturedCall) => ({
  organizationId: principal?.organizationId ?? null,
  actorId: principal?.actorId ?? null,
  actorKind: principal?.actorKind ?? null,
  clientId: verified?.clientId ?? null,
  grantedScopes: verified ? [...verified.scopes] : null,
  userAgent: call?.userAgent ?? null,
  tokenSha256: verified?.token ? await sha256Hex(verified.token) : null,
});

/** The contents of a call, when the project captures them: what it read, and what it answered. */
const recordedPayloads = (
  errors: ErrorCatalog,
  declared: OperationShape | undefined,
  { result, call }: CapturedCall
) => {
  const input = declared ? recordedInput(declared.input, call?.admitted) : null;
  if (!result.ok) {
    const failureData = recordedFailureData(errors, result.error);
    return { input, output: null, failureData };
  }
  const output = declared ? recordedOutput(declared.output, result.value) : null;
  return { input, output, failureData: null };
};

/** The record of one call, as background work. */
const buildRecord = async <E>(
  application: CaptureApplication<E>,
  env: E,
  captured: CapturedCall,
  moment: CallMoment
): Promise<CaptureRecord> => {
  const { operation, surface, result } = captured;
  const declared = declaredOperation(application, operation);
  const record: CaptureRecord = {
    id: timeOrderedUuid(),
    service: application.name,
    version: application.version,
    operation,
    surface,
    requestId: captured.requestId,
    ...moment,
    outcome: result.ok ? 'success' : 'failure',
    errorCode: result.ok ? null : result.error.code,
    stage: captured.executionStarted === undefined ? 'admission' : 'execution',
    ...recordedOperation(declared, surface),
    ...(await recordedCaller(captured)),
    dimensions: recordedDimensions(application, env, captured),
    usage: recordedUsage(application, captured),
    ...(application.capture?.payloads === 'all'
      ? recordedPayloads(application.errors, declared, captured)
      : { input: null, output: null, failureData: null }),
  };
  return record;
};

/** Captures one call as background work: it never throws and never delays or changes the response. */
export const recordCapture = <E>(
  application: CaptureApplication<E>,
  env: E,
  background: BackgroundContext | undefined,
  captured: CapturedCall
): void => {
  const { capture } = application;
  if (!(capture && background)) {
    return;
  }
  try {
    if (!switchedOn(capture.enabled, env, 'nube.capture.switch_failed')) {
      return;
    }
    const occurredAt = nowMs();
    const admissionMicros = elapsedMicros(captured.requestStarted, captured.executionStarted);
    const executionMicros =
      captured.executionStarted === undefined ? 0 : elapsedMicros(captured.executionStarted);
    const moment: CallMoment = {
      occurredAt,
      startedAt: Math.max(0, Math.round(occurredAt - (admissionMicros + executionMicros) / 1000)),
      durationMicros: captured.executionStarted === undefined ? admissionMicros : executionMicros,
      admissionMicros,
      traceId: activeTraceId(application.telemetry),
    };
    const delivery = async () => {
      try {
        // A timer, not a microtask: a microtask would run before the response is built, and this one holds the
        // encoding of a whole input and output.
        await delay(0);
        const record = await buildRecord(application, env, captured, moment);
        await capture.send([record], env);
      } catch (error) {
        logFailure('nube.capture.delivery_failed', { requestId: captured.requestId }, error);
      }
    };
    background.waitUntil(delivery());
  } catch (error) {
    logFailure('nube.capture.delivery_failed', { requestId: captured.requestId }, error);
  }
};
