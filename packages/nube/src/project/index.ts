/** Optional Workers composition for projects whose modules are discovered by `nube prepare`. */
import type { AppManifest, OperationShape } from '../core/application/manifest';
import { deliverUsage } from '../core/execution/metering';
import { createHttpRouteResolver } from '../core/http/paths';
import { annotateSpan } from '../core/observability/telemetry';
import { createWorker } from '../workers/runtime';
import type { WorkerOptions, WorkerRuntime } from '../workers/runtime';
import { projectHandlers } from './handlers';
import type { ProjectEvents } from './handlers';
import { projectRoutes } from './plain-routes';
import type { PlainRoute } from './plain-routes';

export type { ProjectCron, ProjectEvents } from './handlers';
export { tracePostgres } from './postgres';
export type { PlainRoute, PlainRouteMethod } from './plain-routes';

/** The modules a project's Worker composes: its plain routes and its event handlers. */
export interface ProjectModules<E> extends ProjectEvents<E> {
  /**
   * The plain routes by their path, `/webhooks/{provider}`: those the API, discovery and the Worker's other
   * routes leave free.
   */
  plainRoutes?: Readonly<Record<string, PlainRoute<E>>>;
  /** WebSocket handlers verify their own one-use ticket before accepting a connection. */
  upgrades?: Readonly<
    Record<
      string,
      (request: Request, env: E, params: Readonly<Record<string, string>>) => Response | Promise<Response>
    >
  >;
}

/**
 * The project's modules, with the meter's queue when `nube.config.ts` declares one with `meter: { queue: true
 * }`: its consumer hands each batch to `deliverUsage`.
 */
const withUsageQueue = <E, C, O extends Record<string, OperationShape>>(
  { meter }: AppManifest<E, C, O>,
  modules: ProjectModules<E>,
): ProjectModules<E> => {
  if (!meter?.queue) {
    return modules;
  }
  const { name } = meter.queue;
  if (modules.queues && Object.hasOwn(modules.queues, name)) {
    throw new TypeError(`queues/${name} and the meter both consume the queue ${name}: keep one of them.`);
  }
  const queues: ProjectModules<E>['queues'] = {
    ...modules.queues,
    [name]: async (batch, env) => {
      await deliverUsage(batch, env, meter);
    },
  };
  return { ...modules, queues };
};

/** Compose discovered modules through the existing runtime. */
export const createProjectWorker = <E, C, O extends Record<string, OperationShape>>(
  app: AppManifest<E, C, O>,
  modules: ProjectModules<E>,
  options: WorkerOptions<E> = {},
): WorkerRuntime<E> => {
  const routes = projectRoutes(modules.plainRoutes, app.tokens, options);
  const sockets = Object.entries(modules.upgrades ?? {}).map(([path, handler]) => ({
    http: { method: 'GET' as const, path },
    handler,
  }));
  // The dispatcher routes the operations. Here a router only refuses a socket at the address of one.
  if (sockets.length > 0) {
    createHttpRouteResolver([...Object.values(app.operations), ...sockets]);
  }
  const upgrades = createHttpRouteResolver(sockets);
  const base = options.http?.basePath ?? '/api';
  /** The project's socket a WebSocket upgrade below the base path asks for, or null. */
  const upgrade = (request: Request, env: E) => {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith(`${base}/`)) {
      return null;
    }
    const match = upgrades.match(request.method, pathname.slice(base.length));
    if (!match) {
      return null;
    }
    annotateSpan({ name: `GET ${base}${match.path}` });
    return match.definition.handler(request, env, match.parameters);
  };
  const worker = createWorker(app, {
    ...options,
    handlers: projectHandlers(withUsageQueue(app, modules), options.handlers),
    http: { ...options.http, ...(sockets.length > 0 ? { upgrade } : {}) },
    routes,
  });
  return worker;
};
