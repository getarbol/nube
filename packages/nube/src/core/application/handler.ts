/**
 * Declarations a project binds to its application: `defineHandler` for a route whose path and method come
 * from its filename, `defineTool` for a tool only MCP serves, named by its file, and `defineContext` and
 * `defineAuth` for the context every handler receives and the tokens the application verifies itself. A
 * route or tool is one object, its contract and its handler. Binding derives what it leaves out (its name,
 * scope, effect and title) and runs it through the same execution path as every other operation.
 */
import type { Static, TObject, TSchema } from 'typebox';

import type {
  CreateArguments,
  ErrorDefinition,
  Failure,
  StandardDefinitions,
  standardErrors,
} from '../errors/errors';
import type { StandardCode } from '../errors/standard';
import type { EventSink } from '../execution/events';
import type { FeatureName } from '../execution/features';
import type { MeterFeature, OperationMeterInput } from '../execution/metering';
import type { AccessRule } from '../execution/policy';
import type { TokenPolicy } from '../identity/admission';
import { refuse, refuseUnknownFields } from '../internal/checks';
import type { OnlyFieldsOf } from '../internal/checks';
import { schemaOf } from '../schemas/contract';
import type { SchemaOf, SchemaOrFields } from '../schemas/contract';
import type { StaticDecode } from '../schemas/json-schema';
import type { ApplicationBuilder } from './builder';
import type { Exposure, Invocation, OperationShape } from './manifest';

declare global {
  /** What a project registers about its application, so every handler is typed without importing it. */
  interface NubeRegister {}
}

/** A registered member, or its fallback when the project registers none. */
type Registered<K extends string, Fallback> = K extends keyof NubeRegister ? NubeRegister[K] : Fallback;
/** The registered Worker's bindings. */
export type RegisteredEnv = Registered<'env', unknown>;
/** The features a contract's `meter` may name: those `meter.ts` lists, or any name. */
type RegisteredMeterFeature = MeterFeature;
/** The context every handler receives: what the registered base prepares. */
type RegisteredContext =
  Registered<'base', unknown> extends ApplicationBuilder<infer _E, infer C, infer _O>
    ? C
    : Invocation<RegisteredEnv>;
/** The definitions of the registered error catalog. */
type CatalogDefinitions =
  Registered<'errors', typeof standardErrors> extends { definitions: infer D } ? D : never;
/** Every code of the registered catalog: literal codes, or `string` for a catalog typed as `ErrorCatalog`. */
type CatalogCode = {
  [K in keyof CatalogDefinitions]: CatalogDefinitions[K] extends { code: infer C extends string } ? C : never;
}[keyof CatalogDefinitions];
/** The codes a declaration may list in `errors`: the catalog's own. */
export type DomainCode = Exclude<CatalogCode, StandardCode>;
/** The same as the compiler reports it: a project with no error of its own reads what to do, not `never`. */
type ListedCode = [DomainCode] extends [never] ? 'declare the error in errors.ts first' : DomainCode;
/** What building an error takes: the data its definition declares, or any data when codes are untyped. */
type ErrorArguments<Definition> = string extends CatalogCode
  ? [data?: Readonly<Record<string, unknown>>]
  : CreateArguments<Extract<Definition, ErrorDefinition>>;
/** The domain errors a contract lists. */
type ListedErrors<X> = X extends { errors: readonly (infer C extends string)[] } ? C : never;

/**
 * An error of the catalog, which ends the call with its status and code: `throw errors.NOTE_NOT_FOUND()`. Thrown
 * inside a database transaction, it rolls it back. Any other exception is unexpected: `INTERNAL_ERROR`.
 */
export class OperationError<Code extends string = string> extends Error {
  /** The code callers branch on. */
  readonly code: Code;
  /** What the call answers. */
  readonly failure: Failure;
  constructor(
    failure: Failure & {
      /** The code `code` then has. */
      code: Code;
    }
  ) {
    super(failure.message);
    this.name = 'OperationError';
    this.code = failure.code;
    this.failure = failure;
  }
}
/**
 * The standard errors a handler, a context or middleware may answer itself, whatever its contract lists. The others are
 * answered before any of them runs, or by reading a body.
 */
interface StandardOperationErrors {
  /** 400: the input breaks a rule its schema cannot state. `issues` says which fields to correct. */
  readonly INVALID_INPUT: (
    ...details: CreateArguments<StandardDefinitions['invalidInput']>
  ) => OperationError<'INVALID_INPUT'>;
  /** 402: the organization has no usage left for what the call would spend. */
  readonly USAGE_LIMIT_REACHED: () => OperationError<'USAGE_LIMIT_REACHED'>;
  /** 403: the caller may not do this, whatever the scopes of its token. */
  readonly FORBIDDEN: () => OperationError<'FORBIDDEN'>;
  /** 403: the organization has not turned on the features named in `features`. */
  readonly FEATURE_NOT_ENABLED: (
    ...details: CreateArguments<StandardDefinitions['featureNotEnabled']>
  ) => OperationError<'FEATURE_NOT_ENABLED'>;
  /** 429: too many requests. The caller waits the seconds `Retry-After` says. */
  readonly RATE_LIMITED: () => OperationError<'RATE_LIMITED'>;
  /** 500: nothing the caller can correct. An exception nobody caught answers it already. */
  readonly INTERNAL_ERROR: () => OperationError<'INTERNAL_ERROR'>;
  /** 502: a write may have been applied and its answer was lost. The caller reads the resource before it repeats it. */
  readonly OUTCOME_UNKNOWN: () => OperationError<'OUTCOME_UNKNOWN'>;
  /** 503: a service this one needs could not answer. The caller may try again. */
  readonly UPSTREAM_UNAVAILABLE: () => OperationError<'UPSTREAM_UNAVAILABLE'>;
  /** 504: a service this one needs did not answer in time. The caller may try again. */
  readonly UPSTREAM_TIMEOUT: () => OperationError<'UPSTREAM_TIMEOUT'>;
}
/** A function for each error, by its name in `errors.ts`, which is its code: so each keeps its comment and its place. */
type ErrorBuilders<Definitions, Code extends keyof Definitions> = {
  readonly [C in Code]: (...details: ErrorArguments<Definitions[C]>) => OperationError<C & string>;
};
/** The definition of the registered catalog that has this code. */
type DefinitionWithCode<Code> = {
  [K in keyof CatalogDefinitions]: CatalogDefinitions[K] extends { code: Code }
    ? CatalogDefinitions[K]
    : never;
}[keyof CatalogDefinitions];
/** The same for the errors that a `catalog` names otherwise than by their code. */
type BuildersByCode<Code extends string> = {
  readonly [C in Code]: (...details: ErrorArguments<DefinitionWithCode<C>>) => OperationError<C>;
};
/**
 * The errors a declaration may answer, by code: the ones it lists and the standard ones any operation may. Each builds
 * its error, with the data the code declares.
 */
export type OperationErrors<Listed extends string> = ErrorBuilders<
  CatalogDefinitions,
  Listed & keyof CatalogDefinitions
> &
  BuildersByCode<Exclude<Listed, keyof CatalogDefinitions>> &
  StandardOperationErrors;

/** A field a declaration names, or none when it leaves the field out (its type parameter stays `never`). */
type Field<K extends string, T> = [T] extends [never] ? unknown : Record<K, T>;
/** The fields of a declaration its types depend on, as it names them. */
type DeclaredFields<F, H, M, E, N, V = never> = Field<'errors', F> &
  Field<'events', V> &
  Field<'http', H> &
  Field<'mcp', M> &
  Field<'effect', E> &
  Field<'operationId', N>;

/** A route's byte body, read on demand once the route has admitted its target. */
export interface RouteBody {
  /** Reads the body, once. One the route may not accept, such as beyond its `maxBodyBytes`, throws its error. */
  read: () => Promise<Uint8Array<ArrayBuffer>>;
}

/** The `events` of a context, when they are the call's own: `context.ts` may prepare something else by that name. */
type CallEvents<C> = C extends { readonly events?: infer Held }
  ? EventSink extends Held
    ? 'events'
    : never
  : never;
/** Where a handler sends the events its contract declares. */
type DeclaredEvents<X> = X extends { events: infer Event }
  ? {
      /** Sends an event to a caller that asked for them, and is undefined for any other: `events?.send({ … })`. */
      readonly events?: EventSink<StaticDecode<SchemaOf<Event>>>;
    }
  : unknown;
/**
 * What a handler receives: the prepared context, its decoded input, `errors` and what its contract declares, a byte body or
 * events.
 */
export type HandlerArguments<C, I extends TSchema, X> = Omit<C, 'input' | 'body' | CallEvents<C>> & {
  /** The input, decoded against its schema. */
  readonly input: StaticDecode<I>;
  /** The errors it may answer, by code: `throw errors.TASK_NOT_FOUND()`. */
  readonly errors: OperationErrors<ListedErrors<X>>;
} & (X extends { http: { body: 'bytes' } } ? { readonly body: RouteBody } : unknown) &
  DeclaredEvents<X>;
/** What a handler answers: its output, at once or as a promise. */
export type HandlerAnswer<O extends TSchema> = StaticDecode<O> | Promise<StaticDecode<O>>;
/** The empty strict object a route answers when it declares no output. */
type NoOutput = TObject<Record<never, never>>;
/** The output schema a declaration stands for: the one it declares, or the empty object. */
type OutputSchema<O> = [O] extends [never] ? NoOutput : SchemaOf<O>;
/** A property no value has. */
declare const unanswerable: unique symbol;
/**
 * An answer no handler gives. The compiler reads a handler without arguments before it knows the `output`, as one that
 * declares none: this keeps `object: 'note'` the literal it is until the output is there to check it.
 */
interface KeptLiterals {
  readonly [unanswerable]: never;
  readonly [field: string]: '' | 0 | true | KeptLiterals;
}
/** What a handler that declares no output returns: nothing, or the empty object. A field reads what to do. */
// oxlint-disable-next-line typescript/no-invalid-void-type -- a route without output returns nothing.
type Nothing = Readonly<Record<string, 'declare this field in output'>> | KeptLiterals | void;
/** What a handler returns: its declared output or, when it declares none, nothing at all. */
type OutputValue<O> = [O] extends [never] ? Nothing : StaticDecode<SchemaOf<O>>;

/** The HTTP options a route may set: its path and method come from its filename. */
export type HandlerHttp = Omit<NonNullable<Exposure['http']>, 'method' | 'path'>;
/** Use the object form when a tool needs custom MCP hints. */
export interface HandlerMcp {
  /** The published tool name, in snake_case. */
  name: string;
  /** Whether repeating a call is safe; by default, as its HTTP method is (GET, PUT and DELETE are). */
  idempotent?: boolean;
  /**
   * Whether the tool reaches outside the service.
   *
   * @default true
   */
  openWorld?: boolean;
  /**
   * The feature whose organizations are not offered this tool, `unless: Feature.CALENDAR_SYNC`: the opposite of
   * `requires`. Another tool may then have the same name when it requires that feature.
   */
  unless?: FeatureName;
}
/** A route's contract contains its schemas and options. */
export interface HandlerOptions {
  /** The input schema, or its fields; none when the route takes no input. */
  input?: SchemaOrFields;
  /** The output schema, or its fields; none when the route answers the empty object. */
  output?: SchemaOrFields;
  /** A short human name: the OpenAPI `summary` and the MCP tool's title. Without one, the first sentence of the description. */
  title?: string;
  /** What the route does, for people and agents. Every route requires it. */
  description?: string;
  /** The OpenAPI tag that groups the route with its resource's other routes. */
  group?: string;
  /** The OpenAPI `operationId`. */
  operationId?: string;
  /**
   * The scopes the caller's token must grant, all of them by default; `false` for an operation any caller
   * reaches. By default, the scope its path names: `<namespace>:<resource>:read` or `:write`.
   */
  permissions?: import('../identity/auth').Permissions | false;
  /** Set to 'any' when one of several permissions is enough. Only valid with several. */
  scopeMatch?: import('../identity/scopes').ScopeMatch;
  /** The groups of the web client whose reads a successful call leaves stale, besides its own. */
  invalidates?: readonly string[];
  /** The schema of one event the route may send while it works, through `events.send(event)`, or its fields. */
  events?: SchemaOrFields;
  /**
   * Scopes the handler checks against `authority.scopes` for particular resources or fields, besides the one
   * that admits the call. A call without `authority` is refused with `FORBIDDEN`.
   */
  conditionalScopes?: readonly import('../identity/auth').ScopeName[];
  /**
   * The features the caller's organization must have enabled, as `features.ts` names them: one, `requires:
   * Feature.CALENDAR_SYNC`, or several, every one required.
   */
  requires?: FeatureName | readonly FeatureName[];
  /**
   * The access the caller must have to one resource, as `policy.ts` names it: `{ action: 'edit', resource:
   * 'project', id: 'projectId' }`, where `id` is the input field that identifies it. A denial is `FORBIDDEN`.
   */
  access?: AccessRule;
  /** Whether it reads, writes or deletes: by default, GET reads, DELETE deletes and the rest write. */
  effect?: OperationShape['effect'];
  /** The domain error codes it may answer, besides the standard ones. */
  errors?: readonly DomainCode[];
  /** The principal kinds it admits: every kind when omitted. */
  actorKinds?: Exposure['actorKinds'];
  /**
   * What a caller may present, such as `['session']` for one only a person in your own web app may call: any credential
   * when omitted. A caller of whom `verifier.ts` says none is refused.
   */
  credentials?: Exposure['credentials'];
  /** `true` publishes the route in the OpenAPI document and the Markdown references for agents. */
  openapi?: boolean;
  /** The HTTP options besides the path and method. */
  http?: HandlerHttp;
  /** Publish a named tool, e.g. `mcp: 'get_note'`. Omit for HTTP only. */
  mcp?: string | HandlerMcp | false;
  /** `true`, or `{ ttlMs }`: a call that outlasts one second may answer a task instead of its result. */
  task?: Exposure['task'];
  /** The largest request body it accepts, in bytes: its JSON body, or its byte body. */
  maxBodyBytes?: number;
  /** The largest output it answers, in bytes. By default, the application's limit. */
  maxOutputBytes?: number;
  /**
   * Whether its input and output keep fields without a description on purpose, such as those of a tool whose published
   * texts must not change. `nube check` refuses such a field in any other operation.
   */
  undescribedFields?: true;
  /** The usage a billable call is, sent to the application's meter once the call has answered. */
  meter?: OperationMeterInput<never, never, RegisteredMeterFeature>;
}

/** Every declaration `defineHandler` returned, so binding refuses any other value. */
const handlers = new WeakSet<object>();
/** Every declaration `defineTool` returned. */
const tools = new WeakSet<object>();

/**
 * A route as `defineHandler` declares it, before binding gives it a path and a method. `X` holds the fields
 * its types depend on; `C` is the context its handler expects, the registered one, which the base it binds
 * to must prepare.
 */
export interface HandlerDeclaration<
  I extends TSchema,
  O extends TSchema,
  X,
  C = RegisteredContext,
  Options = HandlerOptions,
> {
  /** The fields declared besides the schemas. */
  readonly options: Omit<Options, 'input' | 'output'>;
  /** The input schema; an empty strict object when none is declared. */
  readonly input: I;
  /** The output schema. */
  readonly output: O;
  /** Answers one call. */
  readonly handler: (args: HandlerArguments<C, I, X>) => HandlerAnswer<O>;
}

/**
 * A contract's `meter`: a feature the project lists, and functions of the contract's own output and decoded
 * input.
 */
type ContractMeter<I, O> = OperationMeterInput<
  Static<OutputSchema<O>>,
  StaticDecode<SchemaOf<I>>,
  RegisteredMeterFeature
>;

/** What a route and a tool state alike, with the types their handler reads. */
interface TypedContract<I, O, F, Handler> {
  /** The input schema, or its fields: `{ noteId: NoteId.schema }`. None when it takes no input. */
  input?: I;
  /** The output schema, or its fields. None when it answers the empty object. */
  output?: O;
  /** The errors of `errors.ts` it may answer, by code, besides the standard ones: `['NOTE_NOT_FOUND']`. */
  errors?: F;
  /** The usage a billable call is, sent to the application's meter once the call has answered. */
  meter?: ContractMeter<I, O>;
  /** The access the caller must have to the resource an input field identifies. */
  access?: AccessRule & {
    /** The input field that holds the id of the resource: `'noteId'`. */
    readonly id: AnyKey<Static<SchemaOf<I>>>;
  };
  /** Answers one call: its output, or a thrown `errors.CODE()`. */
  handler: Handler & OnlyDeclaredFields<Handler, O>;
}
/** What `defineHandler` takes: the route's contract and its handler. */
interface RouteContract<I, O, F, H, M, E, N, V, Handler>
  extends
    Omit<
      HandlerOptions,
      keyof TypedContract<I, O, F, Handler> | 'http' | 'mcp' | 'effect' | 'operationId' | 'events'
    >,
    TypedContract<I, O, F, Handler> {
  /** What the route does, for people and agents. */
  description: string;
  /** The HTTP options besides the path and method, which its file names: `{ successStatus: 201 }`. */
  http?: H & HandlerHttp & OnlyFieldsOf<HandlerHttp, H>;
  /** Publishes the same operation as an MCP tool, by its name: `mcp: 'get_note'`. */
  mcp?: M & (string | HandlerMcp | false) & OnlyFieldsOf<HandlerMcp, M>;
  /** Whether it reads, writes or deletes: by default, GET reads, DELETE deletes and the rest write. */
  effect?: E;
  /** The OpenAPI `operationId`, and its name in the client's types: by default, its method and path, such as `getNote`. */
  operationId?: N;
  /** The schema of one event the route may send while it works, through `events?.send(event)`, or its fields. */
  events?: V;
}

/** What a route or tool declares, once its types were checked. */
type DeclarationInput = HandlerOptions & { handler: (args: never) => unknown };

/** The fields routes and tools share; the compiler keeps this list complete. */
const SHARED_FIELDS = {
  input: true,
  output: true,
  title: true,
  description: true,
  group: true,
  permissions: true,
  scopeMatch: true,
  invalidates: true,
  conditionalScopes: true,
  requires: true,
  access: true,
  effect: true,
  errors: true,
  actorKinds: true,
  credentials: true,
  task: true,
  maxBodyBytes: true,
  maxOutputBytes: true,
  undescribedFields: true,
  meter: true,
} satisfies Record<keyof HandlerOptions & keyof ToolOptions, true>;
/** What routes and tools share: one object with the contract and its handler. */
const declare = (helperName: 'defineHandler' | 'defineTool', contract: DeclarationInput) => {
  const { handler, input, output, ...options } = contract;
  refuse(
    typeof handler !== 'function',
    `${helperName} needs a handler: ${helperName}({ ...contract, handler }).`
  );
  // A misspelled `permissions` or `actorKinds` would otherwise leave the operation on its default access.
  refuseUnknownFields(
    helperName,
    options,
    Object.keys(CONTRACT_FIELDS[helperName]),
    ' It also takes handler.'
  );
  const { description } = options;
  refuse(
    typeof description !== 'string' || !description.trim(),
    `${helperName} needs a description: a sentence that says what the operation does, for people and agents.`
  );
  const events = options.events && schemaOf(options.events);
  const declaration = Object.freeze({
    options: Object.freeze({ ...options, ...(events ? { events } : {}) }),
    input: schemaOf(input ?? {}),
    output: schemaOf(output ?? {}),
    handler: output === undefined ? async (args: never) => (await handler(args)) ?? {} : handler,
  });
  return declaration;
};

/** What each helper's contract may state, besides its handler. */
const CONTRACT_FIELDS = {
  defineHandler: {
    ...SHARED_FIELDS,
    operationId: true,
    openapi: true,
    http: true,
    mcp: true,
    events: true,
  } satisfies Record<keyof HandlerOptions, true>,
  defineTool: { ...SHARED_FIELDS, idempotent: true, openWorld: true, unless: true } satisfies Record<
    keyof ToolOptions,
    true
  >,
};

/**
 * A declaration's handler: the call's arguments in, its output out. It is a conditional type so that TypeScript
 * types the handler with the `output` it has read by then: a literal such as `object: 'note'` stays one, with no
 * `as const`, and a wrong field is reported where it is written.
 */
type RouteHandler<C, I, O, X> = [O] extends [infer Output]
  ? (args: HandlerArguments<C, SchemaOf<I>, X>) => OutputValue<Output> | Promise<OutputValue<Output>>
  : never;
/** Every key of a type, or of each member of a union. */
type AnyKey<T> = T extends unknown ? keyof T : never;
/** What a type holds in one key, or each member of a union that has it. */
type FieldOf<T, K> = T extends unknown ? (K extends keyof T ? T[K] : never) : never;
/** The rows of a list, or of each member of a union that is one. */
type RowOf<T> = T extends readonly (infer Row)[] ? Row : never;
/**
 * The fields of an answer that JSON sends. Symbols and methods are none: what a Durable Object answers carries
 * `Symbol.dispose`, and an instance of a class its functions.
 */
type SentKey<Answer> = {
  [K in keyof Answer & string]: Answer[K] extends (...args: never) => unknown ? never : K;
}[keyof Answer & string];
/** How many objects and lists deep the compiler looks into an answer. The check of each answer looks into them all. */
type Depth = [1, 1, 1, 1, 1, 1, 1, 1];
/**
 * The fields of an answer its output does not declare, by their path: `ownerEmail`, or `data.ownerEmail` for one in the
 * rows of a list. An object the output declares as something else is TypeScript's to report.
 */
type UndeclaredFields<Answer, Declared, Below extends readonly unknown[] = Depth> = unknown extends
  | Answer
  | Declared
  ? never
  : Below extends readonly [unknown, ...infer Rest]
    ? Answer extends readonly (infer Row)[]
      ? UndeclaredBelow<Row, RowOf<Declared>, Rest>
      : Answer extends object
        ? UndeclaredKeys<Answer, Extract<Declared, object>, Rest>
        : never
    : never;
/** `UndeclaredFields` of one object: its own, then those of the objects both it and its output hold. */
type UndeclaredKeys<Answer extends object, Declared, Below extends readonly unknown[]> = [Declared] extends [
  never,
]
  ? never
  : | Exclude<SentKey<Answer>, AnyKey<Declared>>
    | {
        [K in SentKey<Answer>]: `${K}.${UndeclaredBelow<Answer[K], FieldOf<Declared, K>, Below>}`;
      }[SentKey<Answer>];
/** `UndeclaredFields` of what a field or a list holds. One declared as `object` alone says nothing of its own. */
type UndeclaredBelow<Answer, Declared, Below extends readonly unknown[]> = [object] extends [Declared]
  ? never
  : UndeclaredFields<Answer, Declared, Below>;
/** Refuses a handler that answers a field its output does not declare, which would answer `INTERNAL_ERROR`. */
type OnlyDeclaredFields<H, O> = [O] extends [never]
  ? unknown
  : H extends (args: never) => infer Answer
    ? NamedFields<UndeclaredFields<Awaited<Answer>, OutputValue<O>>>
    : unknown;
/** The type no handler has, which names the fields; none for `any`, whose own mistake TypeScript reports where it is. */
type NamedFields<Undeclared> = [Undeclared] extends [never]
  ? unknown
  : unknown extends Undeclared
    ? unknown
    : { 'fields the output does not declare': Undeclared };

/** Declares a route: `defineHandler({ ...contract, handler })`. */
export type DeclareRoute<C> = <
  O extends SchemaOrFields = never,
  I extends SchemaOrFields = TObject<Record<never, never>>,
  const F extends readonly ListedCode[] = never,
  const H extends HandlerHttp = never,
  const M extends string | HandlerMcp | false = never,
  const E extends OperationShape['effect'] = never,
  const N extends string = never,
  V extends SchemaOrFields = never,
  Handler extends RouteHandler<C, I, O, DeclaredFields<F, H, M, E, N, V>> = RouteHandler<
    C,
    I,
    O,
    DeclaredFields<F, H, M, E, N, V>
  >,
>(
  contract: RouteContract<I, O, F, H, M, E, N, V, Handler>
) => HandlerDeclaration<SchemaOf<I>, OutputSchema<O>, DeclaredFields<F, H, M, E, N>, C>;

/** The fields a folder's middleware adds to what its handlers receive, read from what it passes to `next`. */
export type MiddlewareData<M> = M extends { handler: (...args: never[]) => infer R }
  ? Extract<Awaited<R>, Continued<object>>['fields']
  : never;

/** A continuation is opaque to the operation. Its type carries the fields added by the folder. */
interface Continued<D extends object> {
  /** What `next` was given, which the handler receives. */
  readonly fields: D;
  /** What the operation answered, which middleware may not read: its type depends on the route. */
  readonly value: unknown;
}
/** What `defineMiddleware` takes. */
export interface FolderMiddleware<C = RegisteredContext> {
  /** The codes of `errors.ts` it may answer, which every operation under its folder then may. */
  errors?: readonly string[];
  /** Runs around each call under its folder: it adds fields to what the handler receives, `next({ … })`, or throws an error. */
  handler: (
    context: Omit<C, 'input'> & {
      /** The call's checked input. Read only the parameters of the folder's path, which every route below it takes. */
      input: Readonly<Record<string, string>>;
      /** The errors of `errors.ts`, to throw one `errors` lists, and the standard ones a handler may answer. */
      errors: OperationErrors<DomainCode>;
    },
    next: <D extends object>(fields: D) => Promise<Continued<D>>
  ) => Promise<Continued<object>>;
}
/**
 * Declares, as the default export of a `_middleware.ts`, what runs around every operation under its folder.
 *
 * @see [.agents/skills/nube/references/routes.md](https://github.com/getarbol/nube/blob/main/.agents/skills/nube/references/routes.md)
 * @example
 * // routes/v1/notes/$noteId/_middleware.ts
 * export default defineMiddleware({
 *   errors: ['NOTE_NOT_FOUND'],
 *   async handler({ auth, db, input, errors }, next) {
 *     const note = await findNote(db, auth.organizationId, input.noteId);
 *     if (!note) {
 *       throw errors.NOTE_NOT_FOUND();
 *     }
 *     return await next({ note });
 *   },
 * });
 */
export const defineMiddleware = <const M extends FolderMiddleware>(
  middleware: M & FolderMiddleware & OnlyFieldsOf<FolderMiddleware, M>
): M => {
  refuseUnknownFields('defineMiddleware', middleware, ['errors', 'handler']);
  refuse(
    typeof middleware.handler !== 'function',
    'defineMiddleware needs a handler: defineMiddleware({ handler: (context, next) => next({ … }) }).'
  );
  return Object.freeze(middleware);
};

/** Declares a route: the one function behind every type `defineHandler` has. */
const route = (contract: DeclarationInput) => {
  const declared = declare('defineHandler', contract);
  handlers.add(declared);
  return declared;
};
/** The generated import specializes the context with the middleware in this folder and its parents. */
export const routeDeclarations = <D extends object>(): DeclareRoute<RegisteredContext & D> =>
  route as unknown as DeclareRoute<RegisteredContext & D>;
/**
 * Declares, as the default export of a file in `routes/v1/`, the route that file is: its contract and the handler that
 * answers it. The file names its path and method; `mcp` makes the same operation a tool.
 *
 * @see [docs/guides/api-first.md](https://github.com/getarbol/nube/blob/main/docs/guides/api-first.md#1-write-the-contract)
 * @example
 * export default defineHandler({
 *   description: 'Find one note.',
 *   permissions: [Scope.NOTES_READ],
 *   input: { noteId: NoteId.schema },
 *   output: Note,
 *   errors: ['NOTE_NOT_FOUND'],
 *   handler: ({ auth, db, input }) => findNote(db, auth.organizationId, input.noteId),
 * });
 */
export const defineHandler: DeclareRoute<RegisteredContext> = routeDeclarations<object>();
/**
 * A tool's scope defaults to `<namespace>:<file>:read` for a read and `<namespace>:<file>:write` otherwise,
 * the file being the tool's file name without its extension.
 */
export interface ToolOptions extends Omit<
  HandlerOptions,
  'description' | 'effect' | 'operationId' | 'http' | 'mcp' | 'openapi' | 'events'
> {
  /** What the tool does, for the agents that choose it. */
  description: string;
  /** Whether it reads, writes or deletes: its MCP hints and default scope follow it. */
  effect: OperationShape['effect'];
  /** Whether repeating a call is safe; by default, only a read is. */
  idempotent?: boolean;
  /**
   * Whether the tool reaches outside the service.
   *
   * @default true
   */
  openWorld?: boolean;
  /**
   * The feature whose organizations are not offered this tool, `unless: Feature.CALENDAR_SYNC`: the opposite of
   * `requires`. Another tool may then have the same name when it requires that feature.
   */
  unless?: FeatureName;
}

/** A tool as `defineTool` declares it, before binding names it after its file; `X` and `C` as for a route. */
export interface ToolDeclaration<
  I extends TSchema,
  O extends TSchema,
  X,
  C = RegisteredContext,
> extends HandlerDeclaration<I, O, X, C, ToolOptions> {}

/** What binding knows of a tool from its contract: the errors it may answer and its effect. */
type ToolFields<F, E> = DeclaredFields<F, never, never, E, never>;
/** What `defineTool` takes: the tool's contract and its handler. */
interface ToolContract<I, O, F, E, Handler>
  extends
    Omit<ToolOptions, keyof TypedContract<I, O, F, Handler> | 'effect'>,
    TypedContract<I, O, F, Handler> {
  /** Whether it reads, writes or deletes: its MCP hints and default scope follow it. */
  effect: E;
}
/** A tool's handler, with the context and the errors of its contract. */
type ToolHandler<I, O, F, E> = RouteHandler<RegisteredContext, I, O, ToolFields<F, E>>;

/**
 * Declares, as the default export of a file in `mcp/tools/`, a tool that only MCP serves. Its file names it:
 * `find-notes.ts` is `find_notes`. For one that HTTP serves too, state `mcp` in its route.
 *
 * @see [docs/guides/mcp.md](https://github.com/getarbol/nube/blob/main/docs/guides/mcp.md#give-agents-a-standalone-tool)
 * @example
 * // mcp/tools/find-notes.ts
 * export default defineTool({
 *   description: 'Find the notes that mention a text.',
 *   effect: 'read',
 *   permissions: [Scope.NOTES_READ],
 *   input: { text: t.String({ description: 'What the notes mention.' }) },
 *   output: List(Note),
 *   handler: ({ auth, db, input }) => findNotes(db, auth.organizationId, input.text),
 * });
 */
export function defineTool<
  const E extends OperationShape['effect'],
  O extends SchemaOrFields = never,
  I extends SchemaOrFields = TObject<Record<never, never>>,
  const F extends readonly ListedCode[] = never,
  Handler extends ToolHandler<I, O, F, E> = ToolHandler<I, O, F, E>,
>(
  contract: ToolContract<I, O, F, E, Handler>
): ToolDeclaration<SchemaOf<I>, OutputSchema<O>, ToolFields<F, E>>;
export function defineTool(contract: DeclarationInput): unknown {
  const declaration = declare('defineTool', contract);
  tools.add(declaration);
  return declaration;
}

/** Whether a module's default export came from `defineHandler`. */
export const isHandlerDeclaration = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && handlers.has(value);
/** Whether a module's default export came from `defineTool`. */
export const isToolDeclaration = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && tools.has(value);

/** What preparing a call's context receives: the verified invocation and `errors`. */
export type ContextArguments<E = RegisteredEnv> = Invocation<E> & {
  /** The errors that end the call instead of preparing its context: `throw errors.FORBIDDEN()`. */
  readonly errors: OperationErrors<DomainCode>;
};
/** Every declaration `defineContext` returned. */
const contexts = new WeakSet<object>();
/** The context every handler receives, as `defineContext` declares it; `E` is the registered bindings. */
export interface ContextDeclaration<D, E = RegisteredEnv> {
  /** Prepares one call's context from its invocation. */
  readonly prepare: (args: ContextArguments<E>) => D | Promise<D>;
}

/**
 * Declares, as `context.ts`'s default export, what every handler receives besides the invocation.
 *
 * @see [docs/guides/database.md](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#give-every-handler-a-db)
 * @example
 * // context.ts
 * export default defineContext(({ env }) => ({ db: database(env.DATABASE) }));
 */
export const defineContext = <D extends object>(
  prepare: (args: ContextArguments) => D | Promise<D>
): ContextDeclaration<D> => {
  refuse(
    typeof prepare !== 'function',
    'defineContext takes the function that prepares each call: defineContext(({ env }) => ({ … })).'
  );
  const declaration = Object.freeze({ prepare });
  contexts.add(declaration);
  return declaration;
};
/** The context a `context.ts` declaration prepares: the invocation and its values. */
export type PreparedContext<T> = T extends ContextDeclaration<infer D, infer E> ? Invocation<E> & D : never;
/** Whether `context.ts`'s default export came from `defineContext`. */
export const isContextDeclaration = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && contexts.has(value);

/** The token fields an application states in code, as `verifier.ts` declares them; the rest are configuration. */
export type AuthOptions<E = RegisteredEnv> = Pick<
  TokenPolicy<E>,
  | 'principal'
  | 'accessToken'
  | 'apiKey'
  | 'issuerScopes'
  | 'checkScopes'
  | 'challenge'
  | 'resourceMetadataUrl'
  | 'resources'
>;
/** The fields `verifier.ts` states: code. The issuer, its keys and the audience are configuration. */
const AUTH_FIELDS: ReadonlySet<string> = new Set([
  'principal',
  'accessToken',
  'apiKey',
  'issuerScopes',
  'checkScopes',
  'challenge',
  'resourceMetadataUrl',
  'resources',
]);
/**
 * Declares, as `verifier.ts`'s default export, the code of the token policy. Nube tells the credential
 * apart itself: a JWT is verified against the configured issuer and `principal`, when given, reads the caller
 * from its claims, for an issuer with claims of its own, or `accessToken` verifies it whole, for a provider with
 * several issuers; any other credential, such as an API key, goes to `apiKey`, which checks it with the service that
 * issued it and answers the caller or `null`. The issuer, its
 * keys and the audience stay in configuration: any of them here throws a TypeError rather than overriding it. A package
 * that several projects share names the environment it reads: `defineAuth<IdentityEnv>(…)`.
 *
 * @see [docs/guides/authentication-and-scopes.md](https://github.com/getarbol/nube/blob/main/docs/guides/authentication-and-scopes.md#map-another-issuers-claims)
 * @example
 * // verifier.ts
 * export default defineAuth({
 *   principal(claims) {
 *     const caller = principalOf(claims);
 *     return caller && typeof claims.tenant === 'string' ? { ...caller, organizationId: claims.tenant } : null;
 *   },
 * });
 */
export const defineAuth = <E = RegisteredEnv, const A extends AuthOptions<E> = AuthOptions<E>>(
  auth: A & OnlyFieldsOf<AuthOptions, A>
): A => {
  refuseUnknownFields(
    'defineAuth',
    auth,
    AUTH_FIELDS,
    ' The issuer, its keys and the audience are tokens in nube.config.ts.'
  );
  return Object.freeze(auth);
};
