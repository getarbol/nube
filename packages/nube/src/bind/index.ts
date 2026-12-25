/**
 * `@arbol-ai/nube/bind`: what the generated `.nube/` modules use to bind file declarations to the
 * application. A route takes its path and method from its filename, a tool its name from its file, and
 * `context.ts` prepares every call. What a route or tool leaves out is derived here, once: its operation name,
 * effect, scope, title and tool hints. Runtime-neutral: importing it never loads workerd or build tooling.
 */
import type { TSchema } from 'typebox';

import { registerOperation } from '../core/application/builder';
import type { ApplicationBuilder, KnownOperationFields } from '../core/application/builder';
import {
  OperationError,
  isContextDeclaration,
  isHandlerDeclaration,
  isToolDeclaration,
} from '../core/application/handler';
import type {
  ContextDeclaration,
  HandlerDeclaration,
  FolderMiddleware,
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
import type { ErrorCatalog, Failure } from '../core/errors/errors';
import { err, ok } from '../core/errors/result';
import type { BinaryBody } from '../core/http/binary';
import { routeGroup } from '../core/http/names';
import type { HttpMethod } from '../core/http/names';
import { declaredPermission } from '../core/identity/auth';
import { ProjectError, isKebabCase, refuseMistake } from '../core/internal/checks';
import { inSpan } from '../core/observability/telemetry';

export { routeName } from '../core/http/names';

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
/** The exposure a bound route keeps: what it declares, its path and method, and its effect. */
type BoundRoute<X, M extends HttpMethod, P extends string, W> = Pick<
  X,
  Extract<keyof X, 'actorKinds' | 'errors'>
> & {
  http: (X extends { http: infer H } ? H : unknown) & { method: M; path: P };
  effect: RouteEffect<X, W extends Successor ? W['method'] : M>;
} & (W extends Successor ? unknown : BoundRouteTool<X>);
/** The MCP tool of a bound route that declares one. */
type BoundRouteTool<X> = X extends { mcp: infer T extends string | object }
  ? { mcp: (T extends object ? T : unknown) & { name: T extends string ? T : string; idempotent: boolean } }
  : unknown;
/** The name of a route that moved: that of the one it became, and the method it still answers. */
type FormerName<N extends string, M extends HttpMethod> = `${N}By${Capitalize<Lowercase<M>>}`;
/** The exposure a bound tool keeps: what it declares, its effect and its MCP tool. */
type BoundTool<X, F extends string> = Pick<X, Extract<keyof X, 'actorKinds' | 'effect'>> & {
  mcp: { name: ToolMcpName<F>; idempotent: boolean; openWorld?: boolean; unless?: string };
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

/** What the object form of a route's tool may state. */
const TOOL_FIELDS: ReadonlySet<string> = new Set(['name', 'idempotent', 'openWorld', 'unless']);

/** Only an explicit tool declaration may add an HTTP operation to agent discovery. */
const routeTool = (mcp: HandlerOptions['mcp'], method: HttpMethod, operationId: string) => {
  if (mcp === undefined || mcp === false) {
    return undefined;
  }
  if (typeof mcp === 'string') {
    const idempotent = IDEMPOTENT_METHODS.has(method);
    return { name: mcp, idempotent };
  }
  if (typeof mcp?.name !== 'string' || Object.keys(mcp).some((key) => !TOOL_FIELDS.has(key))) {
    throw new TypeError(
      `${operationId}: name its MCP tool, mcp: 'get_note', or give mcp an object with name, idempotent, openWorld and unless.`
    );
  }
  if (
    (mcp.idempotent !== undefined && typeof mcp.idempotent !== 'boolean') ||
    (mcp.openWorld !== undefined && typeof mcp.openWorld !== 'boolean')
  ) {
    throw new TypeError(`${operationId}: MCP tool hints must be booleans.`);
  }
  const idempotentHint = mcp.idempotent ?? IDEMPOTENT_METHODS.has(method);
  return { ...mcp, idempotent: idempotentHint };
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
  const [sentence = ''] = description.trim().split(/(?<=[.!?])\s/);
  return sentence.replace(/\.$/, '');
};
/** A segment name in PascalCase, as `Word` types it. */
const word = (segment: string): string =>
  segment
    .split(/[-_]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
/** A tool's operation name, as `ToolName` types it. */
export const toolName = (file: string): string => {
  const name = word(file);
  return name.charAt(0).toLowerCase() + name.slice(1);
};
/** The resource a route's scope names by default: its first fixed segment after the version, in kebab-case. */
const routeResource = (path: string): string | undefined => {
  const segments = path.split('/').filter(Boolean);
  const resource = segments
    .slice(/^v[1-9][0-9]*$/.test(segments[0] ?? '') ? 1 : 0)
    .find((segment) => !segment.startsWith('{'))
    ?.replaceAll(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replaceAll('_', '-')
    .toLowerCase();
  return resource;
};

/** The `errors` each catalog's declarations receive, built once: every route of an application shares them. */
const thrownErrors = new WeakMap<
  ErrorCatalog,
  Readonly<Record<string, (data?: unknown) => OperationError>>
>();
/** The errors of a catalog by code, each building one with the data its code declares. */
const errorsOf = (catalog: ErrorCatalog) => {
  const known = thrownErrors.get(catalog);
  if (known) {
    return known;
  }
  const factories = catalog as unknown as Record<string, { create: (data?: unknown) => Failure }>;
  const builders = Object.entries(catalog.definitions).flatMap(([name, { code }]) => {
    const factory = factories[name];
    return factory ? [[code, (data?: unknown) => new OperationError(factory.create(data))] as const] : [];
  });
  const errors = Object.freeze(Object.fromEntries(builders));
  thrownErrors.set(catalog, errors);
  return errors;
};

/** What project code answers, or the catalog error it threw. Anything else it throws is unexpected and goes on. */
const answerOf = async <T>(project: () => T | Promise<T>): Promise<T | OperationError> => {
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
 * Runs a declaration's handler as an operation: its output answers a success and a thrown `errors.CODE()` that
 * error. The execution path checks the declared errors and the output once, as for every operation.
 */
const operationOf = (
  catalog: ErrorCatalog,
  handler: (args: never) => unknown,
  middleware: readonly FolderMiddleware[] = []
) => {
  const errors = errorsOf(catalog);
  const runFrom = async (index: number, current: object): Promise<unknown> => {
    const step = middleware[index];
    if (!step) {
      return await inSpan('handler', () => answerOf(() => handler(current as never)));
    }
    let pending: Promise<unknown> | undefined;
    let settled = false;
    let continuation: { value: unknown } | undefined;
    const next = async <D extends object>(fields: D) => {
      refuseMistake(pending || settled, 'A middleware called next twice: what it wraps runs once.');
      const taken = Object.keys(fields).filter((key) => Object.hasOwn(current, key));
      refuseMistake(
        taken.length,
        `A middleware gave next ${taken.join(', ')}, which the context already has. Name what it adds something else.`
      );
      pending = runFrom(index + 1, { ...current, ...fields });
      const downstream = await pending;
      const answer = { fields, value: downstream };
      continuation = answer;
      return answer;
    };
    let answer;
    try {
      answer = await inSpan('middleware', () => answerOf(() => step.handler(current as never, next)));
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
        'A middleware answered something other than what next did. Write return await next({ … }), or throw one of its errors.'
      );
    }
    return continuation.value;
  };
  return async (context: { body?: BinaryBody }, input: unknown) => {
    const args = { ...context, input, errors, ...(context.body ? { body: routeBody(context.body) } : {}) };
    const answer = await runFrom(0, args);
    if (answer instanceof OperationError) {
      return err(answer.failure);
    }
    return ok(answer);
  };
};
/** The features a declaration requires, as the operation holds them: one feature is a list of one. */
const requiredFeatures = (requires: HandlerOptions['requires']) => {
  if (requires === undefined) {
    return {};
  }
  if (typeof requires === 'string') {
    return { requires: [requires] };
  }
  return { requires };
};
const permissions = (
  options: Pick<HandlerOptions, 'permissions' | 'scopeMatch'>,
  fallback: string | undefined,
  location: string
) => {
  const requirement = declaredPermission(options, location) ?? fallback;
  if (requirement === undefined) {
    throw new TypeError(`${location}: no fixed segment names its scope. Declare permissions.`);
  }
  if (typeof requirement !== 'object') {
    return { scope: requirement };
  }
  if ('all' in requirement && 'any' in requirement) {
    throw new TypeError('Choose either all or any permissions');
  }
  if (requirement.all) {
    return { scope: requirement.all, scopeMatch: 'all' as const };
  }
  return { scope: requirement.any, scopeMatch: 'any' as const };
};

/**
 * Prepares every call's context with `context.ts`'s declaration, after admission: what it returns joins the
 * context, and a thrown `errors.CODE()` answers the call. The base must not declare operations yet.
 */
export const bindContext = <E, D extends object>(
  base: ApplicationBuilder<E, Invocation<E>, Record<never, never>>,
  declaration: ContextDeclaration<D, E>
) => {
  if (!isContextDeclaration(declaration)) {
    throw new TypeError("context.ts's default export must come from defineContext.");
  }
  const errors = errorsOf(base.definition.errors);
  type Prepared = Parameters<typeof declaration.prepare>[0];
  const contextBuilder = base.derive(async (invocation) => {
    // These hold every code of the catalog, which the declaration's type narrows to the registered ones.
    const answer = await inSpan('context', () =>
      answerOf(() => declaration.prepare({ ...invocation, errors } as unknown as Prepared))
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
  readonly method: HttpMethod;
  readonly path: string;
}

/** What a route's filename gives it, or a Worker composed by hand states. */
export interface RouteBinding<
  P extends string,
  M extends HttpMethod,
  N extends string,
  W extends Successor | undefined = undefined,
> {
  method: M;
  /** The versioned path below the API's base path, `/v1/notes/{noteId}`. */
  path: P;
  /** The operation's name, unless the declaration states an `operationId`. */
  name: N;
  /** The middleware of the folders it is in, the outermost first. */
  middleware?: readonly FolderMiddleware[];
  /**
   * The route this one became. The same declaration then answers at both addresses, and this one is for whoever still
   * calls it: no document lists it, no tool reaches it, and its name says the method, `getNoteByPost`.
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
  route: RouteBinding<P, M, N, W>
) => {
  const { path, method, name, middleware = [], became } = route;
  // What an address gives a route, its effect, scope and group, comes from the one it has now.
  const current: Successor = became ?? route;
  if (!isHandlerDeclaration(declaration)) {
    throw new TypeError(
      `${method} ${path}: a route file's default export must come from defineHandler. A webhook, or another function of the request, lives outside the version: routes/hooks/payments.post.ts.`
    );
  }
  const {
    operationId = name,
    effect = methodEffect(current.method),
    permissions: _permissions,
    scopeMatch: _scopeMatch,
    title: declaredTitle,
    group = routeGroup(current.path),
    description = '',
    http,
    mcp,
    openapi,
    requires,
    ...options
  }: HandlerOptions = declaration.options;
  const operation = became ? `${operationId}By${word(method.toLowerCase())}` : operationId;
  const resource = routeResource(current.path);
  if (!description.trim()) {
    throw new TypeError(`${method} ${path}: a route describes what it does.`);
  }
  const title = declaredTitle ?? firstSentence(description);
  if (method === 'DELETE' && effect === 'read') {
    throw new TypeError(
      `${method} ${path}: a DELETE route deletes; its effect is delete or write, never read.`
    );
  }
  const tool = became ? undefined : routeTool(mcp, method, operation);
  type Bound = BoundRoute<X, M, P, W>;
  type Name = W extends Successor ? FormerName<BoundRouteName<X, N>, M> : BoundRouteName<X, N>;
  const definition = {
    ...options,
    ...(openapi === undefined || became ? {} : { openapi }),
    title,
    ...(group === undefined ? {} : { group }),
    description,
    effect,
    ...requiredFeatures(requires),
    ...permissions(
      declaration.options,
      resource === undefined
        ? undefined
        : `${base.definition.namespace}:${resource}:${effect === 'read' ? 'read' : 'write'}`,
      `${method} ${path} (${operation})`
    ),
    errors: [...new Set([...middleware.flatMap((step) => step.errors ?? []), ...(options.errors ?? [])])],
    input: declaration.input,
    output: declaration.output,
    http: { ...http, method, path },
    ...(tool ? { mcp: tool } : {}),
  };
  const bound = registerOperation<E, C, Record<never, never>, Name, I, O, Bound>(
    base,
    // The declaration's type gave `operationId` its literal type, which `Name` takes when it is declared.
    operation as Name,
    // The declaration's fields, which its own type checked, and the derived ones; `.build()` still refuses
    // any field no operation has.
    definition as unknown as OperationDefinition<I, O, Bound> & KnownOperationFields<Bound>,
    // Its handler takes the context this base prepares (the declaration's type requires it) and answers a
    // value the execution path checks against the output schema.
    operationOf(base.definition.errors, declaration.handler, middleware) as OperationHandler<C, I, O, Bound>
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
  file: F
) => {
  if (!isToolDeclaration(declaration)) {
    throw new TypeError(`Tool ${file}: an MCP tool file's default export must come from defineTool.`);
  }
  if (!isKebabCase(file)) {
    throw new TypeError(`Tool ${file}: name tool files in kebab-case, such as summarize-tasks.ts.`);
  }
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
  type Bound = BoundTool<X, F>;
  const definition = {
    ...options,
    title: title ?? humanize(name),
    effect,
    ...requiredFeatures(requires),
    ...permissions(
      declaration.options,
      `${base.definition.namespace}:${file}:${effect === 'read' ? 'read' : 'write'}`,
      `mcp/tools/${file}`
    ),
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
    toolName(file) as ToolName<F>,
    // As for a route: the declaration's checked fields and the derived ones.
    definition as unknown as OperationDefinition<I, O, Bound> & KnownOperationFields<Bound>,
    operationOf(base.definition.errors, declaration.handler) as OperationHandler<C, I, O, Bound>
  );
  return bound;
};

/**
 * Refuses an application whose operations do not all run the project's middleware, as a route bound to an
 * earlier base would: its policy would silently be skipped.
 */
export const checkProjectPipeline = <E, C, BC, O extends Record<string, OperationShape>>(
  base: ApplicationBuilder<E, BC, Record<never, never>>,
  app: AppManifest<E, C, O>
): AppManifest<E, C, O> => {
  const expected = base.definition.middleware ?? [];
  for (const [name, operation] of Object.entries(app.operations)) {
    if (expected.some((handler, index) => operation.pipeline?.middleware[index] !== handler)) {
      throw new TypeError(
        `Operation "${name}" omits project middleware. Bind it to the base in .nube/base.ts.`
      );
    }
  }
  return app;
};
