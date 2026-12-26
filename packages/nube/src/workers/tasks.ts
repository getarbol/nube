/**
 * The task store and its executor: one SQLite Durable Object per task keeps it and runs it from its alarm, at
 * once and at most once, so no task waits for another. The input is never stored: it stays in the object's
 * memory until the alarm starts the task.
 */
import { DurableObject } from 'cloudflare:workers';

import type { AppManifest, OperationShape } from '../core/application/manifest';
import { standardErrors } from '../core/errors/errors';
import type { Failure } from '../core/errors/errors';
import { err } from '../core/errors/result';
import type { Result } from '../core/errors/result';
import { callerAnswers, executeOperation } from '../core/execution/execution';
import type { ExecutionCall } from '../core/execution/execution';
import { recordMeter } from '../core/execution/metering';
import type { TaskCall, TaskRecord, TaskStore } from '../core/execution/tasks';
import type { Principal } from '../core/identity/principal';
import { nowMs } from '../core/internal/clock';
import { delay } from '../core/internal/wait';
import { observeCall, outcomeOf } from '../core/observability/calls';
import { recordCapture } from '../core/observability/capture';

/** Where the object keeps its task. */
const KEY = 'task';
/** Whether the reader started the task: the same organization and actor. */
const owns = (task: TaskRecord, principal: Principal) =>
  // A renamed namespace can contain records with additional ownership rules. Never weaken them.
  !('credential' in task || 'connectionId' in task || 'rpcCaller' in task) &&
  task.principal.organizationId === principal.organizationId &&
  task.principal.actorId === principal.actorId &&
  task.principal.actorKind === principal.actorKind;

/**
 * The task store class of an application, which a Worker exports for its `NUBE_TASKS` binding. `complete` adds to
 * `env` what the Worker's handlers add, so a task runs with the bindings its call had.
 */
export const tasksObject = <E, C, O extends Record<string, OperationShape>>(
  manifest: AppManifest<E, C, O>,
  complete: (env: E) => E = (env) => env
): new (state: DurableObject['ctx'], env: E) => DurableObject<E> & TaskStore =>
  class NubeTasks extends DurableObject<E> implements TaskStore {
    constructor(state: DurableObject['ctx'], env: E) {
      super(state, complete(env));
    }
    /** The task's input and its caller's claims, in memory alone, until the task starts. */
    #call: TaskCall | undefined;
    /** Answer the calls waiting for the task to settle. */
    readonly #waiting = new Set<() => void>();
    /** Whether this instance is running the task: a task found started otherwise was interrupted. */
    #running = false;

    /** Keeps the task, has the alarm start it at once, and answers it once it settles or `waitMs` passes. */
    async run(task: TaskRecord, call: TaskCall, waitMs: number): Promise<TaskRecord> {
      this.#call = call;
      await this.ctx.storage.put(KEY, task);
      const latest = await this.#waitingFor(async (settled) => {
        await this.ctx.storage.setAlarm(nowMs());
        await delay(waitMs, settled);
        const stored = await this.ctx.storage.get<TaskRecord>(KEY);
        return stored ?? task;
      });
      return latest;
    }

    /** Runs `work` with a signal aborted when the task settles, from before its first step. */
    async #waitingFor<R>(work: (settled: AbortSignal) => Promise<R>): Promise<R> {
      const settled = new AbortController();
      const wake = () => settled.abort();
      this.#waiting.add(wake);
      try {
        return await work(settled.signal);
      } finally {
        this.#waiting.delete(wake);
      }
    }

    /** The task, when the reader started it and it has not expired. */
    async get(taskId: string, principal: Principal): Promise<TaskRecord | undefined> {
      const task = await this.ctx.storage.get<TaskRecord>(KEY);
      if (!task || task.taskId !== taskId || task.createdAt + task.ttlMs <= nowMs()) {
        return undefined;
      }
      if (!owns(task, principal)) {
        return undefined;
      }
      return task;
    }

    /** The task, once it settles or `waitMs` passes: how a subscription hears of its end without asking again. */
    async settled(taskId: string, principal: Principal, waitMs: number): Promise<TaskRecord | undefined> {
      const settledTask = await this.#waitingFor(async (settled) => {
        const task = await this.get(taskId, principal);
        if (task?.status !== 'working') {
          return task;
        }
        await delay(Math.min(waitMs, task.createdAt + task.ttlMs - nowMs()), settled);
        return await this.get(taskId, principal);
      });
      return settledTask;
    }

    /** Cancels a task the reader started that has not started running; one that has runs to its end. */
    async cancel(taskId: string, principal: Principal): Promise<TaskRecord | undefined> {
      const task = await this.get(taskId, principal);
      if (task?.status !== 'working' || task.started) {
        return task;
      }
      this.#call = undefined;
      const cancelled = { ...task, status: 'cancelled' as const, lastUpdatedAt: nowMs() };
      await this.ctx.storage.put(KEY, cancelled);
      this.#wake();
      return cancelled;
    }

    /** Runs the task, or settles one a restart interrupted, then wakes once more to delete it when it expires. */
    override async alarm(): Promise<void> {
      const pendingCall = this.#call;
      this.#call = undefined;
      const task = await this.ctx.storage.get<TaskRecord>(KEY);
      if (!task || task.createdAt + task.ttlMs <= nowMs()) {
        await this.ctx.storage.deleteAll();
        return;
      }
      if (task.status === 'working' && !this.#running) {
        if (task.started) {
          // A restart interrupted it: it may have done its work, so it never runs again.
          await this.#settle(task, err(standardErrors.outcomeUnknown.create()));
        } else if (pendingCall) {
          await this.#execute(task, pendingCall);
        } else {
          // Its input went with a restart before it started: it never ran.
          await this.#settle(task, err(standardErrors.internal.create()));
        }
      }
      await this.ctx.storage.setAlarm(task.createdAt + task.ttlMs);
    }

    /** Marks the task started, then runs its operation as its caller and keeps the result. */
    async #execute(task: TaskRecord, { input, claims }: TaskCall): Promise<void> {
      const pending: Promise<unknown>[] = [];
      const background = {
        waitUntil: (promise: Promise<unknown>) => {
          pending.push(promise);
        },
      };
      this.#running = true;
      try {
        await this.ctx.storage.put(KEY, { ...task, started: true });
        const operation = manifest.operations[task.operation];
        const surface = task.authority?.surface ?? 'http';
        const answers = callerAnswers(manifest, { principal: task.principal, claims, env: this.env });
        const call: ExecutionCall = { taskId: task.taskId, answers };
        const started = performance.now();
        const { organizationId, requestId } = task.principal;
        const outcome = await observeCall(
          manifest.name,
          { name: `task ${task.operation}`, operation: task.operation, surface, requestId, organizationId },
          async () =>
            operation
              ? await executeOperation({
                  manifest,
                  operation,
                  env: this.env,
                  principal: task.principal,
                  input,
                  authority: task.authority && { ...task.authority, claims },
                  background,
                  call,
                })
              : err(standardErrors.notFound.create()),
          (answer) => outcomeOf(manifest.errors, answer)
        );
        recordCapture(manifest, this.env, background, {
          operation: task.operation,
          surface,
          requestId,
          principal: task.principal,
          requestStarted: started,
          executionStarted: started,
          result: outcome,
          call,
        });
        recordMeter(manifest, this.env, background, {
          operation: task.operation,
          principal: task.principal,
          result: outcome,
          call,
        });
        await this.#settle(task, outcome);
      } finally {
        // A run that could not keep its result leaves its task started: the next alarm settles it.
        this.#running = false;
      }
      await Promise.allSettled(pending);
    }

    /** Answers the calls waiting for the task. */
    #wake(): void {
      for (const wake of this.#waiting) {
        wake();
      }
    }

    /** Keeps how the task ended and answers the calls waiting for it. */
    async #settle(task: TaskRecord, outcome: Result<unknown, Failure>): Promise<void> {
      const status = outcome.ok ? ('completed' as const) : ('failed' as const);
      await this.ctx.storage.put(KEY, {
        ...task,
        started: true,
        status,
        result: outcome,
        lastUpdatedAt: nowMs(),
      });
      this.#wake();
    }
  };
