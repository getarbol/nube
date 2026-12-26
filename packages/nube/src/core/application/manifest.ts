/**
 * What an application is: its operations, their exposure on each transport and the configuration
 * every transport reads. `define-app.ts` and `operation-rules.ts` hold the rules `.build()` checks against these shapes.
 */
import type { Static, TSchema } from 'typebox';

import type { Failure, ErrorCatalog } from '../errors/errors';
import type { Result } from '../errors/result';
import { STANDARD_ERRORS } from '../errors/standard';
import type { AccessConfig, AccessRule } from '../execution/access';
import type { AccessCheck } from '../execution/access-check';
import type { EventSink } from '../execution/events';
import type { DefinedFeatures, FeatureCheck } from '../execution/features';
import type { MeterConfig, OperationMeterInput, UsageTracker } from '../execution/metering';
import type { BinaryBody } from '../http/binary';
import type { ProblemTypes } from '../http/problems';
import type { Principal, TokenPolicy } from '../identity/admission';
import type { Authorized } from '../identity/auth';
import type { Claims, Credential } from '../identity/principal';
import { matchesScopes } from '../identity/scopes';
import type { ScopeMatch } from '../identity/scopes';
import type { CaptureConfig } from '../observability/capture';
import type { TelemetryConfig, BackgroundContext } from '../observability/telemetry';
import type { StaticDecode } from '../schemas/json-schema';

/** What the transport verified about a call's token, kept apart from the principal. */
export interface InvocationAuthority {
  /** The claims of the token, when its issuer signed it, or those `apiKey` answered for an API key. */
  readonly claims?: Claims;
  /** The transport whose admission verified the token: `http` or `mcp`. */
  readonly surface: 'http' | 'mcp';
  /** The scopes the verified token grants, which a handler checks its `conditionalScopes` against. */
  readonly scopes: readonly string[];
  /** The id of the OAuth client the verified token was issued to. */
  readonly clientId: string;
  /** What the caller presented, when who verified it said so: an operation asks for it with `credentials`. */
  readonly credential?: Credential;
  /**
   * The access token the call was admitted with, when the issuer signed it and the framework verified it.
   * Never log, store or return it.
   */
  readonly token?: string;
}

/** What preparation and middleware start from for one call. */
export interface Invocation<Env> {
  /** The Worker's bindings; inside `http.aroundOperation`, the environment that hook passed to `run`. */
  env: Env;
  /** The request body's reader, present only on an HTTP operation that declares `http.body: 'bytes'`. */
  readonly body?: BinaryBody;
  /** The claims of the caller's token, as its issuer signed them; empty when admission kept none. */
  readonly claims: import('../identity/principal').Claims;
  /** The caller's user and organization, the scopes its token grants and whether they include a permission. */
  readonly auth: Authorized;
  /**
   * The verified caller: its actor, actor kind, organization and request id. Scope every tenant query by its
   * `organizationId`.
   */
  principal: Principal;
  /**
   * The verified token's surface, scopes, client id and token, on HTTP and MCP calls whose token names a
   * client; absent for a token that names no client and for a task the store runs.
   */
  readonly authority?: InvocationAuthority;
  /**
   * On HTTP and MCP, the request's `user-agent`, cut to 200 characters. It is what the caller claims, for an
   * audit to read: never authorization.
   */
  readonly userAgent?: string;
  /**
   * Where the handler sends events, on an operation that declares `events` and for a caller that asked for
   * them (HTTP, `Accept: text/event-stream`).
   */
  readonly events?: EventSink;
  /** The operation's input, decoded and checked once; preparation must neither check it again nor log it. */
  readonly input?: unknown;
  /** Records usage beside the operation's declared `meter`. */
  readonly usage: UsageTracker;
  /**
   * Asks whether the caller's organization has a feature enabled, `await features.has(Feature.ANALYTICS)`, as
   * `features.ts` resolves it: once per request, on the first question.
   */
  readonly features: FeatureCheck;
  /**
   * Asks whether the caller may touch a resource the contract's `access` does not name, as `access.ts` decides
   * it: `await access.check('read', 'note', noteId)`, or `access.list('read', 'note')` for a query to filter by.
   */
  readonly access: AccessCheck;
  /** The operation's own name, at a former address of its route too: `createNote`. Never taken from caller input. */
  readonly operation?: OperationName;
  /** What the operation does, as it declares: `read`, `write` or `delete`. */
  readonly effect?: 'read' | 'write' | 'delete';
  /** The id of the task the call runs as, when it runs as one: the task store sets it, never caller input. */
  readonly taskId?: string;
  /** Where the call keeps best-effort work running after its answer, the runtime's `waitUntil`. */
  readonly background?: BackgroundContext;
}
/** One scope, or several: any one of them admits the caller, or every one under `scopeMatch: 'all'`. */
export type OperationScope = false | string | readonly [string, ...string[]];

/** Whether the OpenAPI document and the Markdown references list an operation. */
export const isPublishedOperation = (declaration: {
  openapi?: boolean;
  http?: { path: string } | undefined;
}): boolean => declaration.openapi === true && declaration.http !== undefined;

/** The permissions a caller needs for an operation. */
export const operationScopes = (declaration: Pick<OperationShape, 'scope'>): readonly string[] => {
  if (declaration.scope === false) {
    return [];
  }
  return typeof declaration.scope === 'string' ? [declaration.scope] : declaration.scope;
};

/** Every scope that operations name, the conditional ones too, each once. */
export const declaredScopes = (operations: readonly OperationShape[]): string[] => [
  ...new Set(operations.flatMap((op) => [...operationScopes(op), ...(op.conditionalScopes ?? [])])),
];

/**
 * Whether granted scopes admit an operation: any one of its scopes, or every one under `scopeMatch: 'all'`.
 */
export const operationMatchesScopes = (
  declaration: Pick<OperationShape, 'scope' | 'scopeMatch'>,
  granted: readonly string[]
): boolean =>
  declaration.scope === false || matchesScopes(operationScopes(declaration), granted, declaration.scopeMatch);

/**
 * The name of one of the project's operations, such as `'createNote'`, which `nube prepare` lists in `.nube/names.d.ts`: a
 * rule that names an operation the project does not have stops the type check. Any text where nothing is prepared.
 */
export type OperationName = NubeRegister extends { operations: infer Name extends string } ? Name : string;

/**
 * The name every rule of a project knows an operation by, given the one it is declared under: its own, at a former address
 * of its route too. Its log lines, spans and records keep the declared one, which says who still calls that address.
 */
export const ownName = (
  name: string,
  declaration: Pick<OperationShape, 'became'> | undefined
): OperationName => declaration?.became ?? name;

/** Where and to whom an operation is reachable. */
export interface Exposure {
  /** The principal kinds the operation admits: every kind when omitted. */
  actorKinds?: readonly Principal['actorKind'][];
  /**
   * What a caller may present, such as `['session']` for one only a person in your own web app may call: any credential
   * when omitted. A caller of whom the verifier says none is refused.
   */
  credentials?: readonly Credential[];
  /** The HTTP route: its method, its versioned path and how its body and answer travel. */
  http?: {
    /** The route's method; only a read may use `GET`. */
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    /**
     * The versioned path template, such as `/v1/notes/{noteId}`, served below the HTTP handler's `basePath`.
     */
    path: string;
    /**
     * `bytes`: the body is raw bytes the handler reads on demand, and the input comes from the path, the
     * query string and `headers`. Not allowed on `GET`, nor on an operation that is also an MCP tool.
     */
    body?: 'bytes';
    /**
     * Input fields of a byte operation read from request headers, by field name:
     * `{ checksum: 'x-checksum' }`. The input schema decodes them; `authorization`, `cookie`, `host`,
     * `content-length` and `content-encoding` are never input.
     */
    headers?: Readonly<Record<string, string>>;
    /** `attachment`: the operation answers a file. A route whose output is `Attachment` need not say it. HTTP-only. */
    response?: 'attachment';
    /**
     * The status of a successful answer.
     *
     * @default 200
     */
    successStatus?: 200 | 201 | 202;
  };
  /** Whether the route is published in the OpenAPI document and the Markdown references for agents. */
  openapi?: boolean;
  /**
   * The MCP tool: its name, whether repeating a call is safe (`idempotentHint`) and whether it reaches
   * outside the service (`openWorldHint`, default `true`).
   */
  mcp?: {
    /**
     * The tool's name: a lowercase letter, then up to 63 letters, digits or underscores. Two operations share one only
     * when a feature decides which of them an organization is offered: one `requires` it and the other names it in `unless`.
     */
    name: string;
    /** Whether repeating a call is safe, published as the tool's `idempotentHint`. */
    idempotent: boolean;
    /**
     * Whether the tool reaches outside the service, published as its `openWorldHint`.
     *
     * @default true
     */
    openWorld?: boolean;
    /** The feature whose organizations are not offered the tool, the opposite of `requires`. */
    unless?: string;
  };
  /** Whether a call that outlasts a short wait may answer a task instead of its result. */
  task?:
    | true
    | {
        /** How long the task and its result are kept after the call, in milliseconds, at most a day. */
        ttlMs: number;
      };
}
/**
 * An operation as an application holds it: its scope, words, effect, schemas, limits, exposure and handler.
 */
export interface OperationShape extends Exposure {
  /** The scope a caller needs, `<namespace>:<resource>:<action>`. */
  scope: OperationScope;
  /**
   * How several scopes admit a caller: `any` needs one of them, `all` needs every one.
   *
   * @default 'any'
   */
  scopeMatch?: ScopeMatch;
  /** The schema of one event the operation may send while it works: a strict object or a union of them. */
  events?: TSchema;
  /** Scopes the handler checks itself, against `authority.scopes`, for particular resources or fields. */
  conditionalScopes?: readonly string[];
  /**
   * The features the caller's organization must have enabled, every one of them, as `features.ts` names and
   * resolves them: a plan entitlement, a flag or a connected integration.
   */
  requires?: readonly string[];
  /**
   * The access the caller must have to one resource, which one of the input's fields identifies: asked of
   * `access.ts`'s provider before the handler runs, and `FORBIDDEN` when denied.
   */
  access?: AccessRule;
  /** The domain error codes the operation may answer, besides the standard ones every operation may. */
  errors?: readonly string[];
  /** Additional resource groups to invalidate after a successful mutation. */
  invalidates?: readonly string[];
  /** A short human name: the OpenAPI `summary` and the MCP tool's title. */
  title: string;
  /** What the operation does, for people and agents. */
  description: string;
  /** Its OpenAPI tag and its group in the client; the resource its path names by default, such as `notes`. */
  group?: string;
  /** Whether the operation reads, writes or deletes. */
  effect: 'read' | 'write' | 'delete';
  /** The schema each call's input is decoded against. */
  input: TSchema;
  /** The schema every successful value is checked against. */
  output: TSchema;
  /**
   * The largest request body this operation accepts, in bytes: its JSON body, or its byte body under
   * `http.body: 'bytes'`. Raise it only for operations whose input is legitimately large (a CSV import, a
   * document), never application-wide; the ceiling is 16 MiB.
   */
  maxBodyBytes?: number;
  /** The largest output this operation answers, in bytes. */
  maxOutputBytes?: number;
  /**
   * Whether its input and output keep fields without a description on purpose, such as those of a tool whose published
   * texts must not change. `nube check` refuses such a field in any other operation.
   */
  undescribedFields?: true;
  /**
   * The usage a billable call is, sent to the application's meter once the call has answered with its checked
   * output: the feature's name for one unit per call, or `{ feature, when?, value?, properties?, check? }`.
   */
  meter?: OperationMeterInput;
  /** At a former address of its route, the name of the operation it became, which its binding gives it. */
  became?: string;
  /** The handler: it receives the prepared context and the decoded input and returns a `Result`. */
  execute: (context: never, input: never) => unknown;
  /**
   * The context preparation and middleware the builder captured when the operation was declared, so each
   * mounted module keeps its own; without it, execution uses the application's `context` and `middleware`.
   */
  pipeline?: {
    /** Prepares the call's context from its invocation; a failure it returns answers the call. */
    context: (invocation: never) => Promise<Result<unknown, Failure>>;
    /** The middleware that wraps the handler, in the order it runs. */
    middleware: readonly OperationMiddleware<never>[];
  };
}
/** The fields of an operation's definition besides its exposure, as the route and tool binders supply them. */
type OperationFields<I extends TSchema, O extends TSchema> = Omit<
  OperationShape,
  keyof Exposure | 'input' | 'output' | 'execute' | 'pipeline' | 'meter'
> & {
  input: I;
  output: O;
  /** The fact a billable call is, its functions typed by the operation's output and decoded input. */
  meter?: OperationMeterInput<Static<O>, StaticDecode<I>>;
};
/** A definition with the exposure its declaration names, keeping that exposure's literal types. */
export type OperationDefinition<I extends TSchema, O extends TSchema, X> = X & OperationFields<I, O>;
/** What a handler receives besides its input: the prepared context and, for a declared byte body, its reader. */
type OperationContext<C, X> = C & (X extends { http: { body: 'bytes' } } ? { body: BinaryBody } : object);
/** An operation's handler: the prepared context and the decoded input in, a Result of its output out. */
export type OperationHandler<C, I extends TSchema, O extends TSchema, X> = (
  context: OperationContext<C, X>,
  input: StaticDecode<I>
) => Promise<Result<Static<O>, Failure>>;
/** The intersection of a union's members: the operations of every composed group. */
export type Intersection<U> = (U extends unknown ? (value: U) => void : never) extends (
  value: infer I
) => void
  ? I
  : never;
/** Where an operation is served, for a refusal that names it: its HTTP route, else its MCP tool. */
const servedAs = (declared: OperationShape | undefined): string | undefined => {
  if (declared?.http) {
    return `${declared.http.method} ${declared.http.path}`;
  }
  return declared?.mcp && `the tool ${declared.mcp.name}`;
};
/**
 * Merges groups of operations into one, never overwriting: a name two groups declare throws a TypeError,
 * `Duplicate operation: <name>`, which names the route or tool of each when both have one.
 */
export const composeOperations = <const G extends readonly Record<string, OperationShape>[]>(
  ...groups: G
): Intersection<G[number]> => {
  const [first = {}, ...others] = groups;
  // Mounting one module at a time copies what is mounted so far, so the copy is the engine's own.
  const composed: Record<string, OperationShape> = { ...first };
  for (const group of others) {
    for (const [name, op] of Object.entries(group)) {
      if (Object.hasOwn(composed, name)) {
        const served = servedAs(composed[name]);
        const second = servedAs(op);
        throw new TypeError(
          served && second
            ? `Duplicate operation: ${name} names both ${served} and ${second}; give one of them its own operationId.`
            : `Duplicate operation: ${name}`
        );
      }
      Object.defineProperty(composed, name, { value: op, enumerable: true });
    }
  }
  return Object.freeze(composed) as Intersection<G[number]>;
};
/** Code that wraps an operation after admission and preparation. */
export type OperationMiddleware<C> = (
  context: C,
  next: () => Promise<Result<unknown, Failure>>
) => Promise<Result<unknown, Failure>>;
/** A Markdown usage guide, served over MCP as a resource and a reusable prompt. */
export interface McpGuide {
  /** The guide's unique name, `^[a-z][a-z0-9-]{0,63}$`. */
  name: string;
  /** The guide's human title, shown on its resource and its prompt. */
  title: string;
  /** The guide's Markdown: the resource's content and the prompt's message. */
  text: string;
}
/**
 * An Agent Skill served through the MCP Skills extension (`io.modelcontextprotocol/skills`) as
 * `skill://<name>/SKILL.md`, whose frontmatter is generated from `name` and `description`. Skills are
 * static guidance shared by every caller: never put tenant data in them, and they grant no tool or scope.
 */
export interface McpSkill {
  /** Lowercase letters and digits joined by single hyphens, at most 64 characters; also the skill directory. */
  name: string;
  /** One line of at most 1024 characters: what the workflow achieves and when to use it. */
  description: string;
  /** The Markdown instructions that follow the frontmatter. */
  text: string;
}
/** The MCP server's own description: instructions for clients, guides, skills and an optional skill tool. */
export interface McpConfiguration<Env = unknown> {
  /** Server guidance returned when a client connects. */
  instructions?: string;
  /** Markdown usage guides, each served as a resource and as a prompt. */
  guides?: readonly McpGuide[];
  /**
   * Agent Skills served through the MCP Skills extension as `skill://<name>/SKILL.md`, the same for every
   * caller.
   */
  skills?: readonly McpSkill[];
  /**
   * An R2 binding with more skills, each a folder `<name>/SKILL.md` beside the files it names, which change without a
   * deployment. One with the name of a skill of the code takes its place.
   */
  skillsBucket?: keyof Env & string;
  /** Also serve the skills through one read-only tool with this name, for clients that import only tools. */
  skillTool?: string;
}
/**
 * A built application without its token policy, whose shape depends on the contract the application states: its
 * identity, error catalog, operations and the configuration every transport reads.
 */
interface ApplicationDeclaration<Env, C, Ops extends Record<string, OperationShape>> {
  /** The service's identifier, a lowercase kebab-case word of 2 to 64 characters. */
  name: string;
  /** The prefix of the service's own scopes; it matches `^[a-z][a-z0-9-]{1,63}$`. */
  namespace: string;
  /** Exact scopes issued by another service that this application's operations may require. */
  externalScopes?: readonly string[];
  /** The service's human name: OpenAPI `info.title`, the MCP server title and the OAuth `resource_name`. */
  title: string;
  /** What the service is for, in a sentence or two: OpenAPI `info.description`. */
  description?: string;
  /** The service's icon, a path on its origin such as `/favicon.svg` or an HTTPS URL. */
  icon?: string;
  /**
   * What each group of operations holds, by the group's name, such as
   * `{ Notes: "The notes of the caller's organization." }`: the description of its OpenAPI tag.
   */
  groups?: Readonly<Record<string, string>>;

  /**
   * The service's version: OpenAPI `info.version`, the MCP server version and the `version` that `/health`
   * reports.
   */
  version: string;
  /**
   * The service's production HTTPS origin: where a project is hosted, what build-time documents and usage
   * events name and the base an icon path resolves against at build. OpenAPI, MCP resources, OAuth discovery and
   * token audiences name it too, unless `requestOrigin` is set.
   */
  origin: string;
  /**
   * Whether OpenAPI, MCP resources, OAuth discovery and token audiences name the origin each request reached
   * instead of `origin`: for a Worker Preview, whose URL no build knows and which no Service Binding reaches, and
   * for `vp dev`. Off by default, so a deployed Worker that Service Bindings call names its own origin whatever
   * host the caller writes. The Vite plugin sets it.
   */
  requestOrigin?: boolean;
  /** The catalog `defineErrors()` returns; every failure a call answers is validated against it. */
  errors: ErrorCatalog;
  /** What the `type` of a failure's problem details starts with, for the standard errors and for the catalog's own. */
  problemTypes?: ProblemTypes;
  /** The middleware `.use()` added, in the order it runs. */
  middleware?: readonly OperationMiddleware<C>[];
  /** Prepares a call's context from its invocation with what each `.derive()` adds. */
  context: (invocation: Invocation<Env>) => Promise<Result<C, Failure>>;
  /** The application's operations by name; each name is also its OpenAPI `operationId`. */
  operations: Ops;
  /** Where the trace id of Nube's log lines comes from. */
  telemetry?: TelemetryConfig;
  /**
   * One complete record of every operation call and refusal for a store the application declares, apart from
   * telemetry: `defineCapture` from `@arbol-ai/nube/capture`.
   */
  capture?: CaptureConfig<Env>;
  /**
   * The meter: the features operations and handlers name, the `send` that forwards their usage after the
   * response, and the `check` before a call. `defineMeter` from `@arbol-ai/nube/meter` declares it.
   */
  meter?: MeterConfig<Env>;
  /** The features an organization can have enabled and where the answer comes from. */
  features?: DefinedFeatures;
  /** The resources whose access is decided one by one, and who decides. */
  access?: AccessConfig;
  /**
   * A Workers rate limiting binding each HTTP and MCP call must pass, per organization and actor; each
   * message of an MCP batch counts as a call. A refusal answers `RATE_LIMITED`.
   */
  rateLimit?: {
    /** The name of the rate limiting binding in the env. */
    binding: keyof Env;
    /**
     * The `Retry-After` seconds a refusal sends.
     *
     * @default 60
     */
    retryAfter?: number;
  };
  /** The request body limit, in bytes, of every operation that sets none. */
  maxBodyBytes?: number;
  /**
   * The output limit, in bytes, of every operation that sets none: 256 KiB, and at most 16 MiB.
   *
   * @default 262_144
   */
  maxOutputBytes?: number;
  /** The MCP server's instructions, guides and skills; setting it requires the MCP transport. */
  mcp?: McpConfiguration<Env>;
}
/**
 * A built application: its identity, token policy, error catalog, operations and the configuration every
 * transport reads.
 */
export interface AppManifest<
  Env,
  C,
  Ops extends Record<string, OperationShape>,
> extends ApplicationDeclaration<Env, C, Ops> {
  /** How bearer tokens are verified and documented. */
  tokens: TokenPolicy<Env>;
}
/** The failure codes every operation may answer without declaring them. */
export const STANDARD_CODES: ReadonlySet<string> = new Set(
  Object.values(STANDARD_ERRORS as Record<string, { code: string }>).map(({ code }) => code)
);
/**
 * The standard errors only routing and admission answer, before an operation runs: an unknown path or
 * method, and a missing or refused token. An operation's context, middleware or handler never answers them.
 */
export const ADMISSION_CODES: ReadonlySet<string> = new Set([
  STANDARD_ERRORS.notFound.code,
  STANDARD_ERRORS.methodNotAllowed.code,
  STANDARD_ERRORS.unauthorized.code,
]);
/** The standard errors of reading a request body. */
export const BODY_CODES: ReadonlySet<string> = new Set([
  STANDARD_ERRORS.tooLarge.code,
  STANDARD_ERRORS.unsupportedMedia.code,
]);

/** Default request body limit when neither the operation nor the application sets one. */
export const DEFAULT_MAX_BODY_BYTES = 32_768;
/** Default output limit when neither the operation nor the application sets one. */
const DEFAULT_MAX_OUTPUT_BYTES = 256 * 1024;
/** Largest body limit an application or operation may declare: the body is buffered in memory. */
export const MAX_BODY_BYTES_CEILING = 16 * 1024 * 1024;

/** The output limit an operation is held to: its own, else the application's, else the default. */
export const operationOutputLimit = (
  application: { maxOutputBytes?: number },
  declaration: { maxOutputBytes?: number }
): number => declaration.maxOutputBytes ?? application.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES;

/** Whether an operation's MCP tool reaches outside the service: it does unless it declares otherwise. */
export const mcpOpenWorld = (tool: { openWorld?: boolean }): boolean => tool.openWorld ?? true;
