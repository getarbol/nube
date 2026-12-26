/**
 * Tasks for the operations that declare `task`: a call that outlasts a short wait answers a task, as MCP Tasks
 * (`io.modelcontextprotocol/tasks`, revision 2026-07-28) and RFC 7240's `Prefer: respond-async` define it, and the
 * work goes on in the application's task store, the `NUBE_TASKS` Durable Object binding (`createWorker`'s `tasks`),
 * one object per task. Without that binding every call runs as before. A task belongs to the caller that started it,
 * runs at most once and is kept for its `ttlMs`: an hour, unless its operation declares another. Only types come from
 * the MCP SDK, so a module that builds a task loads none of its runtime.
 */
import type { CallToolResult } from '@modelcontextprotocol/server';
import { Type as t } from 'typebox';
import type { Static } from 'typebox';

import {
  composeOperations,
  isPublishedOperation,
  operationMatchesScopes,
  operationScopes,
} from '../application/manifest';
import type { Invocation, InvocationAuthority, OperationShape } from '../application/manifest';
import { Failure, standardErrors } from '../errors/errors';
import { err, ok } from '../errors/result';
import type { Result } from '../errors/result';
import { takesCredential } from '../identity/principal';
import type { Claims, Principal } from '../identity/principal';
import { isRecord } from '../internal/checks';
import { instantText, nowMs } from '../internal/clock';
import { Timestamp } from '../schemas/dates';
import { Uuid } from '../schemas/fields';
import { timeOrderedUuid } from '../schemas/ids';
import { named } from '../schemas/named';
import { Value } from '../schemas/typebox';

/** How long a call waits for its task to finish before it answers the task instead. */
const TASK_WAIT_MS = 1000;
/** How long a task and its result are kept after the call, unless its operation declares `task: { ttlMs }`. */
const TASK_TTL_MS = 3_600_000;
/** The longest task id admitted: those Nube issues are a namespace, a dot and a UUID. */
export const MAX_TASK_ID_LENGTH = 200;
/** The longest an operation may keep its tasks: a day. */
export const MAX_TASK_TTL_MS = 86_400_000;
/** The group of the task operations, which the framework adds and so describes itself. */
export const TASK_GROUP = 'Operation tasks';
/** What the documents say about that group, unless the service's own `groups` describes it. */
export const TASK_GROUP_DESCRIPTION =
  'The tasks of operations that answer before they finish: read one you started, or cancel one that has not started running.';

/** A task's state as its caller may read it, wherever it is kept. Dates are Unix milliseconds. */
export interface TaskState {
  /** The id its caller reads it by: the application's namespace, a dot and a UUID. */
  taskId: string;
  /** Only `working` changes: a task that completed, failed or was cancelled stays so until it expires. */
  status: 'working' | 'completed' | 'failed' | 'cancelled';
  /** What a person may read about the state, such as why a task was cancelled. */
  statusMessage?: string;
  /** When the call started it, from which `ttlMs` counts. */
  createdAt: number;
  /** When its status last changed. */
  lastUpdatedAt: number;
  /** How long after `createdAt` the task and its result are kept. */
  ttlMs: number;
  /**
   * How often to ask for a task that is still working.
   *
   * @default 2000
   */
  pollIntervalMs?: number;
  /** How the operation ended, which a `completed` or `failed` task always has. */
  result?: Result<unknown, Failure>;
}
/** A task as the store keeps it: the call it runs, as whom, and how it ended; never its input. */
export interface TaskRecord extends TaskState {
  /** The application's namespace, a dot, and a time-ordered UUID. */
  taskId: string;
  /** The name of the operation it runs. */
  operation: string;
  /** Who started it: nobody else reads or cancels it. */
  principal: Principal;
  /** The verified authority of the call, without its bearer token, which is never stored. */
  authority?: Omit<InvocationAuthority, 'token'>;
  /** Set before the work runs, so a task found started but still working is never run again. */
  started: boolean;
}
/** What a task runs with, which stays in the memory of its object and is never stored. */
export interface TaskCall {
  /** What the caller sent, checked again before the operation runs. */
  readonly input: unknown;
  /** The claims of the caller's token, which `features.ts` and `policy.ts` may decide by. */
  readonly claims: Claims;
}
/** The task store's methods, as the Worker calls the Durable Object that keeps one task. */
export interface TaskStore {
  /** Keeps the task, runs it as `call` says and answers it once settled or after `waitMs`. */
  run: (task: TaskRecord, call: TaskCall, waitMs: number) => Promise<TaskRecord>;
  /** The task, or undefined when it expired or another caller started it. */
  get: (taskId: string, principal: Principal) => Promise<TaskRecord | undefined>;
  /** Cancels a task that has not started running; one that has runs to its end. Answers it as `get` does. */
  cancel: (taskId: string, principal: Principal) => Promise<TaskRecord | undefined>;
  /** The task, once it settles or after `waitMs`. */
  settled: (taskId: string, principal: Principal, waitMs: number) => Promise<TaskRecord | undefined>;
}
/** One caller's tasks: start one of the application's operations as a task, read one, or cancel one. */
export interface TaskAccess {
  /** Starts the operation in the task store and answers its task once it settles or after a short wait. */
  start: (operation: string, input: unknown) => Promise<TaskState>;
  /**
   * The caller's task, or undefined for one it did not start, one whose operation its credential does not admit, an
   * unknown one or an expired one.
   */
  get: (taskId: string) => Promise<TaskState | undefined>;
  /** Cancels a task the caller started that has not started running; one that has runs to its end. */
  cancel: (taskId: string) => Promise<TaskState | undefined>;
  /** The task once it leaves its current state, or after a while; undefined once it expired. */
  next: (taskId: string, signal: AbortSignal) => Promise<TaskState | undefined>;
}
/** Who reads a task, as admission verified it, and the bindings to read it with. */
interface TaskCaller<E = unknown> {
  env: E;
  principal: Principal;
  /** The verified authority of the caller; absent for the local development principal. */
  authority?: InvocationAuthority;
  /** The claims of the caller's token; none when admission kept none. */
  claims?: Claims | undefined;
}
/** The application as its tasks read it. */
interface TaskApplication {
  /** What the ids of its tasks start with: an id of another application names none. */
  namespace: string;
  /** Its operations by name, of which a task runs one. */
  operations: Record<string, OperationShape>;
}
/** How long an operation keeps its tasks: its `task.ttlMs`, or an hour. */
const taskTtl = (operation: Pick<OperationShape, 'task'> | undefined): number =>
  typeof operation?.task === 'object' ? operation.task.ttlMs : TASK_TTL_MS;

/** The longest one read waits for a task to settle: longer waits are several reads. */
const SETTLE_WAIT_MS = 25_000;

/**
 * The caller's tasks in the store `env` binds as `NUBE_TASKS`, or undefined without it: a call then runs as
 * usual. Each task has its own object, named by its id, so no task waits for another; an id this application
 * never issues names none.
 */
export const taskAccess = (application: TaskApplication, caller: TaskCaller): TaskAccess | undefined => {
  const binding = (
    caller.env as {
      NUBE_TASKS?: { idFromName: (name: string) => unknown; get: (id: unknown) => TaskStore };
    }
  )?.NUBE_TASKS;
  if (!binding) {
    return undefined;
  }
  const { principal, authority, claims = {} } = caller;
  const prefix = `${application.namespace}.`;
  const store = (taskId: string) => binding.get(binding.idFromName(taskId));
  /** Whether the id is one this application issues: its namespace, a dot and a UUID. */
  const issued = (taskId: string) =>
    taskId.startsWith(prefix) && Value.Check(Uuid, taskId.slice(prefix.length));
  /** The task, unless the caller's token does not grant the operation whose result it holds, or is no credential of it. */
  const readable = (task: TaskRecord | undefined) => {
    const operation = task && application.operations[task.operation];
    const granted = !authority || (operation && operationMatchesScopes(operation, authority.scopes));
    return granted && takesCredential(operation ?? {}, authority) ? task : undefined;
  };
  const readTask = async (taskId: string) => {
    const task = issued(taskId) ? await store(taskId).get(taskId, principal) : undefined;
    return readable(task);
  };
  const kept = authority && {
    surface: authority.surface,
    scopes: authority.scopes,
    clientId: authority.clientId,
    ...(authority.credential ? { credential: authority.credential } : {}),
  };
  return {
    start: async (operation, input) => {
      const now = nowMs();
      const taskId = `${prefix}${timeOrderedUuid()}`;
      const task = { taskId, operation, principal, status: 'working' as const, started: false };
      const started = await store(taskId).run(
        {
          ...task,
          ...(kept ? { authority: kept } : {}),
          createdAt: now,
          lastUpdatedAt: now,
          ttlMs: taskTtl(application.operations[operation]),
        },
        { input, claims },
        TASK_WAIT_MS
      );
      return started;
    },
    get: readTask,
    cancel: async (taskId) => {
      const task = await readTask(taskId);
      return task && (await store(taskId).cancel(taskId, principal));
    },
    next: async (taskId) => {
      const task = await readTask(taskId);
      return task && (await store(taskId).settled(taskId, principal, SETTLE_WAIT_MS));
    },
  };
};

/** A task as REST answers it: its state, then the operation's value or failure once it has one. */
export const Task = named(
  t.Object(
    {
      taskId: t.String({ description: 'The id to read or cancel the task by.' }),
      status: t.Union(
        [t.Literal('working'), t.Literal('completed'), t.Literal('failed'), t.Literal('cancelled')],
        { description: 'Where the task is. Only `working` changes.' }
      ),
      createdAt: t.With(Timestamp, { description: 'When the call started it.' }),
      lastUpdatedAt: t.With(Timestamp, { description: 'When its status last changed.' }),
      ttlMs: t.Integer({ description: 'How long it is kept after `createdAt`, in milliseconds.' }),
      pollIntervalMs: t.Integer({
        description: 'How long to wait before reading it again, in milliseconds.',
      }),
      result: t.Optional(t.Unknown({ description: "The operation's value, once completed." })),
      error: t.Optional(t.With(Failure, { description: "The operation's failure, once failed." })),
    },
    {
      $id: 'OperationTask',
      additionalProperties: false,
      description: 'A call that goes on after it was answered.',
    }
  )
);
/** A task as REST answers it. */
export const taskView = (task: TaskState): Static<typeof Task> => {
  const createdAt = instantText(task.createdAt);
  const lastUpdatedAt = instantText(task.lastUpdatedAt);
  return {
    taskId: task.taskId,
    status: task.status,
    createdAt,
    lastUpdatedAt,
    ttlMs: task.ttlMs,
    pollIntervalMs: task.pollIntervalMs ?? TASK_POLL_MS,
    ...(task.result?.ok === true ? { result: task.result.value } : {}),
    ...(task.result?.ok === false ? { error: task.result.error } : {}),
  };
};

/**
 * `getOperationTask`, `GET /v1/operation-tasks/{taskId}`, which reads a task the caller started, and
 * `cancelOperationTask`, `POST /v1/operation-tasks/{taskId}/cancel`, which cancels one that has not started
 * running: names and paths no resource of a service uses. Either admits any scope of the task operations;
 * someone else's task, one whose operation the token does not grant, or an unknown or expired one, is
 * `INVALID_INPUT` at `/taskId`, their only failure besides admission's.
 */
const taskOperations = (scope: readonly [string, ...string[]], application: TaskApplication) => {
  const answer =
    (method: 'get' | 'cancel') =>
    async ({ env, principal, authority }: Invocation<unknown>, { taskId }: { taskId: string }) => {
      const caller = { env, principal, ...(authority ? { authority } : {}) };
      const task = await taskAccess(application, caller)?.[method](taskId);
      // As MCP answers an unknown task: invalid params, whether it never existed, expired or is another's.
      const issues = [{ path: '/taskId', message: 'must name a task you started' }];
      if (!task) {
        return err(standardErrors.invalidInput.create({ issues }));
      }
      const view = taskView(task);
      return ok(view);
    };
  const taskContract = {
    scope,
    group: TASK_GROUP,
    // The document says of an operation that its task is read here, so it lists these beside it.
    openapi: Object.values(application.operations).some((op) => op.task && isPublishedOperation(op)),
    errors: [],
    input: t.Object(
      {
        taskId: t.String({
          minLength: 1,
          maxLength: MAX_TASK_ID_LENGTH,
          description: 'The id of a task you started.',
        }),
      },
      { additionalProperties: false }
    ),
    output: Task,
    // The handler reads the store as the verified caller, without the application's own context.
    pipeline: { context: (invocation: never) => Promise.resolve(ok(invocation)), middleware: [] },
  };
  const readTask = answer('get') as OperationShape['execute'];
  const cancelTask = answer('cancel') as OperationShape['execute'];
  return {
    getOperationTask: {
      ...taskContract,
      title: 'Read a task',
      description: "Read a task you started: whether it still works, then the operation's value or failure.",
      effect: 'read' as const,
      http: { method: 'GET' as const, path: '/v1/operation-tasks/{taskId}' },
      execute: readTask,
    },
    cancelOperationTask: {
      ...taskContract,
      title: 'Cancel a task',
      description: 'Cancel a task you started that has not started running; one that has runs to its end.',
      effect: 'write' as const,
      http: { method: 'POST' as const, path: '/v1/operation-tasks/{taskId}/cancel' },
      execute: cancelTask,
    },
  };
};
/** The operations `.build()` adds once an operation declares `task`: `getOperationTask` and `cancelOperationTask`. */
export type TaskOperations = ReturnType<typeof taskOperations>;
/** An application's operations, with the task operations when one of them declares `task`. */
export type WithTaskOperations<Ops> = true extends {
  [K in keyof Ops]: Ops[K] extends { task: true | { ttlMs: number } } ? true : false;
}[keyof Ops]
  ? Ops & TaskOperations
  : Ops;

/** The application's operations and, when one of them declares `task`, the task operations. */
export const withTaskOperations = <Ops extends Record<string, OperationShape>>(
  operations: Ops,
  namespace: string
): WithTaskOperations<Ops> => {
  const [first, ...rest] = new Set(
    Object.values(operations).flatMap((op) => (op.task ? operationScopes(op) : []))
  );
  if (first === undefined) {
    return operations as WithTaskOperations<Ops>;
  }
  const withTasks = composeOperations(
    operations,
    taskOperations([first, ...rest], { namespace, operations })
  ) as WithTaskOperations<Ops>;
  return withTasks;
};

/** How often a client should ask for a task that is still working. */
const TASK_POLL_MS = 2000;

/** The Tasks extension's id, which a client declares on each request and a server among its capabilities. */
export const TASKS_EXTENSION = 'io.modelcontextprotocol/tasks';

/** A task as an MCP client reads it, a JSON-RPC result. A failed operation completes the task with a tool error. */
export type McpTask = {
  /** What `tasks/get` and `tasks/cancel` name it by. */
  taskId: string;
  /** A failed operation is `completed` too: its `result` is a tool error. */
  status: 'working' | 'completed' | 'cancelled';
  /** When the call started it, an RFC 3339 instant. */
  createdAt: string;
  /** When its status last changed, an RFC 3339 instant. */
  lastUpdatedAt: string;
  /** How long after `createdAt` it is kept; null for a task that never expires. */
  ttlMs: number | null;
  /** How long the client waits before it asks again. */
  pollIntervalMs: number;
  /** What a person may read about the state, such as why a task was cancelled. */
  statusMessage?: string;
  /** The tool call's result, once completed. */
  result?: CallToolResult;
};

/** The value, when it is a plain object. */
const record = (value: unknown) => (isRecord(value) ? value : undefined);

/** Whether a request's `_meta` declares the Tasks extension. */
export const declaresTasks = (meta: unknown): boolean => {
  const capabilities = record(record(meta)?.['io.modelcontextprotocol/clientCapabilities']);
  const extensions = record(capabilities?.extensions);
  const declared =
    extensions && Object.hasOwn(extensions, TASKS_EXTENSION)
      ? record(extensions[TASKS_EXTENSION])
      : undefined;
  return declared !== undefined && Object.keys(declared).length === 0;
};

/** A Result as a tool call answers it: the value, or the failure as a tool error the model can read. */
export const toolResult = (outcome: Result<unknown, Failure>): CallToolResult => {
  if (!outcome.ok) {
    const failureText = JSON.stringify(outcome.error);
    return { isError: true, content: [{ type: 'text', text: failureText }] };
  }
  const valueText = JSON.stringify(outcome.value);
  return {
    content: [{ type: 'text', text: valueText }],
    structuredContent: outcome.value as Record<string, unknown>,
  };
};

/** A task as an MCP client reads it. A failed operation completes its tool call with a tool error. */
export const mcpTask = (task: TaskState): McpTask => {
  const state = {
    taskId: task.taskId,
    createdAt: instantText(task.createdAt),
    lastUpdatedAt: instantText(task.lastUpdatedAt),
    ttlMs: task.ttlMs,
    pollIntervalMs: task.pollIntervalMs ?? TASK_POLL_MS,
    ...(task.statusMessage === undefined ? {} : { statusMessage: task.statusMessage }),
  };
  if (task.result) {
    const completedResult = toolResult(task.result);
    return { ...state, status: 'completed', result: completedResult };
  }
  return { ...state, status: task.status === 'cancelled' ? 'cancelled' : 'working' };
};
