/** Public, build-time metadata feeds the browser without loading Worker modules. */
import { queryOptions, infiniteQueryOptions, mutationOptions, skipToken } from '@tanstack/react-query';
import type { InfiniteData, MutationFunctionContext, QueryClient, SkipToken } from '@tanstack/react-query';

import type { OperationShape } from '../core/application/manifest';
import type { STANDARD_ERRORS } from '../core/errors/standard';
import { readJsonResponse, mediaType } from '../core/http/json';
import { isInputHeaderName, isPathParameterValue, operationPathParameters } from '../core/http/paths';
import { isRecord } from '../core/internal/checks';
import { isRequestId } from '../core/internal/identifiers';
import { untilAborted } from '../core/internal/wait';
import { pointerSegments } from '../core/schemas/json-schema';
import type { Static } from '../schemas';

/** The part of an application the client's types read: its operations. `typeof app` satisfies it. */
export interface ClientManifest {
  operations: Record<string, OperationShape>;
}
/** The operations the client calls: every one with an HTTP route. */
export type OperationName<M extends ClientManifest> = Extract<
  {
    [K in keyof M['operations']]: M['operations'][K] extends { http: object } ? K : never;
  }[keyof M['operations']],
  string
>;
/** The operations that read, POST searches included: what a read cache may own, whatever the method. */
export type ReadOperationName<M extends ClientManifest> = {
  [K in OperationName<M>]: M['operations'][K] extends { effect: 'read' } ? K : never;
}[OperationName<M>];
/** What an operation takes, as callers send it, path fields included. */
export type OperationInput<M extends ClientManifest, K extends OperationName<M>> = Static<
  M['operations'][K]['input']
>;
/** What an operation answers: its output, or the Response of an attachment. */
export type OperationOutput<
  M extends ClientManifest,
  K extends OperationName<M>,
> = M['operations'][K] extends {
  http: { response: 'attachment' };
}
  ? Response
  : Static<M['operations'][K]['output']>;

/** A caller can cancel a request before its deadline, including while its response is streaming. */
export interface CallOptions {
  /** Override the 30-second deadline for this call only. Does not retry a timed-out request. */
  timeoutMs?: number;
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
  pointer: string;
  detail: string;
  code?: string;
  path: readonly string[];
}
/** What a problem says of its kind, the same in every occurrence. */
interface Problem {
  type: string;
  title: string;
  status: number;
  retryable: boolean;
}
/** The codes any operation may answer besides its own. */
type StandardCode = (typeof STANDARD_ERRORS)[keyof typeof STANDARD_ERRORS]['code'];
/** What a call throws when the API answers a problem: branch on its `code`, and show its message or its translation. */
export class ClientError<C extends string = string> extends Error {
  readonly code: C;
  readonly problem: Problem;
  readonly requestId: string;
  readonly issues: readonly FieldIssue[];
  /** What a developer does next, as the API said it: for logs and the console, never for people. */
  readonly detail: string | undefined;
  /** What the error's `publicData` sent, as the OpenAPI document declares it; `undefined` for any other error. */
  readonly data: unknown;

  constructor(
    code: C,
    problem: Problem,
    occurrence: {
      requestId: string;
      issues?: readonly FieldIssue[];
      detail?: string | undefined;
      data?: unknown;
    }
  ) {
    super(problem.title);
    this.name = 'ClientError';
    this.code = code;
    this.problem = problem;
    this.requestId = occurrence.requestId;
    this.issues = occurrence.issues ?? [];
    this.detail = occurrence.detail;
    this.data = occurrence.data;
  }
  get status() {
    return this.problem.status;
  }
  get retryable() {
    return this.problem.retryable;
  }
}
/** What a page gives the client: who calls, and how its requests travel. */
export interface ClientOptions {
  origin?: string;
  /**
   * The access token of the person signed in, or null when nobody is: the call fails with `UNAUTHORIZED` and sends
   * nothing. `forceRefresh` is true after the API refused the token the page holds: with a new one the call is sent
   * once more, and with null or the same one it stays refused.
   */
  getAccessToken: (request: { forceRefresh: boolean }) => Promise<string | null>;
  queryClient?: QueryClient;
  signal?: () => AbortSignal;
  /** The fetch every request goes through: the global one, or a test's Worker. */
  fetch?: typeof fetch;
  /** May add headers; the method, URL, body and bearer stay the client's. It runs for each request of a call. */
  beforeRequest?: (request: Request) => void | Promise<void>;
  /** Hears each answer, a refused token's too, before the client reads it. */
  afterResponse?: (response: Response, request: Request) => void | Promise<void>;
  /** The largest operation response read: 1 MiB unless set. */
  maxResponseBytes?: number;
}
/** What the generated contract says of one route. */
interface Description {
  permissions?: readonly string[];
  scopeMatch?: 'any' | 'all';
  name: string;
  method: string;
  path: string;
  input: unknown;
  body?: string;
  headers?: Readonly<Record<string, string>>;
  response?: string;
  invalidates: readonly string[];
  errors: readonly string[];
  effect: string;
}
/** The generated contract: the routes by group and method name, the problems by code, and where the API is served. */
interface Contract {
  groups: Readonly<Record<string, Readonly<Record<string, Description>>>>;
  problems: Readonly<Record<string, Problem>>;
  base: string;
}
/** The input of one route as the app sends it: what its schema defaults may be left out. */
type Input<M extends ClientManifest, N extends OperationName<M>, R extends Description> = WireInput<
  OperationInput<M, N>,
  R['input'] extends { properties: infer Fields extends Record<string, unknown> }
    ? { [K in keyof Fields]: Fields[K] extends { default: unknown } ? K : never }[keyof Fields]
    : never,
  PathField<R['path']>
>;
/** The fields a path carries: `noteId` in `/v1/notes/{noteId}`. */
type PathField<P> = P extends `${string}{${infer Name}}${infer Rest}` ? Name | PathField<Rest> : never;
/**
 * An input whose defaulted fields `D` are optional and whose path fields `P` are text, as the browser's address
 * gives them: the Worker checks an id against its schema, and answers INVALID_INPUT for one that is not.
 */
type WireInput<I, D, P> = I extends object ? { [K in keyof WireFields<I, D, P>]: WireFields<I, D, P>[K] } : I;
/** The fields of a `WireInput`, which lists them one by one so that an editor and an error show an object. */
type WireFields<I, D, P> = Omit<I, Extract<D | P, keyof I>> &
  Partial<Pick<I, Extract<D, keyof I>>> &
  Record<Extract<P, keyof I>, string>;
/** The route of a contract that answers an operation. */
type RouteNamed<C extends Contract, N extends string> = {
  [G in keyof C['groups']]: Extract<C['groups'][G][keyof C['groups'][G]], { name: N }>;
}[keyof C['groups']];
/** What the client's method of an operation takes, by the operation's name: a field with a default may be left out. */
export type ClientInput<M extends ClientManifest, C extends Contract, N extends OperationName<M>> = Input<
  M,
  N,
  RouteNamed<C, N>
>;
/** The client: a method per route, by group. The `queryKey` of a group names all that is kept of its reads. */
type Api<M extends ClientManifest, C extends Contract> = {
  [G in keyof C['groups']]: {
    [K in keyof C['groups'][G]]: C['groups'][G][K] extends infer R extends Description
      ? R['name'] extends infer N extends OperationName<M>
        ? Method<M, N, R>
        : never
      : never;
  } & { queryKey: readonly [G] };
};
/** One route as the page calls it, with what TanStack Query takes: a read's query, or a write's mutation. */
type Method<M extends ClientManifest, N extends OperationName<M>, R extends Description> = (R extends {
  body: 'bytes';
}
  ? (input: Input<M, N, R>, options: BinaryCallOptions) => Promise<OperationOutput<M, N>>
  : (input: Input<M, N, R>, options?: CallOptions) => Promise<OperationOutput<M, N>>) & {
  input: R['input'];
  /** Organization scopes only. A resource check or a conditional field can still refuse a call. */
  readonly permissions: R extends { permissions: infer S } ? S : readonly string[];
  readonly scopeMatch: R extends { scopeMatch: infer Match } ? Match : 'any' | 'all';
} & (R['effect'] extends 'read'
    ? Pick<
        ReturnType<typeof queries<Input<M, N, R>, OperationOutput<M, N>, R['errors'][number]>>,
        'queryOptions'
      > &
        ('hasMore' extends keyof OperationOutput<M, N>
          ? Pick<
              ReturnType<typeof queries<Input<M, N, R>, OperationOutput<M, N>, R['errors'][number]>>,
              'infiniteQueryOptions'
            >
          : object)
    : {
        mutationOptions: () => ReturnType<
          typeof mutation<Input<M, N, R>, OperationOutput<M, N>, R['errors'][number]>
        >;
      });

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

/** What TanStack Query takes of a read: its query and, for a list, its pages. */
const queries = <I, O, C extends string>(group: string, route: Description, action: Action<I, O>) => ({
  queryOptions: ((input: I | SkipToken) =>
    input === skipToken
      ? waitingOptions([group, route.name])
      : readOptions([group, route.name, input], (signal) => action(input as I, { signal }))) as ReadOptions<
    I,
    O,
    ClientError<C | StandardCode>
  >,
  /** The pages of a list: each next page starts after the last item's id, while `hasMore` is true. */
  infiniteQueryOptions: (input: Omit<I, 'startingAfter' | 'endingBefore'>) =>
    infiniteQueryOptions<
      O,
      ClientError<C | StandardCode>,
      InfiniteData<O>,
      readonly unknown[],
      string | undefined
    >({
      queryKey: [group, route.name, 'pages', input],
      queryFn: ({ pageParam, signal }) => action({ ...input, startingAfter: pageParam } as I, { signal }),
      initialPageParam: undefined,
      getNextPageParam: (page) => {
        const list = page as { data: readonly { id?: unknown }[]; hasMore: boolean };
        const last = list.data.at(-1)?.id;
        return list.hasMore && typeof last === 'string' ? last : undefined;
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

/** Writes each field in the header the route names for it, or else in the URL's query string. */
const writeFields = (route: Route, url: URL, rest: [string, unknown][]): Headers => {
  const headers = new Headers();
  for (const [field, value] of rest.filter(([, sent]) => sent !== undefined)) {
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
  if (route.method === 'GET') {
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
/** The longest `detail` a failure keeps from a response. */
const MAX_DETAIL_LENGTH = 500;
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
      known.type === body.type &&
      typeof body.title === 'string'
    ) {
      const issues = Array.isArray(body.errors)
        ? body.errors
            .slice(0, 100)
            .map(decodeIssue)
            .filter((part) => part !== null)
        : [];
      const detail = typeof body.detail === 'string' ? body.detail.slice(0, MAX_DETAIL_LENGTH) : undefined;
      return new ClientError(body.code, known, { requestId, issues, detail, data: body.data });
    }
  }
  const unexpected = new ClientError(
    'INTERNAL_ERROR',
    { status: response.status, type: 'about:blank', retryable: false, title: 'Unexpected response.' },
    { requestId }
  );
  return unexpected;
};

/** Registered fields alone can receive a correction. Everything else remains in the form summary. */
export const formIssues = (error: ClientError, registered: ReadonlySet<string>) => {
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
const NOBODY: Problem = { type: 'about:blank', title: 'Nobody is signed in.', status: 401, retryable: false };

/** Whether the API refused the token itself: a project's own error cannot take this code, whatever its status. */
const isTokenRefusal = (error: unknown): boolean =>
  error instanceof ClientError && error.code === 'UNAUTHORIZED';

/**
 * Sends each call of a client with the token the page holds and, when the API refuses that token, once more with
 * another. A write is as safe to send again as a read: Nube refuses a token before the operation runs.
 */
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
  const operationClient = Object.assign(
    call,
    {
      input: description.input,
      permissions: Object.freeze([...(description.permissions ?? [])]),
      scopeMatch: description.scopeMatch ?? 'any',
    },
    description.effect === 'read'
      ? queries(group, description, call)
      : { mutationOptions: () => mutation(group, description, call, options.queryClient) }
  );
  return operationClient;
};

/** Bound once to the application's type. The browser takes only the generated public contract. */
export const clientFor =
  <M extends ClientManifest>() =>
  <const C extends Contract>(contract: C, options: ClientOptions): Api<M, C> => {
    const connection = { contract, options, withToken: tokenBearer(contract, options) };
    return Object.fromEntries(
      Object.entries(contract.groups).map(([name, methods]) => [
        name,
        {
          queryKey: [name],
          ...Object.fromEntries(
            Object.entries(methods).map(([key, route]) => [key, operation(name, route, connection)])
          ),
        },
      ])
    ) as unknown as Api<M, C>;
  };

/** Why the API did not answer what a page asked: its HTTP status (0 when unreachable) and its stable code. */
export type ClientProblem = { status: number; code: string };

/** An API read: its data, or the problem that stopped it. A page shows the problem, never an empty result. */
export type Outcome<T> = { data: T; problem: null } | { data: null; problem: ClientProblem };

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
export const oneAtATime = (kind: string, id: string) => ({ id: `${kind}:${id}` });
