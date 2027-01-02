/**
 * What a project declares: `defineHandler` for a route, `defineTool` for a tool only MCP serves,
 * `defineContext` and `defineAuth`.
 */
import type { Static, TObject, TSchema } from 'typebox';

import type { CreateArguments, ErrorDefinition, StandardDefinitions, standardErrors } from '../errors/errors';
import type { FailureWait, OperationError } from '../errors/operation-error';
import type { StandardCode } from '../errors/standard';
import type { EventSink } from '../execution/events';
import type { FeatureName } from '../execution/features';
import type { MeterFeature, OperationMeterInput } from '../execution/metering';
import type { AccessRule } from '../execution/policy';
import type { TokenPolicy } from '../identity/admission';
import { refuse, refuseUnknownFields } from '../internal/checks';
import type { OnlyKnownFields } from '../internal/checks';
import { toContractSchema } from '../schemas/contract';
import type { ContractSchema, SchemaOrFields } from '../schemas/contract';
import type { StaticDecode, StaticEncode } from '../schemas/json-schema';
import type { Page } from '../schemas/page';
import type { ListQuery, TList } from '../schemas/pagination';
import type { TSearchResult } from '../schemas/search';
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
/** How long is left, which goes with an error that says to wait and with no other. */
type WaitArguments<Definition> = Definition extends { retryAfter: number } ? [wait?: FailureWait] : [];
/** What building an error takes: the data its definition declares, when it has some, and the wait. */
type BuilderArguments<Definition extends ErrorDefinition> = [
  ...data: CreateArguments<Definition>,
  ...wait: WaitArguments<Definition>,
];
/** The same, or any data when codes are untyped. */
type ErrorArguments<Definition> = string extends CatalogCode
  ? [data?: Readonly<Record<string, unknown>>, wait?: FailureWait]
  : BuilderArguments<Extract<Definition, ErrorDefinition>>;
/** One of the standard errors, which any declaration may answer. */
type StandardBuilder<Name extends keyof StandardDefinitions> = (
  ...details: BuilderArguments<StandardDefinitions[Name]>
) => OperationError<StandardDefinitions[Name]['code']>;
/** The domain errors a contract lists. */
type ListedErrors<X> = X extends { errors: readonly (infer C extends string)[] } ? C : never;

/**
 * The standard errors a handler, a context or middleware may answer itself, whatever its contract lists. The
 * others are answered before any of them runs, or by reading a body.
 */
interface StandardOperationErrors {
  /** 400: the input breaks a rule its schema cannot state. `issues` says which fields to correct. */
  readonly INVALID_INPUT: StandardBuilder<'invalidInput'>;
  /** 402: the organization has no usage left for what the call would spend. */
  readonly USAGE_LIMIT_REACHED: StandardBuilder<'usageLimitReached'>;
  /** 403: the caller may not do this, whatever the scopes of its token. */
  readonly FORBIDDEN: StandardBuilder<'forbidden'>;
  /** 403: the organization has not turned on the features named in `features`. */
  readonly FEATURE_NOT_ENABLED: StandardBuilder<'featureNotEnabled'>;
  /** 429: too many requests. The caller waits the seconds `Retry-After` says. */
  readonly RATE_LIMITED: StandardBuilder<'rateLimited'>;
  /** 500: nothing the caller can correct. An exception nobody caught answers it already. */
  readonly INTERNAL_ERROR: StandardBuilder<'internal'>;
  /**
   * 502: a write may have been applied and its answer was lost. The caller reads the resource before it
   * repeats it.
   */
  readonly OUTCOME_UNKNOWN: StandardBuilder<'outcomeUnknown'>;
  /** 503: a service this one needs could not answer. The caller may try again. */
  readonly UPSTREAM_UNAVAILABLE: StandardBuilder<'upstreamUnavailable'>;
  /** 504: a service this one needs did not answer in time. The caller may try again. */
  readonly UPSTREAM_TIMEOUT: StandardBuilder<'upstreamTimeout'>;
}
/**
 * A function for each error, by its name in `errors.ts`, which is its code: so each keeps its comment and its
 * place.
 */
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
 * The errors a declaration may answer, by code: the ones it lists and the standard ones any operation may.
 * Each builds its error, with the data the code declares.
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

/**
 * The `events` of a context, when they are the call's own: `context.ts` may prepare something else by that
 * name.
 */
type CallEvents<C> = C extends { readonly events?: infer Held }
  ? EventSink extends Held
    ? 'events'
    : never
  : never;
/** Where a handler sends the events its contract declares. */
type DeclaredEvents<X> = X extends { events: infer Event }
  ? {
      /**
       * Sends an event to a caller that asked for them, and is undefined for any other: `events?.send({ …
       * })`.
       */
      readonly events?: EventSink<StaticDecode<ContractSchema<Event>>>;
    }
  : unknown;
/** Whether an input has the fields of a `ListQuery`, which asks for pages. */
type AsksPages<I extends TSchema> = [
  keyof Pick<ListQuery, 'limit' | 'startingAfter' | 'endingBefore'>,
] extends [keyof StaticDecode<I>]
  ? true
  : false;
/** The page that a `ListQuery` asks for. */
type AskedPage<I extends TSchema> =
  StaticDecode<I> extends { startingAfter?: infer Id }
    ? {
        /**
         * Which rows to read, for the query: `findMany({ ...page, where: { ...page.where, organizationId }
         * })`.
         */
        readonly page: Page<Extract<Id, string>>;
      }
    : never;
/**
 * What a handler receives: the prepared context, its decoded input, `errors` and what its contract declares,
 * a page, a byte body or events.
 */
export type HandlerArguments<C, I extends TSchema, X> = Omit<
  C,
  'input' | 'body' | CallEvents<C> | (AsksPages<I> extends true ? 'page' : never)
> & {
  /** The input, decoded against its schema. */
  readonly input: StaticDecode<I>;
  /** The errors it may answer, by code: `throw errors.TASK_NOT_FOUND()`. */
  readonly errors: OperationErrors<ListedErrors<X>>;
} & (AsksPages<I> extends true ? AskedPage<I> : unknown) &
  (X extends { http: { body: 'bytes' } } ? { readonly body: RouteBody } : unknown) &
  DeclaredEvents<X>;
/**
 * An output with its dates in `Temporal` or, whole, as JSON has it: what a store or a Durable Object holds
 * goes out as it is.
 */
type Answered<O extends TSchema> =
  StaticEncode<O> extends StaticDecode<O> ? StaticDecode<O> : StaticDecode<O> | StaticEncode<O>;
/** The name that an `object` field always has, which no table stores. */
type FixedName<T> = T extends { object: infer Name extends string }
  ? string extends Name
    ? never
    : 'object'
  : never;
/**
 * What a store or another API holds of a value: an instant as a `Date` or text, a day as text and no
 * `object`.
 */
type Stored<T> = T extends Temporal.Instant
  ? T | Date | string
  : T extends Temporal.PlainDate
    ? T | string
    : T extends readonly (infer Item)[]
      ? readonly Stored<Item>[]
      : T extends object
        ? { [K in keyof T as Exclude<K, FixedName<T>>]: Stored<T[K]> } & {
            [K in keyof T as Extract<K, FixedName<T>>]?: T[K];
          }
        : T;
/** The items of a page, as their schema has them or as a store does. */
type Rows<Item extends TSchema> = readonly (Answered<Item> | Stored<StaticDecode<Item>>)[];
/**
 * What a list or a search may answer in place of its whole output, which Nube completes: its page or, when it
 * takes a `ListQuery`, the rows of its query.
 */
type PageAnswer<I extends TSchema, O> =
  O extends TList<infer Item>
    ?
        | { object?: 'list'; data: Rows<Item>; hasMore: boolean }
        | (AsksPages<I> extends true ? Rows<Item> : never)
    : O extends TSearchResult<infer Item>
      ? {
          object?: 'search_result';
          data: Rows<Item>;
          hasMore?: boolean;
          nextPage: string | null | undefined;
          totalCount?: number;
        }
      : never;
/** What a handler answers: its output, or what Nube completes of a page, at once or as a promise. */
export type HandlerAnswer<I extends TSchema, O extends TSchema> =
  | Answered<O>
  | PageAnswer<I, O>
  | Promise<Answered<O> | PageAnswer<I, O>>;
/** The empty strict object a route answers when it declares no output. */
type NoOutput = TObject<Record<never, never>>;
/** The output schema a declaration stands for: the one it declares, or the empty object. */
type OutputSchema<O> = [O] extends [never] ? NoOutput : ContractSchema<O>;
/** A property no value has. */
declare const unanswerable: unique symbol;
/** An answer no handler gives, which keeps `object: 'note'` a literal until the `output` checks it. */
interface KeptLiterals {
  readonly [unanswerable]: never;
  readonly [field: string]: '' | 0 | true | KeptLiterals;
}
/** What a handler that declares no output returns: nothing, or the empty object. A field reads what to do. */
// A route without output returns nothing.
type Nothing = Readonly<Record<string, 'declare this field in output'>> | KeptLiterals | void;
/** What a handler returns: its declared output, what Nube completes of a page or, with no output, nothing. */
type OutputValue<I, O> = [O] extends [never]
  ? Nothing
  : Answered<ContractSchema<O>> | PageAnswer<ContractSchema<I>, ContractSchema<O>>;

/** The HTTP options a route may set: its path and method come from its filename. */
export type HandlerHttp = Omit<NonNullable<Exposure['http']>, 'method' | 'path'>;
/** Use the object form when a tool needs custom MCP hints. */
export interface HandlerMcp {
  /** The published tool name, in snake_case. By default, the operation's: `getNote` is `get_note`. */
  name?: string;
  /** Whether repeating a call is safe; by default, as its HTTP method is (GET, PUT and DELETE are). */
  idempotent?: boolean;
  /**
   * Whether the tool reaches outside the service.
   *
   * @default true
   */
  openWorld?: boolean;
  /**
   * The feature whose organizations are not offered this tool, `unless: Feature.CALENDAR_SYNC`: the opposite
   * of `requires`. Another tool may then have the same name when it requires that feature.
   */
  unless?: FeatureName;
}
/** A route's contract contains its schemas and options. */
export interface HandlerOptions {
  /** The input schema, or its fields; none when the route takes no input. */
  input?: SchemaOrFields;
  /** The output schema, or its fields; none when the route answers the empty object. */
  output?: SchemaOrFields;
  /**
   * A short human name: the OpenAPI `summary` and the MCP tool's title. Without one, the first sentence of
   * the description.
   */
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
  /** The groups of the web client that a page reads again after the call, besides its own. */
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
   * 'project', id: 'projectId' }`, where `id` is the input field that identifies it. A denial is
   * `FORBIDDEN`.
   */
  access?: AccessRule;
  /** Whether it reads, writes or deletes: by default, GET reads, DELETE deletes and the rest write. */
  effect?: OperationShape['effect'];
  /** The domain error codes it may answer, besides the standard ones. */
  errors?: readonly DomainCode[];
  /** The principal kinds it admits: every kind when omitted. */
  actorKinds?: Exposure['actorKinds'];
  /**
   * What a caller may present, such as `['session']` for one only a person in your own web app may call: any
   * credential when omitted. A caller of whom `auth.ts` says none is refused.
   */
  credentials?: Exposure['credentials'];
  /** `true` publishes the route in the OpenAPI document and the Markdown references for agents. */
  openapi?: boolean;
  /** The HTTP options besides the path and method. */
  http?: HandlerHttp;
  /**
   * `true` publishes the route as an MCP tool too, with the operation's name: `getNote` is `get_note`. A text
   * names it otherwise. Omit for HTTP only.
   */
  mcp?: string | HandlerMcp | boolean;
  /** `true`, or `{ ttlMs }`: a call that outlasts one second may answer a task instead of its result. */
  task?: Exposure['task'];
  /** The largest request body it accepts, in bytes: its JSON body, or its byte body. */
  maxBodyBytes?: number;
  /** The largest output it answers, in bytes. By default, the application's limit. */
  maxOutputBytes?: number;
  /**
   * Whether its input and output keep fields without a description on purpose, such as those of a tool whose
   * published texts must not change. `nube check` refuses such a field in any other operation.
   */
  undescribedFields?: true;
  /** The usage a billable call is, sent to the application's meter once the call has answered. */
  meter?: OperationMeterInput<never, never, RegisteredMeterFeature>;
}

/** Every declaration `defineHandler` returned, so binding refuses any other value. */
const handlers = new WeakSet<object>();
/** Every declaration `defineTool` returned. */
const tools = new WeakSet<object>();

/** A route as `defineHandler` declares it, before its file gives it a path and a method. */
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
  readonly handler: (args: HandlerArguments<C, I, X>) => HandlerAnswer<I, O>;
}

/**
 * A contract's `meter`: a feature the project lists, and functions of the contract's own output and decoded
 * input.
 */
type ContractMeter<I, O> = OperationMeterInput<Static<OutputSchema<O>>, StaticDecode<ContractSchema<I>>>;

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
    readonly id: AnyKey<Static<ContractSchema<I>>>;
  };
  /** Answers one call: its output, or a thrown `errors.CODE()`. */
  handler: Handler & OnlyDeclaredFields<Handler, I, O>;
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
  http?: H & HandlerHttp & OnlyKnownFields<HandlerHttp, H>;
  /**
   * `true` publishes the same operation as an MCP tool, with its name: `getNote` is `get_note`. A text names
   * it otherwise, `mcp: 'read_note'`.
   */
  mcp?: M & (string | HandlerMcp | boolean) & OnlyKnownFields<HandlerMcp, M>;
  /** Whether it reads, writes or deletes: by default, GET reads, DELETE deletes and the rest write. */
  effect?: E;
  /**
   * The OpenAPI `operationId`, and its name in the client's types: by default, its method and path, such as
   * `getNote`.
   */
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
    `${helperName} needs a handler: ${helperName}({ ...contract, handler }).`,
  );
  // A misspelled `permissions` or `actorKinds` would otherwise leave the operation on its default access.
  refuseUnknownFields(
    helperName,
    options,
    Object.keys(CONTRACT_FIELDS[helperName]),
    ' It also takes handler.',
  );
  const { description } = options;
  refuse(
    typeof description !== 'string' || !description.trim(),
    `${helperName} needs a description: a sentence that says what the operation does, for people and agents.`,
  );
  const events = options.events && toContractSchema(options.events);
  const declaration = Object.freeze({
    options: Object.freeze({ ...options, ...(events ? { events } : {}) }),
    input: toContractSchema(input ?? {}),
    output: toContractSchema(output ?? {}),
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
 * A declaration's handler. A conditional type, so its literals stay literals and a wrong field is reported
 * where it is written.
 */
type RouteHandler<C, I, O, X> = [O] extends [infer Output]
  ? (
      args: HandlerArguments<C, ContractSchema<I>, X>,
    ) => OutputValue<I, Output> | Promise<OutputValue<I, Output>>
  : never;
/** Every key of a type, or of each member of a union. */
type AnyKey<T> = T extends unknown ? keyof T : never;
/** What a type holds in one key, or each member of a union that has it. */
type FieldValue<T, K> = T extends unknown ? (K extends keyof T ? T[K] : never) : never;
/** The rows of a list, or of each member of a union that is one. */
type ListRow<T> = T extends readonly (infer Row)[] ? Row : never;
/**
 * The fields of an answer that JSON sends. Symbols and methods are none: what a Durable Object answers
 * carries `Symbol.dispose`, and an instance of a class its functions.
 */
type SentKey<Answer> = {
  [K in keyof Answer & string]: Answer[K] extends (...args: never) => unknown ? never : K;
}[keyof Answer & string];
/**
 * How many objects and lists deep the compiler looks into an answer. The check of each answer looks into them
 * all.
 */
type Depth = [1, 1, 1, 1, 1, 1, 1, 1];
/** The fields of an answer that its output does not declare, by their path: `data.ownerEmail`. */
type UndeclaredFields<Answer, Declared, Below extends readonly unknown[] = Depth> = unknown extends
  | Answer
  | Declared
  ? never
  : Below extends readonly [unknown, ...infer Rest]
    ? Answer extends readonly (infer Row)[]
      ? UndeclaredBelow<Row, ListRow<Declared>, Rest>
      : Answer extends object
        ? UndeclaredKeys<Answer, Extract<Declared, object>, Rest>
        : never
    : never;
/** `UndeclaredFields` of one object: its own, then those of the objects both it and its output hold. */
type UndeclaredKeys<Answer extends object, Declared, Below extends readonly unknown[]> = [Declared] extends [
  never,
]
  ? never
  :
      | Exclude<SentKey<Answer>, AnyKey<Declared>>
      | {
          [K in SentKey<Answer>]: `${K}.${UndeclaredBelow<Answer[K], FieldValue<Declared, K>, Below>}`;
        }[SentKey<Answer>];
/** `UndeclaredFields` of what a field or a list holds. One declared as `object` alone says nothing of its own. */
type UndeclaredBelow<Answer, Declared, Below extends readonly unknown[]> = [object] extends [Declared]
  ? never
  : UndeclaredFields<Answer, Declared, Below>;
/** Refuses a handler that answers a field its output does not declare, which would answer `INTERNAL_ERROR`. */
type OnlyDeclaredFields<H, I, O> = [O] extends [never]
  ? unknown
  : H extends (args: never) => infer Answer
    ? NamedFields<UndeclaredFields<Awaited<Answer>, OutputValue<I, O>>>
    : unknown;
/**
 * The type no handler has, which names the fields; none for `any`, whose own mistake TypeScript reports where
 * it is.
 */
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
  const M extends string | HandlerMcp | boolean = never,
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
  contract: RouteContract<I, O, F, H, M, E, N, V, Handler>,
) => HandlerDeclaration<ContractSchema<I>, OutputSchema<O>, DeclaredFields<F, H, M, E, N>, C>;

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
  /**
   * Runs around each call under its folder: it adds fields to what the handler receives, `next({ … })`, or
   * throws an error.
   */
  handler: (
    context: Omit<C, 'input'> & {
      /**
       * The call's checked input. Read only the parameters of the folder's path, which every route below it
       * takes.
       */
      input: Readonly<Record<string, string>>;
      /** The errors of `errors.ts`, to throw one `errors` lists, and the standard ones a handler may answer. */
      errors: OperationErrors<DomainCode>;
    },
    next: <D extends object>(fields: D) => Promise<Continued<D>>,
  ) => Promise<Continued<object>>;
}
/**
 * Declares, as the default export of a `_middleware.ts`, what runs around every operation under its folder.
 *
 * @example
 *   // routes/v1/notes/$noteId/_middleware.ts
 *   export default defineMiddleware({
 *     errors: ['NOTE_NOT_FOUND'],
 *     async handler({ auth, db, input, errors }, next) {
 *       const note = await findNote(db, auth.organizationId, input.noteId);
 *       if (!note) {
 *         throw errors.NOTE_NOT_FOUND();
 *       }
 *       return await next({ note });
 *     },
 *   });
 *
 * @see [.agents/skills/nube/references/routes.md](https://github.com/getarbol/nube/blob/main/.agents/skills/nube/references/routes.md)
 */
export const defineMiddleware = <const M extends FolderMiddleware>(
  middleware: M & FolderMiddleware & OnlyKnownFields<FolderMiddleware, M>,
): M => {
  refuseUnknownFields('defineMiddleware', middleware, ['errors', 'handler']);
  refuse(
    typeof middleware.handler !== 'function',
    'defineMiddleware needs a handler: defineMiddleware({ handler: (context, next) => next({ … }) }).',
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
 * The route that a file of `routes/v1/` is: its contract and its handler. The file names its path and method;
 * `mcp` makes it a tool too.
 *
 * @example
 *   export default defineHandler({
 *     description: 'Find one note.',
 *     permissions: [Scope.NOTES_READ],
 *     input: { noteId: NoteId.schema },
 *     output: Note,
 *     errors: ['NOTE_NOT_FOUND'],
 *     handler: ({ auth, db, input }) => findNote(db, auth.organizationId, input.noteId),
 *   });
 *
 * @see [docs/guides/api-first.md](https://github.com/getarbol/nube/blob/main/docs/guides/api-first.md#1-write-the-contract)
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
   * The feature whose organizations are not offered this tool, `unless: Feature.CALENDAR_SYNC`: the opposite
   * of `requires`. Another tool may then have the same name when it requires that feature.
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

/** Declares a tool: `defineTool({ ...contract, handler })`. */
type DeclareTool = <
  const E extends OperationShape['effect'],
  O extends SchemaOrFields = never,
  I extends SchemaOrFields = TObject<Record<never, never>>,
  const F extends readonly ListedCode[] = never,
  Handler extends ToolHandler<I, O, F, E> = ToolHandler<I, O, F, E>,
>(
  contract: ToolContract<I, O, F, E, Handler>,
) => ToolDeclaration<ContractSchema<I>, OutputSchema<O>, ToolFields<F, E>>;

/** Declares a tool: the one function behind every type `defineTool` has. */
const tool = (contract: DeclarationInput) => {
  const declaration = declare('defineTool', contract);
  tools.add(declaration);
  return declaration;
};

/**
 * Declares, as the default export of a file in `mcp/tools/`, a tool that only MCP serves. Its file names it:
 * `find-notes.ts` is `find_notes`. For one that HTTP serves too, state `mcp` in its route.
 *
 * @example
 *   // mcp/tools/find-notes.ts
 *   export default defineTool({
 *     description: 'Find the notes that mention a text.',
 *     effect: 'read',
 *     permissions: [Scope.NOTES_READ],
 *     input: { text: t.String({ description: 'What the notes mention.' }) },
 *     output: List(Note),
 *     handler: ({ auth, db, input }) => findNotes(db, auth.organizationId, input.text),
 *   });
 *
 * @see [docs/guides/mcp.md](https://github.com/getarbol/nube/blob/main/docs/guides/mcp.md#give-agents-a-standalone-tool)
 */
export const defineTool: DeclareTool = tool as unknown as DeclareTool;

/** Whether a module's default export came from `defineHandler`. */
export const isHandlerDeclaration = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && handlers.has(value);
/** Whether a module's default export came from `defineTool`. */
export const isToolDeclaration = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && tools.has(value);

/**
 * What a function of `lib/` takes from the operation that calls it: all that its handler receives, less the
 * input, and the errors it may throw. An operation that calls one and does not list its `errors` does not
 * compile. A function that a Workflow or a cron calls too takes what it uses: `Pick<Context, 'env'>`.
 *
 * @example
 *   // lib/notes/notes.ts
 *   export const getNote = async ({ auth, db, errors }: Context<'NOTE_NOT_FOUND'>, noteId: string) => {
 *     const note = await findNote(db, auth.organizationId, noteId);
 *     if (!note) {
 *       throw errors.NOTE_NOT_FOUND();
 *     }
 *     return note;
 *   };
 *
 * @see [Divide by resource](https://github.com/getarbol/nube/blob/main/.agents/skills/nube/references/project.md#divide-by-resource)
 */
export type Context<Code extends ListedCode = never> = Omit<
  HandlerArguments<RegisteredContext, TSchema, unknown>,
  'input' | 'errors'
> & {
  /** The errors it may throw, by code: `throw errors.NOTE_NOT_FOUND()`. */
  readonly errors: OperationErrors<Code>;
};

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
 * @example
 *   // context.ts
 *   export default defineContext(({ env }) => ({ db: database(env.DATABASE) }));
 *
 * @see [docs/guides/database.md](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#give-every-handler-a-db)
 */
export const defineContext = <D extends object>(
  prepare: (args: ContextArguments) => D | Promise<D>,
): ContextDeclaration<D> => {
  refuse(
    typeof prepare !== 'function',
    'defineContext takes the function that prepares each call: defineContext(({ env }) => ({ … })).',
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

/** The token fields an application states in code, as `auth.ts` declares them; the rest are configuration. */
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
/** The fields `auth.ts` states: code. The issuer, its keys and the audience are configuration. */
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
 * What only this project's sign-in needs, in `auth.ts`: `principal` reads the caller from a JWT's claims,
 * `accessToken` verifies a whole one and `apiKey` checks a key.
 *
 * @example
 *   // auth.ts
 *   export default defineAuth({
 *     principal(claims) {
 *       const caller = readPrincipal(claims);
 *       return caller && typeof claims.tenant === 'string'
 *         ? { ...caller, organizationId: claims.tenant }
 *         : null;
 *     },
 *   });
 *
 * @see [docs/guides/authentication-and-scopes.md](https://github.com/getarbol/nube/blob/main/docs/guides/authentication-and-scopes.md#map-another-issuers-claims)
 */
export const defineAuth = <E = RegisteredEnv, const A extends AuthOptions<E> = AuthOptions<E>>(
  auth: A & OnlyKnownFields<AuthOptions, A>,
): A => {
  refuseUnknownFields(
    'defineAuth',
    auth,
    AUTH_FIELDS,
    ' The issuer, its keys and the audience are tokens in nube.config.ts.',
  );
  return Object.freeze(auth);
};
