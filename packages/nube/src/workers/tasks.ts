/**
 * The task store: one Durable Object for each task, which runs it from its alarm once at most. The input is
 * never stored: it waits in memory until the alarm.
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
import { describeOutcome, observeCall } from '../core/observability/calls';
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
 * The task store class of an application, which a Worker exports for its `NUBE_TASKS` binding. `complete`
 * adds to `env` what the Worker's handlers add, so a task runs with the bindings its call had.
 */
export const tasksObject = <E, C, O extends Record<string, OperationShape>>(
  manifest: AppManifest<E, C, O>,
  complete: (env: E) => E = (env) => env,
): new (state: DurableObject['ctx'], env: E) => DurableObject<E> & TaskStore =>
  class NubeTasks extends DurableObject<E> implements TaskStore {
    constructor(state: DurableObject['ctx'], env: E) {
      super(state, complete(env));
    }
    /** The task's input and its caller's claims, in memory alone, until the task starts. */
    #call: TaskCall | undefined;
    /** Aborted once the task settles, for the calls waiting for it. */
    readonly #ending = new AbortController();
    /** Whether this instance is running the task: a task found started otherwise was interrupted. */
    #running = false;

    /** Keeps the task, has the alarm start it at once, and answers it once it settles or `waitMs` passes. */
    async run(task: TaskRecord, call: TaskCall, waitMs: number): Promise<TaskRecord> {
      this.#call = call;
      await this.ctx.storage.put(KEY, task);
      await this.ctx.storage.setAlarm(nowMs());
      await delay(waitMs, this.#ending.signal);
      return (await this.ctx.storage.get<TaskRecord>(KEY)) ?? task;
    }

    /** The task, when the reader started it and it has not expired. */
    async get(taskId: string, principal: Principal): Promise<TaskRecord | undefined> {
      const task = await this.ctx.storage.get<TaskRecord>(KEY);
      const isTheirs =
        task?.taskId === taskId && task.createdAt + task.ttlMs > nowMs() && owns(task, principal);
      return isTheirs ? task : undefined;
    }

    /** The task, once it settles or `waitMs` passes: how a subscription hears of its end without asking again. */
    async settled(taskId: string, principal: Principal, waitMs: number): Promise<TaskRecord | undefined> {
      const task = await this.get(taskId, principal);
      if (task?.status !== 'working') {
        return task;
      }
      await delay(Math.min(waitMs, task.createdAt + task.ttlMs - nowMs()), this.#ending.signal);
      return await this.get(taskId, principal);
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
      this.#ending.abort();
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
      const { operation: name, principal, authority } = task;
      this.#running = true;
      try {
        await this.ctx.storage.put(KEY, { ...task, started: true });
        const operation = manifest.operations[name];
        const surface = authority?.surface ?? 'http';
        const answers = callerAnswers(manifest, { principal, claims, env: this.env });
        const call: ExecutionCall = { taskId: task.taskId, answers };
        const started = performance.now();
        const { organizationId, requestId } = principal;
        const outcome = await observeCall(
          manifest.name,
          { name: `task ${name}`, operation: name, surface, requestId, organizationId },
          async () =>
            operation
              ? await executeOperation({
                  manifest,
                  operation,
                  env: this.env,
                  principal,
                  input,
                  authority: authority && { ...authority, claims },
                  background,
                  call,
                })
              : err(standardErrors.notFound.create()),
          (answer) => describeOutcome(manifest.errors, answer),
        );
        const executed = { operation: name, principal, result: outcome, call };
        recordCapture(manifest, this.env, background, {
          ...executed,
          surface,
          requestId,
          requestStarted: started,
          executionStarted: started,
        });
        recordMeter(manifest, this.env, background, executed);
        await this.#settle(task, outcome);
      } finally {
        // A run that could not keep its result leaves its task started: the next alarm settles it.
        this.#running = false;
      }
      await Promise.allSettled(pending);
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
      this.#ending.abort();
    }
  };
