import { afterEach, describe, expect, it, vi } from 'bun:test';

import { createOpenApi, t } from '../../src';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import { ok } from '../../src/core/errors/result';
import { defineFeatures, fromClaims } from '../../src/core/execution/features';
import type { DefinedFeatures } from '../../src/core/execution/features';
import { taskAccess } from '../../src/core/execution/tasks';
import type { TaskRecord, TaskStore } from '../../src/core/execution/tasks';
import type { Credential, Principal } from '../../src/core/identity/principal';
/**
 * Operations that declare `task`: without a `NUBE_TASKS` binding they always run inline; with one, a call
 * that prefers `respond-async` and outlasts the wait answers a task, which only its caller reads or cancels
 * through the task routes. The task store is the Durable Object class `tasksObject` builds, run here over an
 * in-memory storage: it runs a task at most once, settles one a restart interrupted as OUTCOME_UNKNOWN and
 * deletes its state once the task's TTL has passed.
 */
import { nowMs } from '../../src/core/internal/clock';
import { observeThrough } from '../../src/core/observability/telemetry';
import { createTestHandler } from '../../src/testing';
import { tasksObject } from '../../src/workers/tasks';

// The package's own stand-in for the Workers runtime module, which Node cannot load. Vitest hoists the mock
// above the imports, so the task store's module meets the stand-in.
vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));

const ORIGIN = 'https://notes.example.test';
const WRITE = 'notes:notes:write';
const TASK_ID = /^notes\.[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/v;

/** A promise a test settles itself: what keeps a slow operation working until the test lets it finish. */
const gate = () => {
  const { promise: opened, resolve } = Promise.withResolvers<undefined>();
  return { opened, open: () => resolve(undefined) };
};

/** How often the export ran, and what it waits for before it answers. */
const exports = { runs: vi.fn(), waitFor: Promise.resolve() };

afterEach(() => {
  exports.runs.mockClear();
  exports.waitFor = Promise.resolve();
  vi.restoreAllMocks();
});

/** The fake task namespace's type: what `storedTasks` calls of the binding. */
interface TaskNamespace {
  idFromName: (name: string) => unknown;
  get: (id: unknown) => TaskStore;
}
/** The bindings of the service under test: the task store, when the test binds one. */
interface Env {
  NUBE_TASKS?: TaskNamespace;
}

/** What a test changes of the service and its export. */
interface Stated {
  features?: DefinedFeatures;
  requires?: string[];
  credentials?: readonly Credential[];
  openapi?: boolean;
}

/** A notes service whose export declares `task` and answers once the test lets it. */
const application = (stated: Stated = {}) =>
  registerOperation(
    nube<Env>({
      name: 'notes',
      namespace: 'notes',
      title: 'Notes',
      version: '1',
      origin: ORIGIN,
      tokens: { audience: `${ORIGIN}/mcp` },
      errors: defineErrors({}),
      ...(stated.features ? { features: stated.features } : {}),
    }),
    'exportNotes',
    {
      scope: WRITE,
      title: 'Export notes',
      description: 'Export the notes of the organization.',
      effect: 'write',
      task: true,
      ...(stated.requires ? { requires: stated.requires } : {}),
      ...(stated.credentials ? { credentials: stated.credentials } : {}),
      ...(stated.openapi ? { openapi: true } : {}),
      input: t.Object(
        { format: t.Union([t.Literal('csv'), t.Literal('json')]) },
        { additionalProperties: false },
      ),
      output: t.Object({ rows: t.Integer(), organization: t.String() }, { additionalProperties: false }),
      http: { method: 'POST', path: '/v1/exports' },
    },
    async ({ principal, claims }) => {
      exports.runs(claims);
      await exports.waitFor;
      return ok({ rows: 3, organization: principal.organizationId });
    },
  ).build();

/** A Durable Object's storage, in memory, which serializes what it keeps as the platform's does. */
class MemoryStorage {
  readonly data = new Map<string, unknown>();
  /** When the object's alarm is set for, or null when none is. */
  alarm: number | null = null;
  /** Runs the object's alarm: set once the object exists. */
  wake: () => Promise<void> = async () => {};

  async get<T>(key: string): Promise<T | undefined> {
    return structuredClone(this.data.get(key)) as T | undefined;
  }

  async put(key: string, value: unknown): Promise<void> {
    this.data.set(key, structuredClone(value));
  }

  async deleteAll(): Promise<void> {
    this.data.clear();
    this.alarm = null;
  }

  /** Sets the alarm; one already due fires on the next turn, as the platform runs it at once. */
  async setAlarm(at: number): Promise<void> {
    this.alarm = at;
    if (at <= nowMs()) {
      setTimeout(() => this.wake(), 0);
    }
  }
}

/** The task store class of the application, and one object of it over a fresh storage. */
const taskObject = (app = application(), env: Env = {}) => {
  const Store = tasksObject(app);
  const storage = new MemoryStorage();
  const taskStore = new Store({ storage } as unknown as ConstructorParameters<typeof Store>[0], env);
  /** Runs the object's alarm now, as the platform would when it is due. */
  const alarm = async () => {
    if (!taskStore.alarm) {
      throw new TypeError('The task store has no alarm.');
    }
    await taskStore.alarm();
  };
  storage.wake = alarm;
  return { object: taskStore, storage, alarm };
};

/** A namespace of task objects, one per name, as the `NUBE_TASKS` binding gives them. */
const taskNamespace = (app = application(), env: Env = {}) => {
  const taskObjects = new Map<string, ReturnType<typeof taskObject>>();
  const namespace = {
    idFromName: vi.fn((name: string): unknown => name),
    get: vi.fn((id: unknown): TaskStore => {
      const name = String(id);
      const found = taskObjects.get(name) ?? taskObject(app, env);
      taskObjects.set(name, found);
      return found.object;
    }),
  };
  return { namespace, objects: taskObjects };
};

/** The claims of each synthetic token: two people of one organization, and the first in another one. */
const callers: Record<string, Record<string, unknown>> = {
  'ana-token': { sub: 'user_ana', client_id: 'client_app', org_id: 'org_acme', scope: WRITE },
  'ben-token': { sub: 'user_ben', client_id: 'client_app', org_id: 'org_acme', scope: WRITE },
  'ana-globex-token': { sub: 'user_ana', client_id: 'client_app', org_id: 'org_globex', scope: WRITE },
};

/** The service's handler, whose verifier answers the claims of the tokens above. */
const createHandler = (app = application()) =>
  createTestHandler(app, { verify: async (token) => callers[token] ?? null });

/** A request as `token`: a JSON body when `body` is given. */
const request = (path: string, token: string, init: { body?: unknown; prefer?: string } = {}) =>
  new Request(`${ORIGIN}${path}`, {
    method: init.body === undefined ? 'GET' : 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      ...(init.body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(init.prefer ? { prefer: init.prefer } : {}),
    },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });

/** An export call that prefers to be answered at once. */
const exportCall = (token = 'ana-token') =>
  request('/v1/exports', token, { body: { format: 'csv' }, prefer: 'respond-async' });

/** The code of a problem response. */
const readCode = async (response: Response) => ((await response.json()) as { code: string }).code;

/** A task record as the Worker hands it to the store, started by `principal` at `createdAt`. */
const taskRecord = (principal: Principal, overrides: Partial<TaskRecord> = {}): TaskRecord => {
  const now = nowMs();
  return {
    taskId: `notes.${crypto.randomUUID()}`,
    operation: 'exportNotes',
    principal,
    status: 'working',
    started: false,
    createdAt: now,
    lastUpdatedAt: now,
    ttlMs: 60_000,
    ...overrides,
  };
};

const ana: Principal = {
  actorId: 'user_ana',
  actorKind: 'user',
  organizationId: 'org_acme',
  requestId: '0190f1a2-7b3c-7d4e-8f5a-6b7c8d9e0f1a',
};

describe('tasks without a store', () => {
  it('adds the task routes to an application with a task operation', () => {
    expect(Object.keys(application().operations).toSorted()).toStrictEqual([
      'cancelOperationTask',
      'exportNotes',
      'getOperationTask',
    ]);
  });

  it('publishes the task routes with an operation that is published, and only then', () => {
    expect(createOpenApi(application({ openapi: true })).paths).toMatchObject({
      '/v1/operation-tasks/{taskId}': { get: { operationId: 'getOperationTask' } },
      '/v1/operation-tasks/{taskId}/cancel': { post: { operationId: 'cancelOperationTask' } },
    });
    expect(createOpenApi(application()).paths).toEqual({});
  });

  it('runs the call inline, whatever the caller prefers', async () => {
    const response = await createHandler()(exportCall(), {});
    expect(response.status).toBe(200);
    expect(response.headers.get('preference-applied')).toBeNull();
    expect(await response.json()).toStrictEqual({ rows: 3, organization: 'org_acme' });
    expect(exports.runs).toHaveBeenCalledOnce();
  });

  it('knows no task', async () => {
    const response = await createHandler()(
      request(`/v1/operation-tasks/notes.${crypto.randomUUID()}`, 'ana-token'),
      {},
    );
    expect(response.status).toBe(400);
    expect(await readCode(response)).toBe('INVALID_INPUT');
  });
});

describe('tasks in the store', () => {
  it('answers a call that finishes within the wait with its result', async () => {
    const { namespace } = taskNamespace();
    const response = await createHandler()(exportCall(), { NUBE_TASKS: namespace });
    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({ rows: 3, organization: 'org_acme' });
    expect(namespace.get).toHaveBeenCalledOnce();
    expect(exports.runs).toHaveBeenCalledOnce();
  });

  it('runs inline a call that does not prefer respond-async', async () => {
    const { namespace } = taskNamespace();
    const call = request('/v1/exports', 'ana-token', { body: { format: 'csv' } });
    expect((await createHandler()(call, { NUBE_TASKS: namespace })).status).toBe(200);
    expect(namespace.get).not.toHaveBeenCalled();
  });

  it('answers a call that outlasts the wait with a task only its caller reads', async () => {
    const slow = gate();
    exports.waitFor = slow.opened;
    const { namespace } = taskNamespace();
    const env = { NUBE_TASKS: namespace };
    const dispatch = createHandler();
    const accepted = await dispatch(exportCall(), env);
    expect(accepted.status).toBe(202);
    expect(accepted.headers.get('preference-applied')).toBe('respond-async');
    const task = (await accepted.json()) as { taskId: string; status: string };
    expect(task).toMatchObject({ status: 'working' });
    expect(task.taskId).toMatch(TASK_ID);
    expect(accepted.headers.get('location')).toBe(`${ORIGIN}/v1/operation-tasks/${task.taskId}`);
    const path = `/v1/operation-tasks/${task.taskId}`;

    const taskRead = await dispatch(request(path, 'ana-token'), env);
    expect(taskRead.status).toBe(200);
    expect(await taskRead.json()).toMatchObject({ taskId: task.taskId, status: 'working' });
    // Another person of the organization, or the same person in another one, learns nothing of it.
    for (const stranger of ['ben-token', 'ana-globex-token']) {
      const refused = await dispatch(request(path, stranger), env);
      expect(refused.status).toBe(400);
      expect(await readCode(refused)).toBe('INVALID_INPUT');
      const cancel = await dispatch(request(`${path}/cancel`, stranger, { body: {} }), env);
      expect(cancel.status).toBe(400);
    }
    // It started running, so a cancel leaves it to finish.
    const cancel = await dispatch(request(`${path}/cancel`, 'ana-token', { body: {} }), env);
    expect(cancel.status).toBe(200);
    expect(await cancel.json()).toMatchObject({ status: 'working' });

    slow.open();
    await vi.waitFor(async () => {
      const done = await dispatch(request(path, 'ana-token'), env);
      expect(await done.json()).toMatchObject({
        status: 'completed',
        result: { rows: 3, organization: 'org_acme' },
      });
    });
    expect(exports.runs).toHaveBeenCalledOnce();
  });

  it('hides a task whose operation the token no longer grants', async () => {
    const record = taskRecord(ana, { status: 'completed', started: true, result: ok({ rows: 3 }) });
    const store = {
      get: vi.fn(async () => record),
      cancel: vi.fn(async () => record),
      settled: vi.fn(async () => record),
    } as unknown as TaskStore;
    const env = { NUBE_TASKS: { idFromName: (name: string) => name, get: () => store } };
    const access = (scopes: string[]) =>
      taskAccess(application(), {
        env,
        principal: ana,
        authority: { surface: 'http', scopes, clientId: 'client_app', token: 'token' },
      });
    const granted = access([WRITE]);
    expect(await granted?.get(record.taskId)).toBe(record);
    const { signal } = new AbortController();
    expect(await granted?.next(record.taskId, signal)).toBe(record);
    vi.mocked(store.settled).mockClear();
    const reduced = access(['notes:results:write']);
    expect(await reduced?.get(record.taskId)).toBeUndefined();
    expect(await reduced?.next(record.taskId, signal)).toBeUndefined();
    expect(await reduced?.cancel(record.taskId)).toBeUndefined();
    expect(store.settled).not.toHaveBeenCalled();
    expect(store.cancel).not.toHaveBeenCalled();
  });

  it('hides a task whose operation does not take what its caller presents', async () => {
    const record = taskRecord(ana, { status: 'completed', started: true, result: ok({ rows: 3 }) });
    const store = { get: async () => record } as unknown as TaskStore;
    const env = { NUBE_TASKS: { idFromName: (name: string) => name, get: () => store } };
    const readRecord = async (credential?: Credential, app = application({ credentials: ['session'] })) => {
      const authority = {
        surface: 'http' as const,
        scopes: [WRITE],
        clientId: 'client_app',
        ...(credential ? { credential } : {}),
      };
      return await taskAccess(app, { env, principal: ana, authority })?.get(record.taskId);
    };
    expect(await readRecord('session')).toBe(record);
    expect(await readRecord('consent')).toBeUndefined();
    expect(await readRecord()).toBeUndefined();
    expect(await readRecord(undefined, application())).toBe(record);
  });

  it('refuses an id of another namespace, or one that is no UUID, without asking the store', async () => {
    const { namespace } = taskNamespace();
    const dispatch = createHandler();
    const uuid = crypto.randomUUID();
    for (const taskId of [
      `laboratory.${uuid}`,
      uuid,
      'notes.not-a-uuid',
      `notes.${uuid}x`,
      `notes.${'0'.repeat(200)}`,
    ]) {
      const response = await dispatch(request(`/v1/operation-tasks/${taskId}`, 'ana-token'), {
        NUBE_TASKS: namespace,
      });
      expect(response.status, taskId).toBe(400);
      expect(await readCode(response)).toBe('INVALID_INPUT');
    }
    expect(namespace.get).not.toHaveBeenCalled();
  });
});

describe('the task store object', () => {
  it('runs a task once, as its caller, and keeps the result until it expires', async () => {
    const { object, storage, alarm } = taskObject();
    const authority = { surface: 'http' as const, scopes: [WRITE], clientId: 'client_app' };
    const task = taskRecord(ana, { authority });
    const claims = { sub: 'user_ana', entitlements: ['exports'] };
    const settled = await object.run(task, { input: { format: 'json' }, claims }, 5000);
    expect(exports.runs).toHaveBeenCalledWith(claims);
    expect(settled).toMatchObject({
      status: 'completed',
      started: true,
      result: { ok: true, value: { rows: 3, organization: 'org_acme' } },
    });
    // The input and the claims stayed in memory: the store keeps the task alone.
    expect(JSON.stringify([...storage.data.values()])).not.toMatch(/json|entitlements/v);
    // A settled task wakes once more, to be deleted when it expires.
    expect(storage.alarm).toBe(task.createdAt + task.ttlMs);
    await alarm();
    expect(exports.runs).toHaveBeenCalledOnce();
    expect(await object.get(task.taskId, ana)).toMatchObject({ status: 'completed' });
  });

  it('runs in a span of its own, which says whose call it was and how it ended', async () => {
    const said: Record<string, unknown> = {};
    const names: string[] = [];
    observeThrough({
      development: true,
      enterSpan(name, work, attributes) {
        names.push(name);
        Object.assign(said, attributes);
        return work();
      },
      annotateSpan: ({ attributes }) => Object.assign(said, attributes),
      recordException: () => {},
    });
    const printed = vi.spyOn(console, 'info').mockImplementation(() => {});
    const task = taskRecord(ana);
    await taskObject().object.run(task, { input: { format: 'csv' }, claims: {} }, 5000);
    observeThrough(undefined);
    expect(names).toEqual(['task exportNotes']);
    expect(said).toEqual({
      'service.name': 'notes',
      'operation.name': 'exportNotes',
      'nube.surface': 'http',
      'organization.id': 'org_acme',
      // The request that asked for it, so its log lines and this span are found together.
      'request.id': ana.requestId,
      'nube.outcome': 'success',
    });
    expect(printed).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/^task exportNotes {2}ok {2}\d+ ms$/v),
    );
  });

  it('asks what the organization has enabled by the claims its caller had', async () => {
    const features = defineFeatures({ features: { EXPORTS: 'exports' }, resolve: fromClaims });
    const app = application({ features, requires: [features.EXPORTS] });
    const call = { input: { format: 'json' }, claims: { entitlements: ['exports'] } };
    const enabled = await taskObject(app).object.run(taskRecord(ana), call, 5000);
    expect(enabled).toMatchObject({ status: 'completed' });
    const without = await taskObject(app).object.run(taskRecord(ana), { ...call, claims: {} }, 5000);
    expect(without).toMatchObject({ status: 'failed', result: { error: { code: 'FEATURE_NOT_ENABLED' } } });
  });

  it('runs a task as what its caller presented, which it keeps with its scopes', async () => {
    const { namespace, objects } = taskNamespace(application({ credentials: ['session'] }));
    const authority = { surface: 'http' as const, scopes: [WRITE], clientId: 'client_app', token: 'secret' };
    const access = taskAccess(application({ credentials: ['session'] }), {
      env: { NUBE_TASKS: namespace },
      principal: ana,
      authority: { ...authority, credential: 'session' },
    });
    expect(await access?.start('exportNotes', { format: 'csv' })).toMatchObject({ status: 'completed' });
    const [kept] = [...objects.values()].map(({ storage }) => storage.data.get('task'));
    expect(kept).toMatchObject({ authority: { credential: 'session', scopes: [WRITE] } });
    expect(JSON.stringify(kept)).not.toContain('secret');
  });

  it('refuses to run a task for a caller its operation does not take, or of whom it knows nothing', async () => {
    const reasons: unknown[] = [];
    observeThrough({
      development: true,
      enterSpan: (_name, work) => work(),
      annotateSpan: ({ attributes }) => reasons.push(attributes?.['nube.reason']),
      recordException: () => {},
    });
    const printed = vi.spyOn(console, 'info').mockImplementation(() => {});
    const authority = { surface: 'http' as const, scopes: [WRITE], clientId: 'client_app' };
    const app = application({ credentials: ['session'] });
    for (const owner of [
      { authority },
      { authority: { ...authority, credential: 'consent' as const } },
      {},
    ]) {
      const call = { input: { format: 'csv' }, claims: {} };
      expect(await taskObject(app).object.run(taskRecord(ana, owner), call, 5000)).toMatchObject({
        status: 'failed',
        result: { ok: false, error: { code: 'FORBIDDEN' } },
      });
    }
    observeThrough(undefined);
    expect(exports.runs).not.toHaveBeenCalled();
    expect(reasons).toEqual(['credential', 'credential', 'credential']);
    expect(printed.mock.calls.flat()).toEqual(
      [1, 2, 3].map(() =>
        expect.stringMatching(/^task exportNotes {2}403 FORBIDDEN \(credential\) {2}\d+ ms$/v),
      ),
    );
  });

  it('never runs a task twice while it is running', async () => {
    const slow = gate();
    exports.waitFor = slow.opened;
    const { object, alarm } = taskObject();
    const task = taskRecord(ana);
    const working = await object.run(task, { input: { format: 'csv' }, claims: {} }, 10);
    expect(working).toMatchObject({ status: 'working' });
    await vi.waitFor(() => expect(exports.runs).toHaveBeenCalledOnce());
    // An alarm that fires again mid-run neither repeats the work nor settles it as interrupted.
    await alarm();
    expect(await object.get(task.taskId, ana)).toMatchObject({ status: 'working', started: true });
    slow.open();
    expect(await object.settled(task.taskId, ana, 5000)).toMatchObject({ status: 'completed' });
    expect(exports.runs).toHaveBeenCalledOnce();
  });

  it('settles a started task a restart interrupted as OUTCOME_UNKNOWN, and never runs it', async () => {
    const { object, storage, alarm } = taskObject();
    const task = taskRecord(ana, { started: true });
    // What a previous instance kept before the restart: this one holds no input and runs nothing.
    await storage.put('task', task);
    await alarm();
    expect(await object.get(task.taskId, ana)).toMatchObject({
      status: 'failed',
      result: { ok: false, error: { code: 'OUTCOME_UNKNOWN' } },
    });
    expect(exports.runs).not.toHaveBeenCalled();
  });

  it('settles a task whose input a restart lost before it started as INTERNAL_ERROR', async () => {
    const { object, storage, alarm } = taskObject();
    const task = taskRecord(ana);
    await storage.put('task', task);
    await alarm();
    expect(await object.get(task.taskId, ana)).toMatchObject({
      status: 'failed',
      result: { ok: false, error: { code: 'INTERNAL_ERROR' } },
    });
    expect(exports.runs).not.toHaveBeenCalled();
  });

  it('answers a task only to the actor of the organization that started it', async () => {
    const { object, storage } = taskObject();
    const task = taskRecord(ana);
    await storage.put('task', task);
    expect(await object.get(task.taskId, ana)).toMatchObject({ taskId: task.taskId });
    expect(await object.get(task.taskId, { ...ana, actorId: 'user_ben' })).toBeUndefined();
    expect(await object.get(task.taskId, { ...ana, organizationId: 'org_globex' })).toBeUndefined();
    expect(await object.get(task.taskId, { ...ana, actorKind: 'service' })).toBeUndefined();
    expect(await object.get(`notes.${crypto.randomUUID()}`, ana)).toBeUndefined();
    expect(await object.cancel(task.taskId, { ...ana, actorId: 'user_ben' })).toBeUndefined();
  });

  it('keeps records with legacy ownership requirements private after a class rename', async () => {
    const { object, storage } = taskObject();
    const task = taskRecord(ana);
    for (const owner of [
      { credential: null },
      { credential: 'key_one' },
      { connectionId: 'conn_one' },
      { rpcCaller: 'service' },
    ]) {
      const legacy = { ...task, ...owner };
      await storage.put('task', legacy);
      expect(await object.get(task.taskId, ana)).toBeUndefined();
      expect(await object.settled(task.taskId, ana, 1)).toBeUndefined();
      expect(await object.cancel(task.taskId, ana)).toBeUndefined();
      expect(await storage.get('task')).toEqual(legacy);
    }
  });

  it('cancels a task that has not started, which then never runs', async () => {
    const { object, storage, alarm } = taskObject();
    const task = taskRecord(ana);
    await storage.put('task', task);
    expect(await object.cancel(task.taskId, ana)).toMatchObject({ status: 'cancelled' });
    await alarm();
    expect(await object.get(task.taskId, ana)).toMatchObject({ status: 'cancelled' });
    expect(exports.runs).not.toHaveBeenCalled();
  });

  it('deletes its state once the TTL has passed', async () => {
    const { object, storage, alarm } = taskObject();
    const task = taskRecord(ana);
    expect(await object.run(task, { input: { format: 'csv' }, claims: {} }, 5000)).toMatchObject({
      status: 'completed',
    });
    const expiry = task.createdAt + task.ttlMs;
    vi.spyOn(Temporal.Now, 'instant').mockReturnValue(Temporal.Instant.fromEpochMilliseconds(expiry));
    // Expired, it reads as unknown even before the alarm deletes it.
    expect(await object.get(task.taskId, ana)).toBeUndefined();
    await alarm();
    expect(storage.data.size).toBe(0);
    expect(storage.alarm).toBeNull();
  });
});
