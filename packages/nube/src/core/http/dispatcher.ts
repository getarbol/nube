/**
 * The native HTTP handler: one `fetch` function that serves an application's operations, its discovery
 * documents, its liveness check, its transports (MCP) and its plain routes. Every operation call goes
 * through the same admission: the token, then the rate limit, then the bounded body, then the shared
 * execution path.
 */
import {
  DEFAULT_MAX_BODY_BYTES,
  operationMatchesScopes,
  operationOutputLimit,
  declaredScopes,
  operationScopes,
  ownName,
} from '../application/manifest';
import type {
  AppManifest,
  InvocationAuthority,
  McpConfiguration,
  OperationShape,
} from '../application/manifest';
import { createDiscovery, METADATA_PATH } from '../documents/discovery';
import type { DiscoveryOptions } from '../documents/discovery';
import { answeredData, correctsFields, standardErrors } from '../errors/errors';
import type { ErrorDefinition, Failure } from '../errors/errors';
import { err } from '../errors/result';
import type { Result } from '../errors/result';
import { acceptsEvents, answerWithEvents } from '../execution/events';
import type { EventSink } from '../execution/events';
import { callerAnswers, executeOperation } from '../execution/execution';
import type { CallerAnswers, ExecutionCall } from '../execution/execution';
import type { FeatureAccess } from '../execution/features';
import { recordMeter } from '../execution/metering';
import { taskAccess, taskView } from '../execution/tasks';
import type { TaskAccess } from '../execution/tasks';
import { isJwtShaped } from '../identity/access-tokens';
import {
  createTokenAuthorization,
  forbiddenFor,
  isIssuerToken,
  refusalReason,
  presentedToken,
} from '../identity/admission';
import type {
  AdmissionRequirement,
  TokenPrincipal,
  Principal,
  TokenResolutionContext,
} from '../identity/admission';
import { createAdmittedCallers } from '../identity/admitted-callers';
import type { KnownCaller } from '../identity/admitted-callers';
import { httpsIdentifier } from '../identity/oauth';
import { takesCredential } from '../identity/principal';
import type { Admitted, Claims } from '../identity/principal';
import { callerAddress, createRefusedKeys } from '../identity/refused-keys';
import type { Limiter } from '../identity/refused-keys';
import { isHttpsOrigin, refuse } from '../internal/checks';
import { sha256Hex } from '../internal/identifiers';
import { observeRequest, outcomeOf } from '../observability/calls';
import { recordCapture } from '../observability/capture';
import type { VerifiedCaller } from '../observability/capture';
import { inSpan, logAdmission, reportUnexpected } from '../observability/telemetry';
import type { BackgroundContext } from '../observability/telemetry';
import { timeOrderedUuid } from '../schemas/ids';
import type { Attachment } from './attachment';
import { attachmentResponse, binaryBody } from './binary';
import { compileCors } from './cors';
import type { CorsOptions } from './cors';
import { operationInput, refusedBody } from './input';
import type { ServedRoute } from './input';
import { mediaType } from './json';
import { pinnedOrigin, publicOrigin } from './origin';
import { createHttpRouteResolver, withoutTrailingSlash } from './paths';
import type { HttpRouteMatch } from './paths';
import { problem } from './problems';
import { queryFields } from './query';
import { readBodyText } from './read-body';
import type { HttpBodyFailureReason } from './read-body';
import { composition, httpTransports, nativePaths, ownsPrefix, VERSIONED_PATH } from './routes';
import type { NativePaths } from './routes';

/** What a transport receives for one admitted request. */
export interface TransportContext {
  /**
   * The admitted request, rebuilt around the body admission read within the transport's limit, so the
   * transport can read it again.
   */
  request: Request;
  /** The request id echoed in `x-request-id`; use it to correlate diagnostics. */
  requestId: string;
  /** The verified caller: its actor, actor kind, organization, granted scopes and, when known, its client. */
  authenticated: TokenPrincipal;
  /**
   * The application the transport serves: its name, title, version, icon and MCP configuration, and as its
   * `origin` the public origin this request reached, such as one Worker Preview's URL.
   */
  application: Pick<
    AppManifest<unknown, unknown, Record<string, OperationShape>>,
    'name' | 'title' | 'version' | 'origin' | 'icon'
  > & {
    /** The MCP server's instructions, guides and skills, when the application has any. */
    mcp?: McpConfiguration<never>;
  };
  /** A binding of the Worker by the name the application's configuration gives it. */
  binding: (name: string) => unknown;
  /** The operations the transport may run, as `[name, operation]` pairs; `invoke` refuses any other. */
  operations: readonly [string, OperationShape][];
  /** Returns the application's OpenAPI document, the one its `/openapi.json` serves. */
  contract: () => Record<string, unknown>;
  /** The application's OpenAPI document as the JSON or YAML text `/openapi.json` or `/openapi.yaml` serves. */
  contractText: (format: 'json' | 'yaml') => string;
  /**
   * The public URL of one of the application's own paths, such as `/openapi.json`, below its base path, at
   * the origin this request reached.
   */
  url: (path: string) => string;
  /**
   * Runs one of `operations` through the shared execution path as the verified caller and answers its Result:
   * an operation not among them fails with `NOT_FOUND`, and one whose scopes the caller lacks, or whose
   * `credentials` do not admit it, with `FORBIDDEN`.
   */
  invoke: (name: string, operation: OperationShape, input: unknown) => Promise<Result<unknown, Failure>>;
  /**
   * Admits the requests this HTTP request carries beyond its first, such as the rest of a JSON-RPC batch,
   * each against the caller's rate limit, before any of them runs.
   */
  admitCarried: (requests: number) => Promise<Response | undefined>;
  /**
   * Records a refusal the transport answers itself, such as a call to a tool the caller cannot see, as
   * admission records the refusals HTTP answers: its code, and the operation when it names one.
   */
  refused: (failure: Failure, operation?: string) => void;
  /** The request body the transport received, as text; admission read it within the transport's limit. */
  body: string;
  /** The body limit HTTP applies to an operation; a transport holds each invocation to it. */
  bodyLimit: (operation: OperationShape) => number;
  /** The caller's tasks, which an operation that declares `task` may answer; absent without a task store. */
  tasks?: TaskAccess;
  /**
   * The features the caller's organization has enabled, resolved once per request on first use and shared
   * with every `invoke` of it: MCP lists only the tools whose `requires` are all enabled.
   */
  features: FeatureAccess;
}
/** A protocol served at one path beside the operations, such as MCP. */
export interface HttpTransport {
  /** The protocol the transport speaks, whatever its path. */
  protocol?: 'mcp';
  /** The exact path the transport answers, such as `/mcp`; it stays absolute under a base path. */
  path: string;
  /** The scope a caller needs to use the transport, given the application's namespace. */
  scope: (namespace: string) => string | false;
  /**
   * The largest body the transport admits, given the operations the caller may run and the application's
   * limit. Omit it to keep the application's limit; a transport that raises it must enforce `bodyLimit` per
   * invocation.
   */
  maxBodyBytes?: (operations: readonly [string, OperationShape][], fallback: number) => number;
  /** Answers one request at `path`, after its token, rate limit and body have been admitted. */
  handle: (context: TransportContext) => Promise<Response>;
}
/** What a plain route receives besides the request. */
export interface RouteContext {
  /** The request id echoed in `x-request-id`; use it to correlate diagnostics. */
  requestId: string;
  /** The value of each `{name}` segment of the route's path, decoded: what the caller wrote, not yet trusted. */
  params: Readonly<Record<string, string>>;
  /**
   * Answers a failure of the application's catalog as the problem, with its status, this request's id and
   * the given headers. A failure outside the catalog throws a TypeError, answered as `INTERNAL_ERROR`.
   */
  fail: (failure: Failure, headers?: ResponseInit['headers']) => Response;
  /** Keeps work running after the response, through the runtime's `waitUntil`. Best effort, never durable. */
  waitUntil: (promise: Promise<unknown>) => void;
}
/**
 * A plain HTTP route outside token admission, for callers that cannot present a bearer token.
 * The handler owns authentication completely: it must verify a signature or token before it treats the
 * request as data. Plain routes share the request id and response headers (`x-request-id`,
 * `x-content-type-options: nosniff`, `server-timing`, and `cache-control: private, no-store` unless the route
 * sets its own); they never receive a principal and are absent from OpenAPI.
 */
export type HttpRoute<E> = (request: Request, env: E, context: RouteContext) => Promise<Response>;
/** What `annotate` learns of one operation call: constant names and ids, never input or output. */
export interface AnnotatedCall {
  /** The operation's name. */
  operation: string;
  /** The request's id. */
  requestId: string;
  /** The transport that admitted the call. */
  surface: 'http' | 'mcp';
  /** The verified caller's organization. */
  organizationId: string;
  /** What the call is, as a span names it: `POST /api/v1/notes/{noteId}`, or `tools/call <tool>` over MCP. */
  name: string;
  /** Set once the call has answered. */
  outcome?:
    | {
        /** Whether it answered its output. */
        ok: true;
      }
    | {
        /** Whether it answered its output. */
        ok: false;
        /** The code of the error it answered, `NOTE_NOT_FOUND`. */
        code: string;
        /** The HTTP status of that error, over MCP too. */
        status: number;
      };
  /** How long it ran, set with its outcome. */
  durationMs?: number;
}
/** How the HTTP handler composes the application with the rest of a Worker. */
export interface HttpOptions<E = unknown> extends DiscoveryOptions {
  /** The exact HTTPS origins the handler answers, such as `https://notes.example.com`. */
  origins?: readonly string[];
  /** Browser origins allowed to read HTTP operations. Separate from the Worker host allowlist. */
  cors?: CorsOptions;
  /**
   * Called before each operation runs, and again with its outcome, for a host that traces on its own. A Worker of
   * `createWorker` names its spans without it.
   */
  annotate?: (call: AnnotatedCall) => void;
  /** Protocol transports served beside the operations, such as `mcp()`. */
  transports?: readonly HttpTransport[];
  /** Plain routes by path: absolute paths of unreserved characters, whose `{name}` segments take any value. */
  routes?: Readonly<Record<string, HttpRoute<E>>>;
  /**
   * The path the operations and the native documents (the index, `/openapi.json` and, by default,
   * `/health`) are served below, such as `/api`; transports and plain routes keep their absolute paths.
   */
  basePath?: string;
  /**
   * The absolute path of the liveness check, which answers a GET without a token with
   * `{ status: 'ok', service, version }` and probes no dependency; `/health` below the base path by default.
   */
  healthPath?: string;
  /**
   * The audiences, besides `<request origin><basePath>`, that an access token may carry on an HTTP operation, such
   * as a proxy's address: HTTPS URLs without credentials or a fragment. MCP calls keep their own audience.
   */
  audiences?: readonly string[];
  /**
   * Answers a request nothing else claims, in place of `NOT_FOUND`. It never receives a path the handler
   * reserves: one below the base path, under `/.well-known` or `/v<n>`, or below a transport's path.
   */
  fallback?: HttpRoute<E>;
  /**
   * Answers a WebSocket upgrade (`Upgrade: websocket`) on an admitted origin before any route, or `null` to
   * route it as usual; a project's `upgrades/` modules use it. Each handler verifies its own ticket.
   */
  upgrade?: (request: Request, env: E) => Response | Promise<Response> | null;
}

/**
 * What only a test may change about admission, which `@arbol-ai/nube/testing` passes and no public handler
 * accepts: `verify` stands in for the issuer's signature check.
 */
export interface TestAdmission {
  verify?: (token: string) => Promise<Claims | null>;
}

/** How a refusal before execution is answered: the scopes to ask for, a detail and extra headers. */
interface Refusal {
  scopes?: readonly string[];
  detail?: string;
  headers?: HeadersInit;
}

/** The admitted caller of one request, as every call it makes runs. */
interface AdmittedCaller {
  authenticated: Admitted;
  actor: Principal;
  /** What execution checks and the handler reads of a token that names its client. */
  authority: InvocationAuthority | undefined;
  /** One answer per question about the caller, shared by every call the request makes. */
  answers: CallerAnswers;
  tasks: TaskAccess | undefined;
}

/** One operation a request runs: a transport may run several. */
interface Invoked {
  name: string;
  op: OperationShape;
  input: unknown;
  /** The transport that names the operation, absent for a REST route. */
  transport?: HttpTransport;
  events?: EventSink;
}

/** The authority of an admitted caller, or undefined when its token names no client. */
const authorityOf = (
  admitted: Admitted,
  surface: InvocationAuthority['surface'],
  token: string | undefined
): InvocationAuthority | undefined => {
  const { clientId, credential, scopes, claims } = admitted;
  if (!clientId) {
    return undefined;
  }
  // Only a token the issuer signed is one another service can verify again.
  const accessToken = isIssuerToken(admitted) ? token : undefined;
  const authority: InvocationAuthority = {
    surface,
    scopes,
    clientId,
    ...(credential ? { credential } : {}),
    ...(claims ? { claims } : {}),
    ...(accessToken ? { token: accessToken } : {}),
  };
  return authority;
};

/** What capture states of an admitted caller. */
const verifiedCaller = (
  { scopes, clientId, credential }: Admitted,
  token: string | undefined
): VerifiedCaller => ({
  scopes,
  ...(clientId ? { clientId } : {}),
  ...(credential ? { credential } : {}),
  ...(token ? { token } : {}),
});

/** The failure of a body that could not be read: over its limit, not text, or broken off by its sender. */
const unreadBody = (reason: HttpBodyFailureReason): Failure => {
  if (reason === 'too_large') {
    return standardErrors.tooLarge.create();
  }
  return refusedBody(reason === 'invalid_utf8' ? 'must be UTF-8 text' : 'must arrive whole');
};

/** The name of an operation's span when a transport calls it as a tool. */
const toolSpan = (name: string, op: OperationShape | undefined): string =>
  `tools/call ${op?.mcp?.name ?? name}`;

/** The name of a call's span: its route template, or the tool a transport calls. */
const spanName = ({ transport, name, op }: Invoked, basePath: string): string =>
  transport || !op.http ? toolSpan(name, op) : `${op.http.method} ${basePath}${op.http.path}`;

/** Serves an application over HTTP as one function, `(request, env, background?) => Promise<Response>`. */
export const createHttpHandler = <E, C, O extends Record<string, OperationShape>>(
  /** What `.build()` answered. */
  manifest: AppManifest<E, C, O>,
  /** The origins it answers and what it serves beside the operations. */
  options: HttpOptions<E> = {}
) => createRequestDispatcher(manifest, options);

/** Refuses origins that are not exact HTTPS origins, and audiences that are not HTTPS identifiers. */
const checkOptions = <E>(options: HttpOptions<E>): void => {
  refuse(
    options.origins && (!options.origins.length || !options.origins.every(isHttpsOrigin)),
    'HTTP origins must be exact HTTPS origins.'
  );
  refuse(
    options.audiences &&
      (!Array.isArray(options.audiences) ||
        options.audiences.some(
          (audience) => typeof audience !== 'string' || !httpsIdentifier(audience, false)
        )),
    'HTTP audiences must be HTTPS URLs without credentials or a fragment.'
  );
};

/** What a developer does next about an admission refusal. */
const admissionDetail = (code: string, request: Request, scopes: readonly string[] | undefined) => {
  if (code === 'UNAUTHORIZED') {
    if (request.headers.has('authorization')) {
      return 'The access token was refused: it is expired, malformed, or issued by another issuer or for another API.';
    }
    return 'Send an access token in the Authorization header: `Authorization: Bearer <token>`.';
  }
  if (code === 'FORBIDDEN' && scopes?.length) {
    return `The access token lacks the scope this operation requires: ${scopes.join(', ')}.`;
  }
  return undefined;
};

/** Answers failures as RFC 9457 problems with their status, `Retry-After` and challenge. */
const createProblems = <E, C, O extends Record<string, OperationShape>>(
  manifest: AppManifest<E, C, O>,
  paths: NativePaths<E>
) => {
  const body = problemBody(manifest);
  const pinned = pinnedOrigin(manifest);
  /**
   * The protected-resource metadata a challenge points at, at the Worker's origin, or null when
   * there is none to point at.
   */
  const metadataUrl = (context: TokenResolutionContext<E>): string | null => {
    const configured = manifest.tokens.resourceMetadataUrl;
    if (typeof configured === 'function') {
      return configured(context);
    }
    if (configured !== undefined) {
      return configured;
    }
    const custom = manifest.tokens.resources !== undefined;
    if (custom && paths.resources.size === 0) {
      return null;
    }
    // A REST client is sent to the REST API's own resource, whose tokens its operations admit.
    const origin = publicOrigin(new URL(context.request.url), pinned);
    if (context.surface === 'http' && paths.restMetadata !== null && !custom) {
      return `${origin}${paths.restMetadata}`;
    }
    return `${origin}${METADATA_PATH}`;
  };

  /** The `WWW-Authenticate` a 401 or 403 carries, unless the policy or the caller already set one. */
  const challenge = (
    error: Failure,
    status: number,
    context: TokenResolutionContext<E>,
    scopes: readonly string[] | undefined
  ): string | undefined => {
    const policyChallenge = manifest.tokens.challenge?.(error, context);
    if (policyChallenge) {
      return policyChallenge;
    }
    const metadata = metadataUrl(context);
    // A client asks for what a challenge names and nothing else, so it names the issuer's own scopes too.
    const asked = [...(scopes ?? []), ...(manifest.tokens.issuerScopes ?? [])].join(' ');
    if (status === 403 && scopes?.length) {
      const metadataPart = metadata === null ? '' : `, resource_metadata="${metadata}"`;
      return `Bearer error="insufficient_scope", scope="${asked}"${metadataPart}`;
    }
    if (status !== 401) {
      return undefined;
    }
    const parts = [
      ...(context.request.headers.has('authorization') ? ['error="invalid_token"'] : []),
      ...(metadata === null ? [] : [`resource_metadata="${metadata}"`]),
      ...(asked ? [`scope="${asked}"`] : []),
    ];
    return parts.length ? `Bearer ${parts.join(', ')}` : 'Bearer';
  };

  /** The failure's problem response, with a detail of this occurrence. */
  const failure = (
    refusedWith: Failure,
    requestId: string,
    context: TokenResolutionContext<E>,
    { scopes, detail, headers: supplied }: Refusal = {}
  ): Response => {
    const error = manifest.errors.validate(refusedWith);
    const status = manifest.errors.status(error.code);
    const headers = new Headers(supplied);
    headers.set('content-type', 'application/problem+json');
    headers.set('content-language', 'en');
    headers.set('cache-control', 'private, no-store');
    headers.set('x-content-type-options', 'nosniff');
    headers.set('x-request-id', requestId);
    if ((status === 401 || status === 403) && !headers.has('www-authenticate')) {
      const challengeHeader = challenge(error, status, context, scopes);
      if (challengeHeader) {
        headers.set('www-authenticate', challengeHeader);
      }
    }
    const retry = manifest.errors.retryAfter(error.code);
    if (retry) {
      const seconds = error.code === 'RATE_LIMITED' ? (manifest.rateLimit?.retryAfter ?? retry) : retry;
      headers.set('retry-after', String(seconds));
    }
    return Response.json(body(error, requestId, detail), { status, headers });
  };

  return { failure, body };
};

/** The names of the data an error's answer carries. */
const dataFields = (definition: ErrorDefinition): string[] | undefined => {
  const answered = answeredData(definition);
  return answered && Object.keys(answered.properties);
};

/** The RFC 9457 problem of a catalog failure, as a response or an event carries it. */
const problemBody =
  <E, C, O extends Record<string, OperationShape>>(
    manifest: AppManifest<E, C, O>,
    definitions = new Map<string, ErrorDefinition>(
      Object.values(manifest.errors.definitions).map((definition) => [definition.code, definition])
    )
  ) =>
  (refusedWith: Failure, requestId: string, detail?: string) => {
    const error = manifest.errors.validate(refusedWith);
    const definition = definitions.get(error.code);
    const body = problem(manifest, manifest.errors.status(error.code), error, {
      correctsFields: definition !== undefined && correctsFields(definition),
      dataFields: definition && dataFields(definition),
      requestId,
      retryable: error.retryable,
      ...(detail ? { detail } : {}),
    });
    return body;
  };

/** The request handler behind `createHttpHandler` and the Worker's fetch: routing, admission and execution. */
export const createRequestDispatcher = <E, C, O extends Record<string, OperationShape>>(
  manifest: AppManifest<E, C, O>,
  options: HttpOptions<E> = {},
  testing: TestAdmission = {}
) => {
  checkOptions(options);
  const cors = options.cors && compileCors(options.cors);
  const pinned = pinnedOrigin(manifest);
  const paths = nativePaths(manifest.tokens, options);
  const operations = Object.entries(manifest.operations);
  const fallbackBodyBytes = manifest.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES;
  const routes = createHttpRouteResolver<ServedRoute>(
    operations.map(([name, op]) => ({ name, op, http: op.http, query: queryFields(op) }))
  );
  const transports = httpTransports(options.transports, manifest.mcp !== undefined);
  if (transports.mcp?.path === '/') {
    // An MCP server mounted at the root answers `/` itself.
    paths.reserved.delete('/');
  }
  const composed = composition(paths, routes, transports, options);
  const { failure, body: problemOf } = createProblems(manifest, paths);
  const transportScopes = [...transports.byPath.values()].flatMap((transport) => {
    const scope = transport.scope(manifest.namespace);
    return scope === false ? [] : [scope];
  });
  const discovery = createDiscovery(manifest, paths, { transports, transportScopes }, options);
  const applicationScopes = Object.freeze([
    ...new Set([...declaredScopes(operations.map(([, op]) => op)), ...transportScopes]),
  ]);
  // An HTTP operation's token is for the REST resource at the Worker's origin or an audience `audiences` adds.
  const authorize = createTokenAuthorization<E>(manifest.tokens, testing.verify, {
    basePath: paths.restMetadata === null ? null : paths.base,
    others: options.audiences ?? [],
    ...(pinned === undefined ? {} : { pinned }),
  });

  /** The operations a caller may run, which its scopes, its kind and its credential admit: what sizes a transport's body. */
  const runnableBy = (caller: TokenPrincipal) =>
    operations.filter(
      ([, op]) =>
        operationMatchesScopes(op, caller.scopes) &&
        (!op.actorKinds || op.actorKinds.includes(caller.actorKind)) &&
        takesCredential(op, caller)
    );

  /** The rate limiting binding the application names, if it names one. */
  const limiterOf = (env: E): Limiter | undefined =>
    manifest.rateLimit && (env[manifest.rateLimit.binding] as Limiter);

  /**
   * Whether the rate limit binding still admits this caller for `delta` requests; the key is a digest of who
   * calls. The binding weighs one call by `delta`. A refusal stops the whole batch before execution.
   * Cloudflare keeps approximate counters per location.
   */
  const withinRateLimit = async (
    env: E,
    caller: Pick<TokenPrincipal, 'actorId' | 'organizationId'>,
    delta = 1
  ): Promise<boolean> => {
    const limiter = limiterOf(env);
    if (!limiter) {
      return true;
    }
    const key = await sha256Hex(`${caller.organizationId}:${caller.actorId}`);
    const { success } = await limiter.limit({ key, delta });
    return success;
  };
  const refusedKeys = createRefusedKeys();
  const admittedCallers = createAdmittedCallers();

  /** How a call that answered this result ended, as its span says it. */
  const endedWith = (answer: Result<unknown, Failure>) => outcomeOf(manifest.errors, answer);

  /** Whether a path no plain route claims is still the handler's own, so the fallback never answers it. */
  const reservedPath = (path: string, local: string | null): boolean =>
    (paths.base !== '' && local !== null) ||
    ownsPrefix('/.well-known', path) ||
    VERSIONED_PATH.test(path) ||
    paths.reserved.has(path) ||
    [...transports.byPath.keys()].some((prefix) => ownsPrefix(prefix, path));

  /**
   * Answers one request: routes it, turns an unexpected error into INTERNAL_ERROR, and stamps the request
   * id, cache and timing headers on every response.
   */
  const serve = async (incoming: Request, env: E, background?: BackgroundContext): Promise<Response> => {
    const started = performance.now();
    const requestId = timeOrderedUuid();
    const userAgent = incoming.headers.get('user-agent')?.slice(0, 200) || undefined;
    const url = new URL(incoming.url);
    // The Worker's origin, or on a Preview and under `vp dev` the host the request reached: what every URL the
    // answer names starts with.
    const origin = publicOrigin(url, pinned);
    const local = paths.local(url.pathname);
    const requested = `${incoming.method} ${url.pathname}`;
    const observed = observeRequest(manifest.name, { requestId, requested, startedAt: started });
    let principal: Principal | null = null;
    let operation: string | null = null;
    let surface: 'http' | 'mcp' = 'http';
    // A plain route, the fallback and a public document keep their own caching.
    let plain = false;
    let browserOperation = false;
    // What capture states of the caller: nothing of a token until that token is verified.
    let verified: VerifiedCaller | undefined;

    /** What a token resolver and a challenge URL see of this request. */
    const resolution = (): TokenResolutionContext<E> => ({
      env,
      request: incoming,
      surface,
      ...(operation ? { operation: ownName(operation, manifest.operations[operation]) } : {}),
      applicationScopes,
      ...(background ? { background } : {}),
    });
    const context: RouteContext = {
      requestId,
      params: {},
      fail: (error, headers) => failure(error, requestId, resolution(), headers ? { headers } : {}),
      waitUntil: (promise) => {
        if (background) {
          background.waitUntil(promise);
          return;
        }
        void (async () => {
          try {
            await promise;
          } catch (error) {
            reportUnexpected(error, 'route', requestId);
          }
        })();
      },
    };

    /** Captures a refusal before execution, of this request's operation or the one a transport names. */
    const captureRefusal = (error: Failure, refused: string | null): void => {
      recordCapture(manifest, env, background, {
        operation: refused,
        surface,
        requestId,
        principal,
        ...(verified ? { verified } : {}),
        requestStarted: started,
        result: err(error),
        call: userAgent ? { userAgent } : {},
      });
    };

    /** Logs, observes and captures a refusal the handler or a transport answers before any operation runs. */
    const recordRefusal = (error: Failure, refused: string | null): void => {
      const reason = refusalReason(error);
      logAdmission(manifest, {
        operation: refused,
        requestId,
        surface,
        started,
        errorCode: error.code,
        reason,
      });
      observed.end({ ok: false, status: manifest.errors.status(error.code), code: error.code, reason });
      captureRefusal(error, refused);
    };

    /** A refusal before execution: logged, captured and answered with what the developer does next. */
    const reject = (error: Failure, refusal: Refusal = {}): Response => {
      recordRefusal(error, operation);
      const detail = refusal.detail ?? admissionDetail(error.code, incoming, refusal.scopes);
      return failure(error, requestId, resolution(), { ...refusal, ...(detail ? { detail } : {}) });
    };

    /** A plain route by its path, or a redirect to one for a GET written with a trailing slash. */
    const plainRoute = async (): Promise<Response | null> => {
      const found = composed.plainRoute(url.pathname);
      if (found) {
        plain = true;
        observed.learn({ name: `${incoming.method} ${found.path}`, surface: 'route' });
        return await found.route(incoming, env, { ...context, params: found.params });
      }
      const slashless = withoutTrailingSlash(url.pathname);
      const reads = incoming.method === 'GET' || incoming.method === 'HEAD';
      const moved = slashless && reads ? composed.plainRoute(slashless) : null;
      if (!moved) {
        return null;
      }
      plain = true;
      observed.learn({ name: `${incoming.method} ${moved.path}`, surface: 'route' });
      return Response.redirect(new URL(`${slashless}${url.search}`, url.origin).href, 308);
    };

    /** The liveness check, a discovery document, or null for a path that is neither. */
    const nativeDocument = async (): Promise<Response | null> => {
      const publicDocument = await discovery.publicAt(incoming, url.pathname, origin);
      if (publicDocument) {
        plain = true;
        return publicDocument;
      }
      const getOnly = url.pathname === paths.health || paths.resources.has(url.pathname);
      if (getOnly && incoming.method !== 'GET') {
        return context.fail(standardErrors.methodNotAllowed.create(), { allow: 'GET' });
      }
      if (url.pathname === paths.health) {
        return Response.json({ status: 'ok', service: manifest.name, version: manifest.version });
      }
      if (incoming.method !== 'GET' || transports.byPath.has(url.pathname)) {
        return null;
      }
      const document = discovery.documentAt(url.pathname, env, origin);
      if (document === null || document instanceof Response) {
        return document;
      }
      return reject(document);
    };

    /** What answers a path no operation or transport claims: 405 for another method, the fallback, else 404. */
    const unclaimed = async (): Promise<Response> => {
      const allowed = local === null ? [] : routes.methods(local);
      if (allowed.length) {
        return reject(standardErrors.methodNotAllowed.create(), {
          headers: { allow: allowed.join(', ') },
          detail: `${url.pathname} answers ${allowed.join(', ')}, not ${incoming.method}.`,
        });
      }
      if (options.fallback && !reservedPath(url.pathname, local)) {
        plain = true;
        observed.learn({ surface: 'route' });
        const fallback = await options.fallback(incoming, env, context);
        observed.answered(fallback);
        return fallback;
      }
      return reject(standardErrors.notFound.create(), {
        detail: `No operation answers ${incoming.method} ${url.pathname}; the OpenAPI document lists the routes.`,
      });
    };

    /** The answer to a caller admission refused, which learns the scopes to ask for when a token would help. */
    const refusedCaller = (error: Failure, asked: readonly string[]): Response => {
      if (refusalReason(error) !== 'scope' && error.code !== 'UNAUTHORIZED') {
        return reject(error);
      }
      return reject(error, { scopes: asked });
    };

    /** Verifies the token. An address that keeps inventing keys waits: only whoever issued a key can refuse it. */
    const authenticate = async (
      requirement: AdmissionRequirement,
      known: KnownCaller | undefined
    ): Promise<Result<Admitted, Failure>> => {
      const token = presentedToken(incoming);
      const limiter = limiterOf(env);
      if (!token || !limiter) {
        return await authorize(incoming, requirement, resolution());
      }
      const address = manifest.tokens.apiKey && !isJwtShaped(token) ? callerAddress(incoming) : null;
      if (address && !known && refusedKeys.waits(address)) {
        return err(standardErrors.rateLimited.create());
      }
      const authorized = await authorize(incoming, requirement, resolution());
      if (authorized.ok) {
        await admittedCallers.admit(token, authorized.value);
      } else if (authorized.error.code === 'UNAUTHORIZED') {
        await admittedCallers.forget(token);
        if (address) {
          await refusedKeys.refuse(address, limiter);
        }
      }
      return authorized;
    };

    /** Whom the token named when it was last admitted, when a rate limit counts callers: no provider is asked. */
    const knownCaller = async (): Promise<KnownCaller | undefined> => {
      const token = limiterOf(env) && presentedToken(incoming);
      return token ? await admittedCallers.of(token) : undefined;
    };

    /**
     * Verifies the token for an operation or a transport, and the rate limit: the caller, or the refusal. A caller
     * admitted before is counted first, so one over the limit spends no question to whoever issued its token.
     */
    const admit = async (
      route: HttpRouteMatch<ServedRoute> | null,
      transport: HttpTransport | undefined
    ): Promise<AdmittedCaller | Response> => {
      const op = route?.definition.op;
      const transportScope = transport?.scope(manifest.namespace) ?? '';
      const transportScopesAsked = transportScope ? [transportScope] : [];
      const asked = op ? operationScopes(op) : transportScopesAsked;
      // An operation that needs authentication alone is admitted by `false`, else by its scopes.
      const scope = op ? op.scope !== false && asked : transportScope;
      const requirement = {
        scope,
        scopeMatch: op?.scopeMatch,
        actorKinds: op?.actorKinds,
        credentials: op?.credentials,
      };
      const known = await knownCaller();
      if (known && !(await withinRateLimit(env, known))) {
        principal = { ...known, requestId };
        observed.learn({ organizationId: known.organizationId });
        return reject(standardErrors.rateLimited.create());
      }
      const authorized = await inSpan('authenticate', () => authenticate(requirement, known));
      if (!authorized.ok) {
        return refusedCaller(authorized.error, asked);
      }
      const authenticated = authorized.value;
      const { actorId, actorKind, organizationId, claims } = authenticated;
      const actor: Principal = { actorId, actorKind, organizationId, requestId };
      principal = actor;
      observed.learn({ organizationId });
      const token = presentedToken(incoming);
      const authority = authorityOf(authenticated, surface, token);
      if (manifest.capture) {
        verified = verifiedCaller(authenticated, token);
      }
      if (!known && !(await withinRateLimit(env, authenticated))) {
        return reject(standardErrors.rateLimited.create());
      }
      const answers = callerAnswers(manifest, { principal: actor, claims: claims ?? {}, env });
      const tasks = taskAccess(manifest, {
        env,
        principal: actor,
        claims,
        ...(authority ? { authority } : {}),
      });
      const caller: AdmittedCaller = { authenticated, actor, authority, answers, tasks };
      return caller;
    };

    /**
     * Reads the body within its limit: an operation's JSON, refused in any other media type before any of it
     * is read, or a transport's. Answers the request rebuilt around the body text, or the refusal.
     */
    const admitBody = async (
      route: HttpRouteMatch<ServedRoute> | null,
      transport: HttpTransport | undefined,
      caller: AdmittedCaller
    ): Promise<{ request: Request; text: string } | Response> => {
      const bytes = route?.definition.op.http?.body === 'bytes';
      const type = incoming.headers.get('content-type');
      const readsJson = route !== null && !bytes && incoming.method !== 'GET';
      if (readsJson && type !== null && mediaType(type) !== 'application/json') {
        return reject(standardErrors.unsupportedMedia.create());
      }
      if (!incoming.body || bytes) {
        return { request: incoming, text: '' };
      }
      const maxBytes = route
        ? (route.definition.op.maxBodyBytes ?? fallbackBodyBytes)
        : (transport?.maxBodyBytes?.(runnableBy(caller.authenticated), fallbackBodyBytes) ??
          fallbackBodyBytes);
      const body = await readBodyText(incoming, { maxBytes });
      if (!body.ok) {
        return reject(unreadBody(body.error.data.reason));
      }
      // Without a type only an empty body is read, as nothing: `vp dev` hands a POST that sent none an empty stream.
      if (readsJson && type === null && body.value && incoming.method !== 'DELETE') {
        return reject(standardErrors.unsupportedMedia.create());
      }
      const request = new Request(incoming.url, {
        method: incoming.method,
        headers: incoming.headers,
        body: body.value,
        signal: incoming.signal,
      });
      return { request, text: body.value };
    };

    /**
     * Why a transport may not run what it names, or undefined when it may: the operation must be one of the
     * application's and admit what the caller presented, and the caller must hold its scope even when the token names
     * no client and so carries no authority for execution.
     */
    const refusedInvocation = (caller: AdmittedCaller, { name, op }: Invoked): Failure | undefined => {
      if (!operations.some(([known, declared]) => known === name && declared === op)) {
        const unknown = standardErrors.notFound.create();
        recordRefusal(unknown, null);
        return unknown;
      }
      if (!takesCredential(op, caller.authenticated)) {
        const unadmitted = forbiddenFor('credential');
        recordRefusal(unadmitted, name);
        return unadmitted;
      }
      if (!operationMatchesScopes(op, caller.authenticated.scopes)) {
        const forbidden = standardErrors.forbidden.create();
        recordRefusal(forbidden, name);
        return forbidden;
      }
      return undefined;
    };

    /**
     * Runs one operation through the shared execution path as the admitted caller, then says how it ended, captures
     * the call and reports the fact a billable call is.
     */
    const invoke = async (caller: AdmittedCaller, invoked: Invoked): Promise<Result<unknown, Failure>> => {
      const { transport, name, op, input, events } = invoked;
      const refused = transport && refusedInvocation(caller, invoked);
      if (refused) {
        return err(refused);
      }
      const { actor, authority, answers } = caller;
      const annotation: AnnotatedCall = {
        operation: name,
        requestId,
        surface,
        organizationId: actor.organizationId,
        name: spanName(invoked, paths.base),
      };
      options.annotate?.(annotation);
      const call: ExecutionCall = {
        answers,
        ...(userAgent ? { userAgent } : {}),
        ...(events ? { events } : {}),
      };
      const executionStarted = performance.now();
      const bytes = op.http?.body === 'bytes' && !transport;
      const body = bytes ? binaryBody(incoming, op.maxBodyBytes ?? fallbackBodyBytes) : undefined;
      const runOnce = () =>
        executeOperation({
          manifest,
          operation: op,
          env,
          principal: actor,
          input,
          authority,
          background,
          body,
          call,
        });
      // A transport's request may carry several calls, and each has a span and a line of its own.
      const output = await (transport ? observed.carry(annotation, runOnce, endedWith) : runOnce());
      const outcome = endedWith(output);
      if (!transport) {
        observed.end(outcome);
      }
      options.annotate?.({ ...annotation, outcome, durationMs: performance.now() - executionStarted });
      recordCapture(manifest, env, background, {
        operation: name,
        surface,
        requestId,
        principal: actor,
        ...(verified ? { verified } : {}),
        requestStarted: started,
        executionStarted,
        result: output,
        call,
      });
      recordMeter(manifest, env, background, { operation: name, principal: actor, result: output, call });
      return output;
    };

    /** Hands an admitted request to its transport, with the application and `invoke`. */
    const serveTransport = async (
      transport: HttpTransport,
      caller: AdmittedCaller,
      body: { request: Request; text: string }
    ): Promise<Response> => {
      /** Admits the requests the transport's request carries beyond the first, in one weighted call. */
      const admitCarried = async (requests: number): Promise<Response | undefined> => {
        if (requests < 1) {
          return undefined;
        }
        if (!(await withinRateLimit(env, caller.authenticated, requests))) {
          return reject(standardErrors.rateLimited.create());
        }
        return undefined;
      };
      /** What a tool call that reaches no `invoke` is, as its span names it. */
      const toolCall = (called: string) => ({
        name: toolSpan(called, manifest.operations[called]),
        operation: called,
      });
      const { tasks } = caller;
      /** The caller's tasks, each started as the tool call that answers it. */
      const startedTasks: TaskAccess | undefined = tasks && {
        ...tasks,
        start: (name, input) =>
          observed.carry(
            toolCall(name),
            () => tasks.start(name, input),
            ({ result }) => (result ? endedWith(result) : { ok: true })
          ),
      };
      const transportResponse = await transport.handle({
        request: body.request,
        requestId,
        authenticated: caller.authenticated,
        application: { ...manifest, origin },
        binding: (name) => env[name as keyof E],
        operations,
        contract: () => discovery.contract(origin),
        contractText: (format) => discovery.contractText(format, origin),
        url: (path) => `${origin}${paths.mount(path)}`,
        invoke: (name, op, input) => invoke(caller, { transport, name, op, input }),
        admitCarried,
        refused: (error, name) => {
          if (name !== undefined) {
            observed.learn(toolCall(name));
          }
          recordRefusal(error, name ?? null);
        },
        body: body.text,
        bodyLimit: (op) => op.maxBodyBytes ?? fallbackBodyBytes,
        features: caller.answers.features,
        ...(startedTasks ? { tasks: startedTasks } : {}),
      });
      observed.answered(transportResponse);
      return transportResponse;
    };

    /** The call's ordinary response: its problem and status, its attachment or its JSON resource. */
    const respond = (served: OperationShape, output: Result<unknown, Failure>): Response => {
      if (!output.ok) {
        return failure(output.error, requestId, resolution());
      }
      const status = served.http?.successStatus ?? 200;
      if (served.http?.response === 'attachment') {
        return attachmentResponse(output.value as Attachment, status);
      }
      return Response.json(output.value, { status });
    };

    /**
     * Runs a REST operation: its input from the request, then its task when the caller prefers to be
     * answered at once (RFC 7240), its events when the caller asks for them, else its JSON or attachment.
     */
    const serveOperation = async (
      route: HttpRouteMatch<ServedRoute>,
      caller: AdmittedCaller,
      bodyText: string
    ): Promise<Response> => {
      const { name, op: served } = route.definition;
      const input = operationInput(route, incoming, url.searchParams, bodyText);
      if (!input.ok) {
        return reject(input.error);
      }
      const prefersAsync = /\brespond-async\b/i.test(incoming.headers.get('prefer') ?? '');
      const task = served.task && prefersAsync ? await caller.tasks?.start(name, input.value) : undefined;
      if (task?.status === 'working') {
        const accepted = Response.json(taskView(task), {
          status: 202,
          headers: {
            'preference-applied': 'respond-async',
            location: `${origin}${paths.mount(`/v1/operation-tasks/${task.taskId}`)}`,
          },
        });
        observed.answered(accepted);
        return accepted;
      }
      if (task?.result) {
        observed.end(endedWith(task.result));
        return respond(served, task.result);
      }
      // A caller that asks for events reads them as the handler sends them, and the same response last.
      if (served.events && acceptsEvents(incoming)) {
        const eventResponse = await answerWithEvents({
          operation: name,
          schema: served.events,
          maxEventBytes: operationOutputLimit(manifest, served),
          signal: incoming.signal,
          ...(background ? { background } : {}),
          run: (events) => invoke(caller, { name, op: served, input: input.value, events }),
          respond: (output) => respond(served, output),
          last: (output) => {
            if (output.ok) {
              return { name: 'result' as const, data: output.value };
            }
            return { name: 'error' as const, data: problemOf(output.error, requestId) };
          },
        });
        return eventResponse;
      }
      const outcome = await invoke(caller, { name, op: served, input: input.value });
      return respond(served, outcome);
    };

    /** The answer to a WebSocket upgrade the project accepts, or null when it takes none here. */
    const upgraded = async (): Promise<Response | null> => {
      if (!options.upgrade || incoming.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
        return null;
      }
      plain = true;
      const upgrade = await options.upgrade(incoming, env);
      plain = Boolean(upgrade);
      if (!upgrade) {
        return null;
      }
      observed.learn({ surface: 'route' });
      return upgrade;
    };

    /** The answer to a browser's preflight for an operation this Worker serves, or null for any other request. */
    const preflight = (): Response | null => {
      const method = incoming.headers.get('access-control-request-method');
      if (!cors || incoming.method !== 'OPTIONS' || !incoming.headers.has('origin') || !method) {
        return null;
      }
      const route = routes.match(method, local ?? '');
      if (!route) {
        return null;
      }
      observed.learn({ name: `OPTIONS ${paths.base}${route.path}`, operation: route.definition.name });
      return cors.preflight(incoming, method);
    };

    /** Admits the caller and the body of a request an operation or a transport claims, then serves it. */
    const serveClaimed = async (
      route: HttpRouteMatch<ServedRoute> | null,
      transport: HttpTransport | undefined
    ): Promise<Response> => {
      const caller = await admit(route, transport);
      if (caller instanceof Response) {
        return caller;
      }
      const body = await admitBody(route, transport, caller);
      if (body instanceof Response) {
        return body;
      }
      if (transport) {
        return await serveTransport(transport, caller, body);
      }
      if (!route) {
        return reject(standardErrors.notFound.create());
      }
      return await serveOperation(route, caller, body.text);
    };

    /** What is answered without a token: an upgrade, a plain route, a document of the framework's or a preflight. */
    const answerWithoutToken = async (): Promise<Response | null> => {
      const routed = (await upgraded()) ?? (await plainRoute());
      if (routed) {
        return routed;
      }
      const document = await nativeDocument();
      if (!document) {
        return preflight();
      }
      // The framework serves its documents at constant paths, so the path requested names one.
      observed.learn({ name: requested });
      return document;
    };

    /**
     * Routes the request: origin pinning, plain routes, liveness and discovery documents, then an operation
     * or a transport through admission, else the fallback or NOT_FOUND.
     */
    const dispatch = async (): Promise<Response> => {
      if (options.origins && !options.origins.includes(url.origin)) {
        return reject(standardErrors.notFound.create());
      }
      const open = await answerWithoutToken();
      if (open) {
        observed.answered(open);
        return open;
      }
      const route = routes.match(incoming.method, local ?? '');
      const transport = transports.byPath.get(url.pathname);
      browserOperation = !!route;
      operation = route?.definition.name ?? null;
      surface = transport ? 'mcp' : 'http';
      if (!route && !transport) {
        return await unclaimed();
      }
      observed.learn({
        surface,
        // A transport answers its own path alone, and a route any its template takes.
        name: route ? `${incoming.method} ${paths.base}${route.path}` : requested,
        ...(operation ? { operation } : {}),
      });
      return await serveClaimed(route, transport);
    };

    let response: Response;
    try {
      response = await dispatch();
    } catch (error) {
      reportUnexpected(error, plain ? 'route' : surface, requestId);
      const internal = standardErrors.internal.create();
      if (plain) {
        observed.learn({ surface: 'route' });
        observed.end(endedWith(err(internal)));
      }
      response = plain ? failure(internal, requestId, resolution()) : reject(internal);
    }
    const stamped = stamp(response, requestId, started, plain);
    if (browserOperation && stamped.status !== 101) {
      cors?.apply(incoming, stamped.headers, incoming.method);
    }
    return stamped;
  };

  return serve;
};

/**
 * The response with the request id, nosniff, timing and, unless a plain route chose its own caching,
 * `cache-control: private, no-store`.
 */
const stamp = (response: Response, requestId: string, started: number, plain: boolean): Response => {
  if (response.status === 101) {
    return response;
  }
  const headers = new Headers(response.headers);
  headers.set('x-request-id', requestId);
  if (!(plain && headers.has('cache-control'))) {
    headers.set('cache-control', 'private, no-store');
  }
  headers.set('x-content-type-options', 'nosniff');
  headers.set('server-timing', `total;dur=${(performance.now() - started).toFixed(1)}`);
  const stamped = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
  return stamped;
};
