/**
 * The MCP Tasks extension (`io.modelcontextprotocol/tasks`, revision 2026-07-28) on the official SDK, in the
 * wire format `@modelcontextprotocol/ext-tasks` defines: the declared extension, `tasks/get`, `tasks/cancel`,
 * and the task filter of `subscriptions/listen`. They are a few lines of their own rather than that package's
 * guards, which load all of zod. `@arbol-ai/nube/mcp/tasks` exports them, so a server that relays another's
 * tasks, through a `TaskAccess` of its own, serves the same methods.
 */
import {
  classifyInboundRequest,
  ProtocolError,
  ProtocolErrorCode,
  SERVER_INFO_META_KEY,
  SUBSCRIPTION_ID_META_KEY,
} from '@modelcontextprotocol/server';
import type { InboundHttpRequest, McpServer, StandardSchemaV1 } from '@modelcontextprotocol/server';

import { declaresTasks, MAX_TASK_ID_LENGTH, mcpTask, TASKS_EXTENSION } from '../core/execution/tasks';
import type { McpTask, TaskAccess, TaskState } from '../core/execution/tasks';
import { isRecord } from '../core/internal/checks';
import { nowMs } from '../core/internal/clock';
import { delay } from '../core/internal/wait';

export { MAX_TASK_ID_LENGTH } from '../core/execution/tasks';
export { declaresTasks, mcpTask, TASKS_EXTENSION, toolResult } from '../core/execution/tasks';
export type { McpTask } from '../core/execution/tasks';
export type { TaskAccess, TaskRecord, TaskState } from '../core/execution/tasks';

/** The most tasks one subscription follows. */
const MAX_FOLLOWED_TASKS = 32;
/** The shortest wait between two reads of a task that has not changed. */
const MIN_WAIT_MS = 1000;
/** How many reads of a task may fail in a row before the subscription ends with the failure. */
const MAX_FAILED_READS = 3;

/** Whether a value is an id a task may be asked for by; `TaskAccess` checks the rest. */
const isTaskId = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= MAX_TASK_ID_LENGTH;

/** The params of `tasks/get` and `tasks/cancel`: the task's id. */
const TaskIdParams: StandardSchemaV1<unknown, { taskId: string }> = {
  '~standard': {
    version: 1,
    vendor: 'nube',
    validate: (params) => {
      const taskId = isRecord(params) ? params.taskId : undefined;
      if (!isTaskId(taskId)) {
        return { issues: [{ message: `taskId takes from 1 to ${MAX_TASK_ID_LENGTH} characters` }] };
      }
      return { value: { taskId } };
    },
  },
};

/**
 * Declares the Tasks extension on `server` and serves `tasks/get` and `tasks/cancel` for the caller's tasks.
 */
export const attachTasks = (server: McpServer, tasks: TaskAccess): void => {
  server.server.registerCapabilities({ extensions: { [TASKS_EXTENSION]: {} } });
  const find = async (method: 'get' | 'cancel', taskId: string) => {
    const task = await tasks[method](taskId);
    if (!task) {
      throw new ProtocolError(ProtocolErrorCode.InvalidParams, 'Unknown task');
    }
    return task;
  };
  server.server.setRequestHandler('tasks/get', { params: TaskIdParams }, async ({ taskId }) =>
    mcpTask(await find('get', taskId))
  );
  server.server.setRequestHandler('tasks/cancel', { params: TaskIdParams }, async ({ taskId }) => {
    await find('cancel', taskId);
    return {};
  });
};

/** A `subscriptions/listen` request for the states of some tasks. */
interface TaskSubscription {
  /** The JSON-RPC id of the request, which names the subscription on each of its notifications. */
  id: string | number;
  /** The ids it asks for, as sent: not checked yet. */
  taskIds: unknown;
  /** Whether the client declared the Tasks extension on the request. */
  declared: boolean;
}

/** The task subscription an MCP request is, or undefined for any other. */
export const taskSubscription = (request: Request, body: string): TaskSubscription | undefined => {
  if (!body.includes('subscriptions/listen')) {
    return undefined;
  }
  let message: unknown;
  try {
    message = JSON.parse(body);
  } catch {
    return undefined;
  }
  const header = (name: string) => request.headers.get(name) ?? undefined;
  const inbound = {
    httpMethod: request.method,
    protocolVersionHeader: header('mcp-protocol-version'),
    mcpMethodHeader: header('mcp-method'),
    mcpNameHeader: header('mcp-name'),
    body: message,
  };
  // The SDK reads an undefined header as one the request lacks.
  const route = classifyInboundRequest(inbound as InboundHttpRequest);
  if (route.kind !== 'modern' || route.messageKind !== 'request') {
    return undefined;
  }
  const { id, method, params } = route.message;
  const notifications: unknown = params?.notifications;
  if (
    method !== 'subscriptions/listen' ||
    !isRecord(notifications) ||
    !Object.hasOwn(notifications, 'taskIds')
  ) {
    return undefined;
  }
  const declared = declaresTasks(params?._meta);
  return { id, taskIds: notifications.taskIds, declared };
};

/** How a task subscription is served. */
interface TaskSubscriptionOptions {
  /** The request's signal, aborted when the client leaves. */
  signal: AbortSignal;
  /** The server, as the subscription's last message names it. */
  serverInfo?: {
    /** The service's name, the same as in `initialize`. */
    name: string;
    /** The version it runs. */
    version: string;
  };
  /** Told of the failure that ended a subscription, or kept it from starting; the client reads a generic one. */
  onerror?: (error: unknown) => void;
}

/** How long a subscription stays silent before it sends a comment, which keeps its connection open. */
const KEEP_ALIVE_MS = 15_000;

/** One JSON-RPC message as a Server-Sent Event, as the SDK writes them. */
const frame = (message: object) =>
  `event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', ...message })}\n\n`;

/** A refusal of the subscription, before its stream starts. */
const refusal = (
  id: string | number,
  status: number,
  error: { code: number; message: string; data?: unknown }
) => Response.json({ jsonrpc: '2.0', id, error }, { status, headers: { 'cache-control': 'no-store' } });

/** The ids a subscription asks for, or undefined when they are not from one to the most it may follow. */
const askedIds = (taskIds: unknown): string[] | undefined => {
  if (!Array.isArray(taskIds) || taskIds.length === 0 || taskIds.length > MAX_FOLLOWED_TASKS) {
    return undefined;
  }
  if (!taskIds.every(isTaskId)) {
    return undefined;
  }
  return taskIds;
};

/** Whether a task has ended, or is no longer kept. */
const settled = (task: TaskState) => task.status !== 'working' || task.createdAt + task.ttlMs <= nowMs();

/**
 * The state after `known`, or undefined once the task expired, stopped being the caller's or nobody reads it
 * any longer. A read that fails is tried again, up to the limit of failures in a row.
 */
const nextState = async (
  tasks: TaskAccess,
  known: TaskState,
  signal: AbortSignal
): Promise<TaskState | undefined> => {
  let failures = 0;
  while (!signal.aborted && !settled(known)) {
    const asked = nowMs();
    try {
      const latest = await tasks.next(known.taskId, signal);
      failures = 0;
      if (latest?.status !== known.status || latest.lastUpdatedAt !== known.lastUpdatedAt) {
        return latest;
      }
    } catch (error) {
      failures += 1;
      if (failures === MAX_FAILED_READS) {
        throw error;
      }
    }
    // A store that answers at once, or fails at once, is not asked again at once.
    await delay(Math.max(MIN_WAIT_MS - (nowMs() - asked), 0), signal);
  }
  return undefined;
};

/**
 * Each task's current state, then each later one, until none is left to wait for.
 *
 * @yields {McpTask} Each state, as the complete task MCP sends.
 */
const states = async function* states(tasks: TaskAccess, current: readonly TaskState[], signal: AbortSignal) {
  const waiting = new Map<string, Promise<TaskState | undefined>>();
  const wait = (known: TaskState) => {
    const next = nextState(tasks, known, signal);
    // Its failure is read below, unless the reader leaves first and nobody asks for it.
    next.catch(() => undefined);
    waiting.set(known.taskId, next);
  };
  for (const task of current) {
    wait(task);
    yield mcpTask(task);
  }
  while (waiting.size > 0) {
    const [taskId, task] = await Promise.race(
      [...waiting].map(async ([id, next]) => [id, await next] as const)
    );
    waiting.delete(taskId);
    if (signal.aborted) {
      return;
    }
    if (task) {
      wait(task);
      yield mcpTask(task);
    }
  }
};

/**
 * The caller's tasks among `taskIds`, each read once: a task that cannot be read is left out like an unknown
 * one, and when that leaves none, the failure is thrown, so an outage never reads as an unknown task.
 */
const currentTasks = async (tasks: TaskAccess, taskIds: readonly string[]): Promise<TaskState[]> => {
  const answers = await Promise.allSettled([...new Set(taskIds)].map((taskId) => tasks.get(taskId)));
  const found = answers.flatMap((answer) =>
    answer.status === 'fulfilled' && answer.value ? [answer.value] : []
  );
  const failed = answers.find((answer) => answer.status === 'rejected');
  if (failed && found.length === 0) {
    throw failed.reason;
  }
  return found;
};

/** Answers a task subscription with its event stream: the acknowledgement, which names the ids accepted. */
export const serveTaskSubscription = async (
  { id, taskIds, declared }: TaskSubscription,
  tasks: TaskAccess,
  { signal, serverInfo, onerror }: TaskSubscriptionOptions
): Promise<Response> => {
  if (!declared) {
    return refusal(id, 400, {
      code: ProtocolErrorCode.MissingRequiredClientCapability,
      message: 'The Tasks extension is required',
      data: { requiredCapabilities: { extensions: { [TASKS_EXTENSION]: {} } } },
    });
  }
  const asked = askedIds(taskIds);
  if (!asked) {
    return refusal(id, 200, {
      code: ProtocolErrorCode.InvalidParams,
      message: `Invalid params: taskIds takes from 1 to ${MAX_FOLLOWED_TASKS} ids of 1 to ${MAX_TASK_ID_LENGTH} characters`,
    });
  }
  const left = new AbortController();
  const reading = AbortSignal.any([signal, left.signal]);
  const internal = { code: ProtocolErrorCode.InternalError, message: 'Internal error' };
  let current: TaskState[];
  try {
    current = await currentTasks(tasks, asked);
  } catch (error) {
    onerror?.(error);
    return refusal(id, 200, internal);
  }
  const _meta = { [SUBSCRIPTION_ID_META_KEY]: id };
  const encoder = new TextEncoder();
  const updates = states(tasks, current, reading);
  let next: Promise<IteratorResult<McpTask>> | undefined;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const notifications = { taskIds: current.map((task) => task.taskId) };
      const params = { notifications, _meta };
      controller.enqueue(
        encoder.encode(frame({ method: 'notifications/subscriptions/acknowledged', params }))
      );
    },
    async pull(controller) {
      // The read a keep-alive interrupted goes on: no state is lost between two pulls.
      next ??= updates.next();
      const silence = new AbortController();
      try {
        const update = await Promise.race([next, delay(KEEP_ALIVE_MS, silence.signal)]);
        if (reading.aborted) {
          // The client left: nobody reads what follows.
          return;
        }
        if (!update) {
          controller.enqueue(encoder.encode(': keepalive\n\n'));
          return;
        }
        next = undefined;
        if (!update.done) {
          const params = { ...update.value, _meta };
          // `notifications/tasks` is the method of the `io.modelcontextprotocol/tasks` extension (SEP-2663,
          // schema 2026-07-28), not the legacy 2025-11-25 core `notifications/tasks/status` the SDK still names.
          controller.enqueue(encoder.encode(frame({ method: 'notifications/tasks', params })));
          return;
        }
        const ending = serverInfo ? { ..._meta, [SERVER_INFO_META_KEY]: serverInfo } : _meta;
        controller.enqueue(encoder.encode(frame({ id, result: { resultType: 'complete', _meta: ending } })));
        controller.close();
      } catch (error) {
        onerror?.(error);
        controller.enqueue(encoder.encode(frame({ id, error: internal })));
        controller.close();
      } finally {
        silence.abort();
      }
    },
    cancel: () => left.abort(),
  });
  const response = new Response(stream, {
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache, no-transform',
      'x-accel-buffering': 'no',
    },
  });
  return response;
};
