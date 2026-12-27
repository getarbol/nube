/** Public, build-time metadata feeds the browser without loading Worker modules. */
import { queryOptions, infiniteQueryOptions, mutationOptions, skipToken } from '@tanstack/react-query';
import type { InfiniteData, MutationFunctionContext, QueryClient, SkipToken } from '@tanstack/react-query';
import type { Static, TArray, TIntersect, TObject, TRecord, TSchema, TTuple, TUnion } from 'typebox';

import type { StandardCode } from '../core/errors/standard';
import type { TaskOperations } from '../core/execution/tasks';
import { readJsonResponse, mediaType } from '../core/http/json';
import { isInputHeaderName, isPathParameterValue, operationPathParameters } from '../core/http/paths';
import { matchesScopes } from '../core/identity/scopes';
import { isRecord } from '../core/internal/checks';
import { isRequestId } from '../core/internal/identifiers';
import { untilAborted } from '../core/internal/wait';
import { pointerSegments } from '../core/schemas/json-schema';

/** What a method of the client says of who may call it. */
export interface ScopedMethod {
  /** The scopes it asks for, none when it asks for no scope. */
  readonly permissions: readonly string[];
  /** Whether one of them is enough, or all are needed. */
  readonly scopeMatch: 'any' | 'all';
}

/**
 * Whether the scopes a person holds admit them to a method of the client, to hide a button they cannot use. The API decides
 * either way, and a check of one resource can still refuse the call.
 *
 * @example
 * const mayEdit = can(me.permissions, api.notes.update);
 */
export const can = (
  /** What they hold, wildcards included, as a handler reads it in `auth.permissions`. */
  permissions: readonly string[],
  /** The method, such as `api.notes.update`. One that asks for no scope admits everybody signed in. */
  method: ScopedMethod
): boolean => !method.permissions.length || matchesScopes(method.permissions, permissions, method.scopeMatch);

/** A caller can cancel a request before its deadline, including while its response is streaming. */
export interface CallOptions {
  /**
   * The longest this call waits, in milliseconds, its answer included. It is not repeated.
   *
   * @default 30_000
   */
  timeoutMs?: number;
  /** Aborting it stops the call, which then throws the signal's own reason. */
  signal?: AbortSignal;
}
/** Options of one call to a byte operation: the bytes and the transfer's two moments. */
export interface BinaryCallOptions extends CallOptions {
  /** Sent with its own type, unless a header field of the input names the content type. */
  body: Blob | Uint8Array<ArrayBuffer>;
  /** 0 when sending begins, 1 after a success response; not byte progress. */
  onUploadProgress?: (share: 0 | 1) => void;
}

/** One field of the input to correct: where it is, as the API points at it and as a path, and what was expected. */
interface FieldIssue {
  /** The field as the API names it, an RFC 6901 pointer into the input: `/address/city`. */
  pointer: string;
  /** What was expected, in English and without the value: for a developer. */
  detail: string;
  /** The rule it breaks, when the API says it: what a form translates. */
  code?: string;
  /** The same field as a form library takes it: `['address', 'city']`. */
  path: readonly string[];
}
/** What a problem says of its kind, the same in every occurrence. */
interface Problem {
  /** The URI that identifies it, which may be a page a developer can read. */
  type: string;
  /** Its HTTP status. */
  status: number;
  /** Whether the same call may succeed later. */
  retryable: boolean;
}
/** What a call throws when the API answers a problem: branch on its `code`, which is its `message` too, and word it. */
export class ClientError<C extends string = string> extends Error {
  /** What to branch on: it never changes. */
  readonly code: C;
  /** What the contract says of that code. */
  readonly problem: Problem;
  /** The call in the service's logs: show it to whoever asks for help. */
  readonly requestId: string;
  /** The fields to correct, of an `INVALID_INPUT`; empty for any other error. */
  readonly issues: readonly FieldIssue[];
  /** What the error's `dataSchema` declares, as the OpenAPI document says; `undefined` for an error that declares none. */
  readonly data: unknown;

  constructor(
    code: C,
    problem: Problem,
    /** What this one answer said. */
    occurrence: Pick<ClientError, 'requestId'> & Partial<Pick<ClientError, 'issues' | 'data'>>
  ) {
    super(code);
    this.name = 'ClientError';
    this.code = code;
    this.problem = problem;
    this.requestId = occurrence.requestId;
    this.issues = occurrence.issues ?? [];
    this.data = occurrence.data;
  }
  /** The HTTP status it answered. */
  get status() {
    return this.problem.status;
  }
  /** Whether the same call may succeed later. A query already asked once more. */
  get retryable() {
    return this.problem.retryable;
  }
}
/** What a page gives the client: who calls, and how its requests travel. */
export interface ClientOptions {
  /** Where the API answers: without it, the origin that served the page. */
  origin?: string;
  /**
   * The access token of the person signed in, or null when nobody is: the call fails with `UNAUTHORIZED` and sends
   * nothing.
   */
  getAccessToken: (request: {
    /**
     * True after the API refused the token the page holds: with a new one the call is sent once more, and with null or
     * the same one it stays refused.
     */
    forceRefresh: boolean;
  }) => Promise<string | null>;
  /** The cache a write refreshes. Without it, that of the `QueryClientProvider` the mutation runs under. */
  queryClient?: QueryClient;
  /** Asked at each call: aborting what it answered stops every call since, as when the person signs out. */
  signal?: () => AbortSignal;
  /** The fetch every request goes through: the global one, or a test's Worker. */
  fetch?: typeof fetch;
  /** May add headers; the method, URL, body and bearer stay the client's. It runs for each request of a call. */
  beforeRequest?: (request: Request) => void | Promise<void>;
  /** Hears each answer, a refused token's too, before the client reads it. */
  afterResponse?: (response: Response, request: Request) => void | Promise<void>;
  /**
   * The largest JSON answer read, in bytes: 1 MiB. An attachment may have 16 MiB.
   *
   * @default 1_048_576
   */
  maxResponseBytes?: number;
}
/** What the generated contract says of one route. */
interface Description {
  /** The scopes a caller needs; none for an operation any signed-in caller may call. */
  permissions?: readonly string[];
  /** Whether it needs all of them or any. */
  scopeMatch?: 'any' | 'all';
  /** Its method in the client, `getNote`. */
  name: string;
  /** Its HTTP method. */
  method: string;
  /** Its path below the base, `/v1/notes/{noteId}`. */
  path: string;
  /** The JSON Schema of its input, by which each field goes to the path, the query, a header or the body. */
  input: unknown;
  /** `bytes` when the body is a file and not JSON. */
  body?: string;
  /** The input fields a header carries, with the header's name. */
  headers?: Readonly<Record<string, string>>;
  /** `attachment` when it answers a file. */
  response?: string;
  /** The groups whose reads its success makes old, besides its own. */
  invalidates: readonly string[];
  /** The codes it may answer, besides the standard ones. */
  errors: readonly string[];
  /** `read` for what a query asks; anything else is a mutation. */
  effect: string;
}
/** The operations of a resource by method, beside the resources below it, which a project with `resourceNames` has. */
interface ResourceRoutes {
  readonly [name: string]: Description | ResourceRoutes;
}
/** The generated contract: the routes by group and method name, the problems by code, and where the API is served. */
interface Contract {
  /** The operations, by group and method name. */
  groups: Readonly<Record<string, ResourceRoutes>>;
  /** Every error the API answers, by code. */
  problems: Readonly<Record<string, Problem>>;
  /** The path the API is served under. */
  base: string;
}
/** What the client's types read of a route: its schemas, as the file that declares it exports them. */
interface DeclaredRoute {
  /** The schema of what it takes. */
  readonly input: TSchema;
  /** The schema of what it answers. */
  readonly output: TSchema;
}
/** The routes no file of the project declares: those Nube adds to read and to cancel a task. */
export type AddedRoutes = TaskOperations;
/** One route as the generated client types it. An interface, so a page pays only for the routes it names. */
export interface ClientRoute<D extends DeclaredRoute, R extends Description> {
  /** What it takes, as the app sends it: a field with a default may be left out, and one of the path is text. */
  input: WireInput<D['input'], R['input'], PathField<R['path']>>;
  /** What it answers: its output, or the Response of an attachment. */
  output: R extends { response: 'attachment' } ? Response : Static<D['output']>;
  /** The method that calls it. */
  method: Method<ClientRoute<D, R>['input'], ClientRoute<D, R>['output'], R>;
}
/** The fields a path carries: `noteId` in `/v1/notes/{noteId}`. */
type PathField<P> = P extends `${string}{${infer Name}}${infer Rest}` ? Name | PathField<Rest> : never;
/** The JSON Schema of a value that holds others, any of which may have a default. */
type HoldsSchemas =
  | Record<'properties', unknown>
  | Record<'anyOf', unknown>
  | Record<'allOf', unknown>
  | Record<'items', unknown>
  | Record<'patternProperties', unknown>;
/**
 * What a schema `T` takes as the browser sends it. `S` is its JSON Schema, which knows the defaults, and `P` the path
 * fields, which are text.
 */
type WireInput<T extends TSchema, S, P extends string = never> = S extends HoldsSchemas
  ? T extends TObject<infer Schemas>
    ? S extends { properties: infer Fields }
      ? {
          [K in keyof WireFields<Static<T>, Schemas, Fields, P>]: WireFields<
            Static<T>,
            Schemas,
            Fields,
            P
          >[K];
        }
      : Static<T>
    : T extends TUnion<infer Choices>
      ? S extends { anyOf: infer Written }
        ? WireEach<Choices, Written, P>[number]
        : Static<T>
      : T extends TTuple<infer Positions>
        ? S extends { items: infer Written }
          ? WireEach<Positions, Written>
          : Static<T>
        : T extends TArray<infer Item>
          ? S extends { items: infer Written }
            ? Static<T> extends infer List
              ? { [K in keyof List]: WireInput<Item, Written> }
              : never
            : Static<T>
          : T extends TRecord<string, infer Held>
            ? S extends { patternProperties: infer Written }
              ? { [K in keyof Static<T>]: WireInput<Held, Written[keyof Written]> }
              : Static<T>
            : T extends TIntersect<infer Parts>
              ? S extends { allOf: infer Written }
                ? AllOf<WireEach<Parts, Written>>
                : Static<T>
              : Static<T>
  : Static<T>;
/** A value that is every one of a list. */
type AllOf<Parts> = Parts extends [infer Part, ...infer Rest] ? Part & AllOf<Rest> : unknown;
/** What each schema of a list takes. */
type WireEach<Schemas extends TSchema[], Written, P extends string = never> = {
  [N in keyof Schemas]: WireInput<Schemas[N], N extends keyof Written ? Written[N] : unknown, P>;
};
/** The fields of an object: those that keep what they say of being left out, and those with a default. */
type WireFields<I, Schemas, Written, P extends string> = {
  [K in keyof I as K extends DefaultField<Written> ? never : K]: WireField<I, Schemas, Written, P, K>;
} & {
  [K in keyof I as K extends DefaultField<Written> ? K : never]?: WireField<I, Schemas, Written, P, K>;
};
/** The fields whose schema has a default. */
type DefaultField<Written> = {
  [K in keyof Written]: Written[K] extends { default: unknown } ? K : never;
}[keyof Written];
/** One field: text in the path, what its schema takes when it holds others, or the value it is. */
type WireField<I, Schemas, Written, P extends string, K extends keyof I> = K extends P
  ? string
  : K extends keyof Schemas & keyof Written
    ? Written[K] extends HoldsSchemas
      ? WireInput<Extract<Schemas[K], TSchema>, Written[K]>
      : I[K]
    : I[K];
/** One route as the page calls it, with what TanStack Query takes: a read's query, or a write's mutation. */
type Method<I, O, R extends Description> = (R extends { body: 'bytes' }
  ? (input: I, options: BinaryCallOptions) => Promise<O>
  : (input: I, options?: CallOptions) => Promise<O>) & {
  /** Its JSON Schema, for a form that builds itself. */
  input: R['input'];
  /** Organization scopes only. A resource check or a conditional field can still refuse a call. */
  readonly permissions: R extends { permissions: infer S } ? S : readonly string[];
  /** Whether it needs all of them or any. */
  readonly scopeMatch: R extends { scopeMatch: infer Match } ? Match : 'any' | 'all';
} & (R extends { body: 'bytes' } ? unknown : Cached<I, O, R>);
/** What TanStack Query takes of a route. An upload has none: its bytes and its progress are options of each call. */
type Cached<I, O, R extends Description> = R['effect'] extends 'read'
  ? Pick<ReturnType<typeof queries<I, O, R['errors'][number]>>, 'queryOptions'> &
      ('hasMore' extends keyof O
        ? Pick<ReturnType<typeof queries<I, O, R['errors'][number]>>, 'infiniteQueryOptions'>
        : object)
  : {
      /** For `useMutation`: once it succeeds, the reads of its group and of `invalidates` are asked again. */
      mutationOptions: () => ReturnType<typeof mutation<I, O, R['errors'][number]>>;
    };

/** The call one route makes. */
type Action<I, O> = (input: I, options?: CallOptions) => Promise<O>;
/** A read's options for Query, or those of a query that waits, from `skipToken`, until the page knows what to ask. */
interface ReadOptions<I, O, E> {
  (input: I): ReturnType<typeof readOptions<O, E>>;
  (input: I | SkipToken): ReturnType<typeof waitingOptions<O, E>>;
}
/** One more try for a read that failed for a moment: a declared refusal, such as one not found, answers the same twice. */
const retryOnce = (failures: number, error: unknown): boolean =>
  failures < 1 && (!(error instanceof ClientError) || error.retryable);
/** The options of a read that asks. */
const readOptions = <O, E>(queryKey: readonly unknown[], ask: (signal: AbortSignal) => Promise<O>) =>
  queryOptions<O, E>({ queryKey, queryFn: ({ signal }) => ask(signal), retry: retryOnce });
/** The options of a read that waits for its input. */
const waitingOptions = <O, E>(queryKey: readonly unknown[]) =>
  queryOptions<O, E>({ queryKey, queryFn: skipToken, retry: retryOnce });

/** The fields that say which page a call asks for, which its pages fill: those of a list, or that of a search. */
type PageField<I> = 'startingAfter' extends keyof I ? 'startingAfter' | 'endingBefore' : 'page';
/** What the pages of a list and of a search say, of which `nextPage` is the search's. */
interface Page {
  data: readonly { id?: unknown }[];
  hasMore: boolean;
  nextPage?: string | null;
}
/** The field of a route's input that asks for the next page. */
const pagedBy = (input: unknown): 'startingAfter' | 'page' => {
  const fields = isRecord(input) && isRecord(input.properties) ? input.properties : {};
  return 'page' in fields && !('startingAfter' in fields) ? 'page' : 'startingAfter';
};

/** What TanStack Query takes of a read: its query and, for a list, its pages. */
const queries = <I, O, C extends string>(group: string, route: Description, action: Action<I, O>) => ({
  /** For `useQuery` or `ensureQueryData`; `skipToken` waits until the page knows what to ask. */
  queryOptions: ((input: I | SkipToken) =>
    input === skipToken
      ? waitingOptions([group, route.name])
      : readOptions([group, route.name, input], (signal) => action(input as I, { signal }))) as ReadOptions<
    I,
    O,
    ClientError<C | StandardCode>
  >,
  /** The pages of a list, each after the last item's id, or of a search, each its `nextPage`, while `hasMore` is true. */
  infiniteQueryOptions: (input: Omit<I, PageField<I>>) =>
    infiniteQueryOptions<
      O,
      ClientError<C | StandardCode>,
      InfiniteData<O>,
      readonly unknown[],
      string | undefined
    >({
      queryKey: [group, route.name, 'pages', input],
      queryFn: ({ pageParam, signal }) =>
        action({ ...input, [pagedBy(route.input)]: pageParam } as I, { signal }),
      initialPageParam: undefined,
      getNextPageParam: (page) => {
        const { data: shown, hasMore, nextPage } = page as Page;
        const next = nextPage === undefined ? shown.at(-1)?.id : nextPage;
        return hasMore && typeof next === 'string' ? next : undefined;
      },
      retry: retryOnce,
    }),
});

/** What TanStack Query takes of a write: once it succeeds, the reads of its group and of `invalidates` are asked again. */
const mutation = <I, O, C extends string>(
  group: string,
  route: Description,
  action: Action<I, O>,
  client?: QueryClient
) =>
  mutationOptions<O, ClientError<C | StandardCode>, I>({
    mutationKey: [group, route.name],
    mutationFn: (input) => action(input),
    retry: false,
    async onSuccess(_answer, _variables, _context, mutationContext) {
      const cache = client ?? mutationContext.client;
      await Promise.all(
        [group, ...route.invalidates].map((resource) => cache.invalidateQueries({ queryKey: [resource] }))
      );
    },
  });

/** How long a call may take, its response included, unless it says otherwise. */
const TIMEOUT_MS = 30_000;
/** The largest answer, problem and file read. */
const DEFAULT_MAX_RESPONSE_BYTES = 1024 * 1024;
const MAX_FAILURE_BYTES = 16 * 1024;
const MAX_ATTACHMENT_BYTES = 16 * 1024 * 1024;
/** How one operation travels over HTTP. */
interface Route {
  method: string;
  path: string;
  parameters: string[];
  /** Input field → request header, for a byte operation's metadata. */
  headers: Record<string, string>;
  bytes: boolean;
  attachment: boolean;
}
/** A prepared request: its URL, headers and body, and the byte transfer's options when it sends bytes. */
interface Prepared {
  url: URL;
  headers: Headers;
  body: BodyInit | undefined;
  upload: BinaryCallOptions | undefined;
}

/** Whether a value travels as text by itself. */
const isScalar = (value: unknown): value is string | number | boolean =>
  typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value);

/** One input field as the text of a query string or a header, which the service reads back as the same value. */
const fieldText = (field: string, value: unknown): string => {
  if (isScalar(value)) {
    return String(value);
  }
  const entries: unknown[] = Array.isArray(value) ? value : [];
  if (!entries.length || !entries.every((entry) => isScalar(entry) && /^[^,]+$/.test(String(entry)))) {
    throw new TypeError(
      `${field}: a query or header value is text, a finite number, a boolean, or a list of them with no empty text and no comma. Leave the field out to send none.`
    );
  }
  return entries.join(',');
};

/** Whether a value is a range, `{ gte: '2026-01-01' }`, and not an object of a class, such as a `Temporal` date. */
const isRange = (value: unknown): value is Record<string, unknown> =>
  isRecord(value) && Object.getPrototypeOf(value) === Object.prototype;

/** Each field with a value, and a range as a field for each bound: `createdAt[gte]`. */
const sentFields = (fields: [string, unknown][]): [string, unknown][] =>
  fields
    .flatMap(([field, value]) =>
      isRange(value)
        ? Object.entries(value).map(([bound, edge]): [string, unknown] => [`${field}[${bound}]`, edge])
        : [[field, value] satisfies [string, unknown]]
    )
    .filter(([, value]) => value !== undefined);

/** Writes each field in the header the route names for it, or else in the URL's query string. */
const writeFields = (route: Route, url: URL, rest: [string, unknown][]): Headers => {
  const headers = new Headers();
  for (const [field, value] of sentFields(rest)) {
    const text = fieldText(field, value);
    const header = route.headers[field];
    if (header) {
      headers.set(header, text);
    } else {
      url.searchParams.set(field, text);
    }
  }
  return headers;
};

/** A byte operation's request: the bytes as its body, and its other fields as headers or query. */
const prepareBytes = (
  route: Route,
  url: URL,
  rest: [string, unknown][],
  options: CallOptions | undefined
): Prepared => {
  const upload = options as BinaryCallOptions | undefined;
  if (!(upload?.body instanceof Blob || upload?.body instanceof Uint8Array)) {
    throw new TypeError(
      'A byte operation takes the bytes in its second argument: { body }, a Blob or a Uint8Array.'
    );
  }
  const headers = writeFields(route, url, rest);
  if (!headers.has('content-type')) {
    const type = upload.body instanceof Blob ? upload.body.type : '';
    headers.set('content-type', type || 'application/octet-stream');
  }
  return { url, headers, body: upload.body, upload };
};

/** The service URL of one route, its path fields filled in and encoded. */
const routeUrl = (route: Route, input: Record<string, unknown>, serviceUrl: (path: string) => URL): URL => {
  let { path } = route;
  for (const parameter of route.parameters) {
    const sent = input[parameter];
    if (!isPathParameterValue(sent)) {
      throw new TypeError(
        `${parameter}: a path value is text that is not empty, without slashes, dot segments or control characters.`
      );
    }
    path = path.replace(`{${parameter}}`, encodeURIComponent(sent));
  }
  return serviceUrl(path);
};

/** The call's URL, headers and body: path fields in the path, the rest in the query, headers or JSON body. */
const prepareRequest = (
  route: Route,
  input: Record<string, unknown>,
  options: CallOptions | undefined,
  serviceUrl: (path: string) => URL
): Prepared => {
  const url = routeUrl(route, input, serviceUrl);
  const rest = Object.entries(input).filter(([field]) => !route.parameters.includes(field));
  if (route.bytes) {
    return prepareBytes(route, url, rest, options);
  }
  if (route.method === 'GET' || route.method === 'DELETE') {
    return { url, headers: writeFields(route, url, rest), body: undefined, upload: undefined };
  }
  const headers = new Headers({ 'content-type': 'application/json' });
  const body = JSON.stringify(Object.fromEntries(rest));
  return { url, headers, body, upload: undefined };
};

/** An attachment's answer: the Response itself, once its declared length is within bounds. */
const attachmentAnswer = (response: Response) => {
  // shortcut: the declared length bounds the attachment, and the browser's HTTP framing holds the body to
  // it; add a counting stream if a caller ever reads attachments from an untrusted fetch.
  const length = Number(response.headers.get('content-length') ?? Number.NaN);
  if (!Number.isSafeInteger(length) || length < 0 || length > MAX_ATTACHMENT_BYTES) {
    throw new Error('Invalid attachment length.');
  }
  return response;
};
/** One entry of a problem's `errors`, or null for one that points nowhere a form can follow. */
const decodeIssue = (issue: unknown): FieldIssue | null => {
  if (
    !isRecord(issue) ||
    typeof issue.pointer !== 'string' ||
    issue.pointer.length > 256 ||
    typeof issue.detail !== 'string' ||
    issue.detail.length > 256
  ) {
    return null;
  }
  const { pointer, detail, code } = issue;
  if ((pointer !== '' && !pointer.startsWith('/')) || /~(?![01])/.test(pointer)) {
    return null;
  }
  const path = pointerSegments(pointer);
  if (path.some((part) => ['__proto__', 'constructor', 'prototype'].includes(part))) {
    return null;
  }
  return { pointer, path, detail, ...(typeof code === 'string' ? { code } : {}) };
};
/** An unexpected body keeps its response status and correlation id, never its untrusted text. */
const refusal = (response: Response, body: unknown, problems: Contract['problems']) => {
  const id = response.headers.get('x-request-id');
  const requestId = isRequestId(id) ? id : '';
  if (
    mediaType(response.headers.get('content-type')) === 'application/problem+json' &&
    isRecord(body) &&
    typeof body.code === 'string'
  ) {
    const known = problems[body.code];
    if (
      known &&
      body.status === response.status &&
      known.status === body.status &&
      known.type === body.type
    ) {
      const issues = Array.isArray(body.errors)
        ? body.errors
            .slice(0, 100)
            .map(decodeIssue)
            .filter((part) => part !== null)
        : [];
      return new ClientError(body.code, known, { requestId, issues, data: body.data });
    }
  }
  const unexpected = new ClientError(
    'INTERNAL_ERROR',
    { status: response.status, type: 'about:blank', retryable: false },
    { requestId }
  );
  return unexpected;
};

/** Registered fields alone can receive a correction. Everything else remains in the form summary. */
export const formIssues = (
  /** What the call threw. */
  error: ClientError,
  /** The fields the form shows, by the names it gives them: `address.city`. */
  registered: ReadonlySet<string>
) => {
  const fields: Record<string, string> = Object.create(null);
  const summary: string[] = [];
  for (const issue of error.issues) {
    const name = issue.path
      .map((part, index) => (/^\d+$/.test(part) ? `[${part}]` : (index ? '.' : '') + part))
      .join('');
    if (name && registered.has(name) && issue.path.every((part) => !/[.[\]]/.test(part))) {
      fields[name] ??= issue.detail;
    } else if (!summary.includes(issue.detail)) {
      summary.push(issue.detail);
    }
  }
  return { fields, summary };
};

/** What the API says of a call without a token, for a contract written by hand that does not. */
const NOBODY: Problem = { type: 'about:blank', status: 401, retryable: false };

/** Whether the API refused the token itself: a project's own error cannot take this code, whatever its status. */
const isTokenRefusal = (error: unknown): boolean =>
  error instanceof ClientError && error.code === 'UNAUTHORIZED';

/** Sends each call with the token the page holds, and once more with another when the API refuses it. */
const tokenBearer = ({ problems }: Contract, options: ClientOptions) => {
  let renewal: Promise<string | null> | undefined;
  /** Another token than the refused one, if any: the one the page holds by now, or a new one, asked for once. */
  const renewed = async (refused: string): Promise<string | null> => {
    const held = await options.getAccessToken({ forceRefresh: false });
    if (held !== refused) {
      return held;
    }
    renewal ??= options.getAccessToken({ forceRefresh: true }).finally(() => {
      renewal = undefined;
    });
    const token = await renewal;
    return token === refused ? null : token;
  };
  return async <T>(send: (token: string) => Promise<T>, signal: AbortSignal): Promise<T> => {
    const token = await untilAborted(options.getAccessToken({ forceRefresh: false }), signal);
    if (!token) {
      throw new ClientError('UNAUTHORIZED', problems.UNAUTHORIZED ?? NOBODY, { requestId: '' });
    }
    try {
      return await send(token);
    } catch (error) {
      const other = isTokenRefusal(error) ? await untilAborted(renewed(token), signal) : null;
      if (!other) {
        throw error;
      }
      return await send(other);
    }
  };
};

/** What every route of one client shares: its contract, the page's options and whose token its calls carry. */
interface Connection {
  contract: Contract;
  options: ClientOptions;
  withToken: ReturnType<typeof tokenBearer>;
}

/** The method of one route: it sends a call and reads its answer, and carries what TanStack Query takes. */
const operation = (group: string, description: Description, { contract, options, withToken }: Connection) => {
  const origin = options.origin ?? globalThis.location.origin;
  const route: Route = {
    method: description.method,
    path: description.path,
    parameters: operationPathParameters(description.path),
    bytes: description.body === 'bytes',
    attachment: description.response === 'attachment',
    headers: description.headers ?? {},
  };
  if (Object.values(route.headers).some((name) => !isInputHeaderName(name))) {
    throw new TypeError('Invalid input header');
  }
  const base = new URL(contract.base, origin);
  const prefix = base.pathname.replace(/\/$/u, '');
  const serviceUrl = (path: string) => new URL(`${prefix}${path}`, base.origin);
  const transport = options.fetch ?? fetch;
  /** Sends one request after the hooks: they add headers, never the bearer, method, body or deadline. */
  const send = async (url: URL, token: string, init: RequestInit & { signal: AbortSignal }) => {
    const { signal } = init;
    const request = new Request(url, { ...init, redirect: 'manual', credentials: 'omit', cache: 'no-store' });
    await untilAborted(Promise.resolve(options.beforeRequest?.(request)), signal);
    for (const [header, value] of new Headers(init.headers)) {
      request.headers.set(header, value);
    }
    request.headers.set('authorization', `Bearer ${token}`);
    const response = await untilAborted(
      transport(url, {
        ...init,
        headers: Object.fromEntries(request.headers),
        redirect: 'manual',
        credentials: 'omit',
        cache: 'no-store',
      }),
      signal
    );
    await untilAborted(Promise.resolve(options.afterResponse?.(response, request)), signal);
    return response;
  };
  /** Sends a prepared call with this token and reads its answer, or throws what it was refused with. */
  const exchange = async ({ url, headers, body }: Prepared, token: string, signal: AbortSignal) => {
    const init = { method: route.method, signal, headers, ...(body === undefined ? {} : { body }) };
    const response = await send(url, token, init);
    if (route.attachment && response.ok) {
      return attachmentAnswer(response);
    }
    const maxBytes = options.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES;
    const limit = response.ok ? maxBytes : Math.min(maxBytes, MAX_FAILURE_BYTES);
    const answerBody = await readJsonResponse(response, { signal, maxBytes: limit });
    signal.throwIfAborted();
    if (!response.ok || !answerBody.ok || !isRecord(answerBody.value)) {
      throw refusal(response, answerBody.ok ? answerBody.value : undefined, contract.problems);
    }
    return answerBody.value;
  };
  const call = async (input: Record<string, unknown>, callOptions?: CallOptions) => {
    const timeout = callOptions?.timeoutMs ?? TIMEOUT_MS;
    if (!Number.isSafeInteger(timeout) || timeout <= 0 || timeout > 2_147_483_647) {
      throw new RangeError('Expected a positive timeout in milliseconds within the platform timer range.');
    }
    const signals = [AbortSignal.timeout(timeout), options.signal?.(), callOptions?.signal];
    const signal = AbortSignal.any(signals.filter((entry): entry is AbortSignal => entry !== undefined));
    signal.throwIfAborted();
    const prepared = prepareRequest(route, input, callOptions, serviceUrl);
    prepared.upload?.onUploadProgress?.(0);
    const answer = await withToken((token) => exchange(prepared, token, signal), signal);
    prepared.upload?.onUploadProgress?.(1);
    return answer;
  };
  const operationClient = Object.assign(call, {
    input: description.input,
    permissions: Object.freeze([...(description.permissions ?? [])]),
    scopeMatch: description.scopeMatch ?? 'any',
  });
  if (route.bytes) {
    return operationClient;
  }
  return Object.assign(
    operationClient,
    description.effect === 'read'
      ? queries(group, description, call)
      : { mutationOptions: () => mutation(group, description, call, options.queryClient) }
  );
};

/** Whether what a group has by a name is one route, and not a resource with routes of its own. */
const isDescription = (named: Description | ResourceRoutes): named is Description =>
  typeof named.path === 'string';

/** The methods of a resource and the resources below it. Their queries belong to the group, which a write asks again whole. */
const resourceClient = (
  group: string,
  routes: ResourceRoutes,
  connection: Connection
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(routes).map(([name, named]) => [
      name,
      isDescription(named) ? operation(group, named, connection) : resourceClient(group, named, connection),
    ])
  );

/**
 * The client of a contract: a method per route, by group, as the generated module types them. The `queryKey` of a group
 * names all that is kept of its reads.
 */
export const clientOf = <Api>(contract: Contract, options: ClientOptions): Api => {
  const connection = { contract, options, withToken: tokenBearer(contract, options) };
  return Object.fromEntries(
    Object.entries(contract.groups).map(([name, routes]) => [
      name,
      { queryKey: [name], ...resourceClient(name, routes, connection) },
    ])
  ) as Api;
};

/** Why the API did not answer what a page asked: its HTTP status (0 when unreachable) and its stable code. */
export type ClientProblem = {
  /** The HTTP status, or 0 when no answer came. */
  status: number;
  /** What to branch on; `UNREACHABLE` when no answer came. */
  code: string;
};

/** An API read: its data, or the problem that stopped it. A page shows the problem, never an empty result. */
export type Outcome<T> =
  | {
      /** What it answered. */
      data: T;
      problem: null;
    }
  | {
      data: null;
      /** Why there is no data. */
      problem: ClientProblem;
    };

/** An inline form or a recording control must show a refusal without losing the user's edits or audio. */
export const submit = async <T>(action: Promise<T>): Promise<Outcome<T>> => {
  try {
    const answer = await action;
    return { data: answer, problem: null };
  } catch (error) {
    if (error instanceof ClientError) {
      return { data: null, problem: error };
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }
    return { data: null, problem: { status: 0, code: 'UNREACHABLE' } };
  }
};
/**
 * A write's `onSuccess` that teaches the cache only when the API accepted it: a refused write answers its
 * problem and changes nothing.
 */
export const whenAccepted =
  <T, V>(learn: (data: T, client: QueryClient, variables: V) => unknown) =>
  (answer: Outcome<T>, variables: V, onMutateResult: unknown, context: MutationFunctionContext) => {
    if (answer.problem) {
      return undefined;
    }
    return learn(answer.data, context.client, variables);
  };

/** The queue of writes to one record. */
export const oneAtATime = (
  /** What the record is, `note`. */
  kind: string,
  /** Its id. */
  id: string
) => ({
  id: `${kind}:${id}`,
});

// The page of this site that an address from outside names, such as the one a sign-in returns to.
export { localPath } from '../core/http/local-path';
export { reloadIfReplaced } from './reload';
