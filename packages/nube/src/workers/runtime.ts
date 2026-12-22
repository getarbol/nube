/**
 * `@arbol-ai/nube/workers`: turns an application into a Cloudflare Worker: its fetch handler, its other event
 * handlers and the task store. Workers Logs, traces and Issues observe every handler natively; Nube names the span
 * of each invocation and of the steps in it.
 */
import type { DurableObject } from 'cloudflare:workers';

import type { AppManifest, OperationShape } from '../core/application/manifest';
import type { TaskStore } from '../core/execution/tasks';
import { createRequestDispatcher } from '../core/http/dispatcher';
import type { HttpOptions, HttpRoute } from '../core/http/dispatcher';
import { observeThrough, reportThrown, showFinished } from '../core/observability/telemetry';
import type { SpanAttributes } from '../core/observability/telemetry';
import { tasksObject } from './tasks';
import { annotateInvocation, nameInvocation, nativeTraceId, workersRuntime } from './tracing';
import { observedWorkflow } from './workflows';

export { credentials } from './credentials';

/** What `createWorker` returns: the default export's handler and the task store. */
export interface WorkerRuntime<E> {
  /** The Worker's default export: `fetch` for HTTP, plus the other `handlers` given to `createWorker`. */
  handler: ExportedHandler<E>;
  /**
   * The task store of the operations that declare `task`: export it by name, `NubeTasks`, as the class of
   * a SQLite Durable Object binding named `NUBE_TASKS`.
   */
  tasks: new (state: DurableObject['ctx'], env: E) => DurableObject<E> & TaskStore;
  /** One of the Worker's classes, whose `this.env` also holds the bindings to the Worker's own exports. */
  complete: <C extends WorkerClass>(Module: C) => C;
  /** A Workflow class, completed the same way, whose runs and steps are observed under its name. */
  workflow: <C extends WorkerClass>(name: string, Module: C) => C;
}
/** The constructor of a class the platform constructs: a Durable Object, an entrypoint or a Workflow. */
type WorkerClass = new (ctx: never, env: never) => object;
/** A Worker event handler besides fetch: the event, then the bindings and the execution context. */
type WorkerEventHandler<E> = (
  this: ExportedHandler<E>,
  event: unknown,
  env: E,
  context: ExecutionContext
) => unknown;

/** Bindings to the Worker's own exports, by the name `env` gives them. */
export type OwnExports = Readonly<
  Record<
    string,
    | { exportName: string; props?: Readonly<Record<string, unknown>> }
    /** Why this environment has no such binding, which using it then says. */
    | { missing: string }
  >
>;

/**
 * What `createWorker` takes besides the application: the Worker's other handlers, its transports, the HTTP
 * handler's options and its plain routes.
 */
export interface WorkerOptions<E> {
  /** The Worker's other handlers (`scheduled`, `queue`, …), merged into the default export. */
  handlers?: Omit<ExportedHandler<E>, 'fetch'>;
  /** Protocol transports served beside the operations, such as `mcp()`. */
  transports?: HttpOptions<E>['transports'];
  /** The HTTP handler's other options: origins, `basePath`, `healthPath`, `audiences` and `fallback`. */
  http?: Omit<HttpOptions<E>, 'transports' | 'routes' | 'annotate'>;
  /**
   * Plain routes outside token admission (provider webhooks, signed links, OAuth callbacks), by exact path.
   */
  routes?: Readonly<Record<string, HttpRoute<E>>>;
  /**
   * The bindings `env` takes from the Worker's own `exports`, of `cloudflare:workers`. In a Worker Preview a
   * binding by the Worker's name would reach what production deployed.
   */
  own?: { exports: object; bindings: OwnExports };
  /**
   * Whether this is `vp dev`, which prints a line for everything that runs and each error whole, its message included.
   * The generated Worker says so there alone: never in a Worker you deploy.
   */
  development?: boolean;
}

/** A binding this environment has not: every use of it says why, instead of failing on an absent value. */
const missingBinding = (reason: string): object =>
  new Proxy(
    {},
    {
      get() {
        throw new TypeError(reason);
      },
    }
  );

/** `env` with the bindings the Worker takes from its own exports, one object per `env` so its identity holds. */
const withOwnExports = <E>(own: WorkerOptions<E>['own']): ((env: E) => E) => {
  if (!own) {
    return (env) => env;
  }
  const completed = new WeakMap<object, E>();
  const exported = own.exports as Record<string, unknown>;
  return (env) => {
    const known = completed.get(env as object);
    if (known) {
      return known;
    }
    const bound = Object.entries(own.bindings).map(([key, binding]) => {
      if ('missing' in binding) {
        return [key, missingBinding(binding.missing)];
      }
      const { exportName, props } = binding;
      const target = exported[exportName];
      if (target === undefined) {
        throw new TypeError(`${key}: the Worker exports no ${exportName}.`);
      }
      return [key, props ? (target as (options: { props: object }) => unknown)({ props }) : target];
    });
    const complete = { ...env, ...Object.fromEntries(bound) } as E;
    completed.set(env as object, complete);
    return complete;
  };
};

/** What an event's span is named after, in constant words: its schedule or its queue, never a message or an address. */
const eventSpan = (event: string, payload: unknown): { name: string; attributes: SpanAttributes } => {
  const { cron, queue, messages } = payload as {
    cron?: string;
    queue?: string;
    messages?: readonly unknown[];
  };
  if (event === 'scheduled') {
    return { name: `cron ${cron}`, attributes: { 'nube.surface': event } };
  }
  if (event === 'queue') {
    const attributes = { 'nube.surface': event, 'messaging.batch.message_count': messages?.length };
    return { name: `queue ${queue}`, attributes };
  }
  return { name: event, attributes: { 'nube.surface': event } };
};

/**
 * Turns an application into a Cloudflare Worker: `handler` (export it as default) serves HTTP and the other
 * handlers you pass. A failure of another handler is described in a `nube.unexpected` line, then thrown on for the
 * platform to retry and to record with its stack, as it would be without Nube.
 */
export const createWorker = <E, C, O extends Record<string, OperationShape>>(
  application: AppManifest<E, C, O>,
  options: WorkerOptions<E> = {}
): WorkerRuntime<E> => {
  // Log lines and capture records carry the trace id of the span Workers traces.
  const manifest: AppManifest<E, C, O> = application.telemetry?.traceId
    ? application
    : { ...application, telemetry: { ...application.telemetry, traceId: nativeTraceId } };
  observeThrough(workersRuntime(options.development === true));
  const dispatch = createRequestDispatcher(manifest, {
    ...options.http,
    transports: options.transports,
    routes: options.routes,
    annotate(call) {
      annotateInvocation(manifest.name, call);
      const { outcome, durationMs = 0 } = call;
      if (outcome) {
        const answer = outcome.ok ? 'ok' : `${outcome.status} ${outcome.code}`;
        showFinished(call.name, answer, performance.now() - durationMs);
      }
    },
  });
  const complete = withOwnExports<E>(options.own);
  const handler: Record<string, unknown> = {
    fetch: (request: Request, env: E, ctx: ExecutionContext) => dispatch(request, complete(env), ctx),
  };
  for (const [event, run] of Object.entries(options.handlers ?? {})) {
    if (typeof run !== 'function') {
      continue;
    }
    handler[event] = async function onEvent(
      this: ExportedHandler<E>,
      payload: unknown,
      env: E,
      context: ExecutionContext
    ) {
      const { name, attributes } = eventSpan(event, payload);
      const startedAt = performance.now();
      nameInvocation(name, attributes);
      let ended = 'failed';
      try {
        const returned = await (run as WorkerEventHandler<E>).call(this, payload, complete(env), context);
        ended = 'ok';
        return returned;
      } catch (error) {
        reportThrown(error, event);
        throw error;
      } finally {
        showFinished(name, ended, startedAt);
      }
    };
  }
  /** A class constructed with the completed `env`. */
  const completed = <Class extends WorkerClass>(Module: Class): Class => {
    const Base = Module as unknown as new (ctx: unknown, env: unknown) => object;
    const Completed = class extends Base {
      constructor(ctx: unknown, env: unknown) {
        super(ctx, complete(env as E));
      }
    };
    return Completed as unknown as Class;
  };
  const worker: WorkerRuntime<E> = {
    handler: handler as ExportedHandler<E>,
    tasks: tasksObject(manifest, complete),
    complete: completed,
    workflow: (name, Module) => observedWorkflow(name, completed(Module) as never),
  };
  return worker;
};
