/**
 * `@arbol-ai/nube/bind`: how the generated `.nube/` modules join each file to the application. What a route
 * or a tool leaves out comes from its file name.
 */
import type { TSchema } from 'typebox';

import { registerOperation } from '../core/application/builder';
import type { ApplicationBuilder, KnownOperationFields } from '../core/application/builder';
import { isContextDeclaration, isHandlerDeclaration, isToolDeclaration } from '../core/application/handler';
import type {
  ContextDeclaration,
  FolderMiddleware,
  HandlerDeclaration,
  HandlerOptions,
  RouteBody,
  ToolDeclaration,
  ToolOptions,
} from '../core/application/handler';
import type {
  AppManifest,
  Invocation,
  OperationDefinition,
  OperationHandler,
  OperationShape,
} from '../core/application/manifest';
import type { ErrorCatalog, ErrorDefinition, Failure } from '../core/errors/errors';
import { OperationError } from '../core/errors/operation-error';
import type { FailureWait } from '../core/errors/operation-error';
import { err, ok } from '../core/errors/result';
import type { Attachment } from '../core/http/attachment';
import { isAttachmentSchema } from '../core/http/binary';
import type { BinaryBody } from '../core/http/binary';
import { formerName, routeGroup, snakeCase, toolName } from '../core/http/names';
import type { HttpMethod } from '../core/http/names';
import { requiredScope } from '../core/identity/auth';
import { isKebabCase, ProjectError, refuse, refuseMistake } from '../core/internal/checks';
import { inSpan } from '../core/observability/telemetry';
import { openPage } from '../core/schemas/page';

/** What the generated `#nube/routes/<folder>` modules build their `defineHandler` with. */
export { routeDeclarations } from '../core/application/handler';
export type { MiddlewareData } from '../core/application/handler';
export { routeName, toolName } from '../core/http/names';

/** A segment or parameter name in PascalCase: `task-lists` and `task_lists` are `TaskLists`. */
type Word<S extends string> = S extends `${infer Head}-${infer Tail}`
  ? `${Word<Head>}${Word<Tail>}`
  : S extends `${infer Head}_${infer Tail}`
    ? `${Word<Head>}${Word<Tail>}`
    : Capitalize<S>;
/** A tool's operation name: the file `summarize-tasks` is `summarizeTasks`. */
export type ToolName<F extends string> = Uncapitalize<Word<F>>;
/** A tool's MCP name: the file `summarize-tasks` is `summarize_tasks`. */
export type ToolMcpName<F extends string> = F extends `${infer Head}-${infer Tail}`
  ? `${Head}_${ToolMcpName<Tail>}`
  : F;

/** A route's operation name: its `operationId`, else the name its method and path derive. */
type BoundRouteName<X, N extends string> = X extends { operationId: infer D extends string } ? D : N;
/** A route's effect: the declared one, else its method's. */
type RouteEffect<X, M> = X extends { effect: infer E }
  ? E
  : M extends 'GET'
    ? 'read'
    : M extends 'DELETE'
      ? 'delete'
      : 'write';
/** What a route whose output is `Attachment` answers: a file, never JSON. */
type FileAnswer<O> = O extends typeof Attachment ? { response: 'attachment' } : unknown;
/** The exposure a bound route keeps: what it declares, its path and method, what it answers and its effect. */
type BoundRoute<X, O, M extends HttpMethod, P extends string, W> = Pick<
  X,
  Extract<keyof X, 'actorKinds' | 'credentials' | 'errors'>
> & {
  /** Its method and path, what it answers, and the HTTP options its contract states. */
  http: (X extends { http: infer H } ? H : unknown) &
    FileAnswer<O> & {
      /** The method its file ends with. */
      method: M;
      /** Its path below the API's base path, `/v1/notes/{noteId}`. */
      path: P;
    };
  /** What the contract states, or what the method means: GET reads, DELETE deletes and the rest write. */
  effect: RouteEffect<X, W extends Successor ? W['method'] : M>;
} & (W extends Successor ? unknown : BoundRouteTool<X>);
/** The MCP tool of a bound route that declares one. */
type BoundRouteTool<X> = X extends { mcp: infer T extends string | object | true }
  ? { mcp: (T extends object ? T : unknown) & { name: T extends string ? T : string; idempotent: boolean } }
  : unknown;
/** The name of a route that moved: that of the one it became, and the method it still answers. */
type FormerName<N extends string, M extends HttpMethod> = `${N}By${Capitalize<Lowercase<M>>}`;
/** The exposure a bound tool keeps: what it declares, its effect and its MCP tool. */
type BoundTool<X, F extends string> = Pick<X, Extract<keyof X, 'actorKinds' | 'credentials' | 'effect'>> & {
  /** The tool as MCP lists it. */
  mcp: {
    /** Its file's name in snake_case. */
    name: ToolMcpName<F>;
    /** Whether a call may be repeated: what its contract states, or else whether it only reads. */
    idempotent: boolean;
    /** Whether it reaches outside the service, when its contract says so. */
    openWorld?: boolean;
    /** The feature whose organizations are not offered it, when its contract names one. */
    unless?: string;
  };
};

/** A route's effect when it declares none: GET reads, DELETE deletes and the other methods write. */
const methodEffect = (method: HttpMethod): 'read' | 'write' | 'delete' => {
  if (method === 'GET') {
    return 'read';
  }
  return method === 'DELETE' ? 'delete' : 'write';
};
/** The methods HTTP defines as idempotent: the default idempotent hint of a route's tool. */
const IDEMPOTENT_METHODS: ReadonlySet<HttpMethod> = new Set(['GET', 'PUT', 'DELETE']);

/**
 * The tool a route also is, for a contract that says so: only that adds an HTTP operation to what agents
 * discover. It has the operation's name and repeating its call is as safe as its HTTP method says, unless the
 * contract says otherwise.
 */
const routeTool = (mcp: HandlerOptions['mcp'], method: HttpMethod, operation: string) => {
  if (mcp === undefined || mcp === false) {
    return {};
  }
  const name = snakeCase(operation);
  const stated = typeof mcp === 'object' ? mcp : { name: mcp === true ? name : mcp };
  return { mcp: { name, idempotent: IDEMPOTENT_METHODS.has(method), ...stated } };
};

/** `complete_task` as `Complete task`: a tool's default title. */
const humanize = (name: string): string => {
  const words = name.replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};
/**
 * The title of a route that declares none: the first sentence of its description, without its period.
 * `Returns one note. Answers NOTE_NOT_FOUND …` is titled `Returns one note`.
 */
const firstSentence = (description: string): string => {
  const [sentence = ''] = description.trim().split(/(?<=[.!?])\s/v);
  return sentence.replace(/\.$/v, '');
};
/** The resource a route's scope names by default: its first fixed segment after the version, in kebab-case. */
const routeResource = (path: string): string | undefined => {
  const segments = path.split('/').filter(Boolean);
  const resource = segments
    .slice(/^v[1-9][0-9]*$/v.test(segments[0] ?? '') ? 1 : 0)
    .find((segment) => !segment.startsWith('{'))
    ?.replaceAll(/([a-z0-9])([A-Z])/gv, '$1-$2')
    .replaceAll('_', '-')
    .toLowerCase();
  return resource;
};

/** Builds an error of the catalog, with the data it declares, when it has some, and the wait. */
type ErrorBuilder = (...given: [(object & FailureWait)?, FailureWait?]) => OperationError;
const createErrorBuilder =
  ({ dataSchema }: ErrorDefinition, create: (data?: unknown) => Failure): ErrorBuilder =>
  (...given) => {
    if (dataSchema) {
      const [data, wait] = given;
      return new OperationError(create(data), wait);
    }
    // Whatever else is given is data that the error does not declare, which `create` refuses.
    const { retryAfter, ...undeclared } = given[0] ?? {};
    return new OperationError(create(undeclared), { retryAfter });
  };
/** The `errors` each catalog's declarations receive, built once: every route of an application shares them. */
const thrownErrors = new WeakMap<ErrorCatalog, Readonly<Record<string, ErrorBuilder>>>();
/** The errors of a catalog by code, each building one with the data its code declares. */
const buildErrors = (catalog: ErrorCatalog) =>
  thrownErrors.getOrInsertComputed(catalog, () => {
    const factories = catalog as unknown as Record<string, { create: (data?: unknown) => Failure }>;
    const builders = Object.entries(catalog.definitions).flatMap(([name, definition]) => {
      const factory = factories[name];
      return factory ? [[definition.code, createErrorBuilder(definition, factory.create)] as const] : [];
    });
    return Object.freeze(Object.fromEntries(builders));
  });

/**
 * What project code answers, or the catalog error it threw. Anything else it throws is unexpected and goes
 * on.
 */
const callProject = async <T>(project: () => T | Promise<T>): Promise<T | OperationError> => {
  try {
    return await project();
  } catch (error) {
    if (error instanceof OperationError) {
      return error;
    }
    throw error;
  }
};

/** A byte body as a route reads it: one it may not accept ends the call with its own error. */
const routeBody = (body: BinaryBody): RouteBody => ({
  async read() {
    const bytes = await body.read();
    if (!bytes.ok) {
      throw new OperationError(bytes.error);
    }
    return bytes.value;
  },
});

/**
 * Runs a declaration's handler as an operation: its output answers a success and a thrown `errors.CODE()`
 * that error. The execution path checks the declared errors and the output once, as for every operation.
 */
const createOperation = (
  catalog: ErrorCatalog,
  declaration: { input: TSchema; output: TSchema; handler: (args: never) => unknown },
  middleware: readonly FolderMiddleware[] = [],
) => {
  const errors = buildErrors(catalog);
  const runFrom = async (
    index: number,
    current: object,
    close: (answer: unknown) => unknown,
  ): Promise<unknown> => {
    const step = middleware[index];
    if (!step) {
      return close(await inSpan('handler', () => callProject(() => declaration.handler(current as never))));
    }
    let pending: Promise<unknown> | undefined;
    let settled = false;
    let continuation: { value: unknown } | undefined;
    const next = async <D extends object>(fields: D) => {
      refuseMistake(
        pending !== undefined || settled,
        'A middleware called next twice: what it wraps runs once.',
      );
      const taken = Object.keys(fields).filter((key) => Object.hasOwn(current, key));
      refuseMistake(
        taken.length,
        `A middleware gave next ${taken.join(', ')}, which the context already has. Name what it adds something else.`,
      );
      pending = runFrom(index + 1, { ...current, ...fields }, close);
      const downstream = await pending;
      const answer = { fields, value: downstream };
      continuation = answer;
      return answer;
    };
    let answer;
    try {
      answer = await inSpan('middleware', () => callProject(() => step.handler(current as never, next)));
    } finally {
      settled = true;
      // The call ends once what the middleware wraps has. Its failure already reached the middleware through `next`,
      // whose answer to it stands: thrown again here, it would take the place of the error the middleware chose.
      await pending?.catch(() => undefined);
    }
    if (answer instanceof OperationError) {
      return answer;
    }
    if (!continuation || answer !== continuation) {
      throw new ProjectError(
        'A middleware answered something other than what next did. Write return await next({ … }), or throw one of its errors.',
      );
    }
    return continuation.value;
  };
  return async (context: { body?: BinaryBody }, input: unknown) => {
    const { page, close } = openPage(declaration, input);
    const args = {
      ...context,
      input,
      errors,
      ...(page ? { page } : {}),
      ...(context.body ? { body: routeBody(context.body) } : {}),
    };
    const answer = await runFrom(0, args, close);
    if (answer instanceof OperationError) {
      return err(answer.failure);
    }
    return ok(answer);
  };
};
/** The features a contract requires, as its operation holds them: one feature is a list of one. */
const requiredFeatures = (requires: HandlerOptions['requires']) =>
  requires === undefined ? {} : { requires: [requires].flat() };

/**
 * Prepares every call's context with `context.ts`'s declaration, after admission: what it returns joins the
 * context, and a thrown `errors.CODE()` answers the call. The base must not declare operations yet.
 */
export const bindContext = <E, D extends object>(
  base: ApplicationBuilder<E, Invocation<E>, Record<never, never>>,
  declaration: ContextDeclaration<D, E>,
) => {
  if (!isContextDeclaration(declaration)) {
    throw new TypeError("context.ts's default export must come from defineContext.");
  }
  const errors = buildErrors(base.definition.errors);
  type Prepared = Parameters<typeof declaration.prepare>[0];
  const contextBuilder = base.derive(async (invocation) => {
    // These hold every code of the catalog, which the declaration's type narrows to the registered ones.
    const answer = await inSpan('context', () =>
      callProject(() => declaration.prepare({ ...invocation, errors } as unknown as Prepared)),
    );
    if (answer instanceof OperationError) {
      return err(answer.failure);
    }
    return ok(answer);
  });
  return contextBuilder;
};

/** Where a route that moved answers now. */
export interface Successor {
  /** The method it answers now, which also decides the effect and the default scope at the former address. */
  readonly method: HttpMethod;
  /** The path it answers now, below the API's base path. */
  readonly path: string;
}

/** What a route's filename gives it, or a Worker composed by hand states. */
export interface RouteBinding<
  P extends string,
  M extends HttpMethod,
  N extends string,
  W extends Successor | undefined = undefined,
> {
  /** The method its file ends with, `index.get.ts`. */
  method: M;
  /** The versioned path below the API's base path, `/v1/notes/{noteId}`. */
  path: P;
  /** The operation's name, unless the declaration states an `operationId`. */
  name: N;
  /** The middleware of the folders it is in, the outermost first. */
  middleware?: readonly FolderMiddleware[];
  /**
   * The route this one became. The same declaration then answers at both addresses, and this one is for
   * whoever still calls it: no document lists it, no tool reaches it, and its name says the method,
   * `getNoteByPost`.
   */
  became?: W;
}

/** Binds a `defineHandler` declaration to the application, under a method, a path and a name. */
export const bindRoute = <
  E,
  C,
  I extends TSchema,
  O extends TSchema,
  X,
  D,
  const P extends string,
  const M extends HttpMethod,
  const N extends string,
  const W extends Successor | undefined = undefined,
>(
  base: ApplicationBuilder<E, C, Record<never, never>>,
  declaration: HandlerDeclaration<I, O, X, D>,
  route: RouteBinding<P, M, N, W>,
) => {
  const { path, method, name, middleware = [], became } = route;
  // What an address gives a route, its effect, scope and group, comes from the one it has now.
  const current: Successor = became ?? route;
  refuse(
    !isHandlerDeclaration(declaration),
    `Operation "${name}": a route file's default export must come from defineHandler. A webhook, or another function of the request, lives outside the version: routes/hooks/lab-results.post.ts.`,
  );
  const {
    operationId = name,
    effect = methodEffect(current.method),
    permissions: _permissions,
    scopeMatch: _scopeMatch,
    description = '',
    title = firstSentence(description),
    group = routeGroup(current.path),
    errors = [],
    http,
    mcp,
    openapi,
    requires,
    ...options
  }: HandlerOptions = declaration.options;
  const operation = became ? formerName(operationId, method) : operationId;
  const resource = routeResource(current.path);
  const access = effect === 'read' ? 'read' : 'write';
  const folderErrors: readonly string[] = middleware.flatMap((step) => step.errors ?? []);
  type Bound = BoundRoute<X, O, M, P, W>;
  type Name = W extends Successor ? FormerName<BoundRouteName<X, N>, M> : BoundRouteName<X, N>;
  const definition = {
    ...options,
    ...(openapi === undefined || became ? {} : { openapi }),
    title,
    ...(group === undefined ? {} : { group }),
    description,
    effect,
    ...requiredFeatures(requires),
    ...requiredScope(
      operation,
      declaration.options,
      resource && `${base.definition.namespace}:${resource}:${access}`,
    ),
    // What is no list stays as it is, for `.build()` to refuse.
    errors: Array.isArray(errors)
      ? [...new Set([...folderErrors, ...(errors as readonly string[])])]
      : errors,
    input: declaration.input,
    output: declaration.output,
    http: {
      ...(isAttachmentSchema(declaration.output) ? { response: 'attachment' } : {}),
      ...http,
      method,
      path,
    },
    ...(became ? { became: operationId } : routeTool(mcp, method, operation)),
  };
  const bound = registerOperation<E, C, Record<never, never>, Name, I, O, Bound>(
    base,
    // The declaration's type gave `operationId` its literal type, which `Name` takes when it is declared.
    operation as Name,
    // The declaration's fields, which its own type checked, and the derived ones; `.build()` checks them all again.
    definition as unknown as OperationDefinition<I, O, Bound> & KnownOperationFields<Bound>,
    // Its handler takes the context this base prepares (the declaration's type requires it) and answers a
    // value the execution path checks against the output schema.
    createOperation(base.definition.errors, declaration, middleware) as OperationHandler<C, I, O, Bound>,
  );
  return bound;
};

/**
 * Binds a `defineTool` declaration to the application, under the name its file gives: `summarize-tasks` is
 * the operation `summarizeTasks` and the tool `summarize_tasks`.
 */
export const bindTool = <E, C, I extends TSchema, O extends TSchema, X, const F extends string>(
  base: ApplicationBuilder<E, C, Record<never, never>>,
  declaration: ToolDeclaration<I, O, X, C>,
  file: F,
) => {
  const operation = toolName(file);
  refuse(
    !isToolDeclaration(declaration),
    `Operation "${operation}": an MCP tool file's default export must come from defineTool.`,
  );
  refuse(
    !isKebabCase(file),
    `Operation "${operation}": name a tool's file in kebab-case, such as summarize-tasks.ts.`,
  );
  const {
    effect,
    permissions: _permissions,
    scopeMatch: _scopeMatch,
    title,
    idempotent = effect === 'read',
    openWorld,
    unless,
    requires,
    ...options
  }: ToolOptions = declaration.options;
  const name = file.replaceAll('-', '_');
  const access = effect === 'read' ? 'read' : 'write';
  type Bound = BoundTool<X, F>;
  const definition = {
    ...options,
    title: title ?? humanize(name),
    effect,
    ...requiredFeatures(requires),
    ...requiredScope(operation, declaration.options, `${base.definition.namespace}:${file}:${access}`),
    input: declaration.input,
    output: declaration.output,
    mcp: {
      name,
      idempotent,
      ...(openWorld === undefined ? {} : { openWorld }),
      ...(unless === undefined ? {} : { unless }),
    },
  };
  const bound = registerOperation<E, C, Record<never, never>, ToolName<F>, I, O, Bound>(
    base,
    // `toolName` derives at runtime the name `ToolName` derives in the type.
    operation as ToolName<F>,
    // As for a route: the declaration's checked fields and the derived ones.
    definition as unknown as OperationDefinition<I, O, Bound> & KnownOperationFields<Bound>,
    createOperation(base.definition.errors, declaration) as OperationHandler<C, I, O, Bound>,
  );
  return bound;
};

/**
 * Refuses an application whose operations do not all run the project's middleware, as a route bound to an
 * earlier base would: its policy would silently be skipped.
 */
export const checkProjectPipeline = <E, C, BC, O extends Record<string, OperationShape>>(
  base: ApplicationBuilder<E, BC, Record<never, never>>,
  app: AppManifest<E, C, O>,
): AppManifest<E, C, O> => {
  const expected = base.definition.middleware ?? [];
  for (const [name, operation] of Object.entries(app.operations)) {
    if (expected.some((handler, index) => operation.pipeline?.middleware[index] !== handler)) {
      throw new TypeError(
        `Operation "${name}" omits project middleware. Bind it to the base in .nube/base.ts.`,
      );
    }
  }
  return app;
};
