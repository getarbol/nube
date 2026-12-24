/**
 * How a declaration ends a call with an error of its catalog: `throw errors.CODE()`, in a handler, the
 * middleware of a folder or the project's context. Only the declared codes and the standard ones are answered.
 */
import { afterEach, expect, it, vi } from 'vite-plus/test';

import {
  defineContext,
  defineErrors,
  defineHandler,
  defineMiddleware,
  FieldIssues,
  nube,
  t,
} from '../../src';
import { bindContext, bindRoute } from '../../src/bind';
import { createTestHandler } from '../../src/testing';

const origin = 'https://notes.example.test';
const catalog = defineErrors({
  NOTE_NOT_FOUND: { status: 404, message: 'No note has that id.' },
  NOTE_LOCKED: {
    status: 409,
    message: 'Another person is editing this note.',
    dataSchema: t.Object({ minutes: t.Integer() }, { additionalProperties: false }),
  },
  NOTE_INCOMPLETE: {
    status: 422,
    message: 'The note is not complete.',
    dataSchema: t.Object({ issues: FieldIssues }, { additionalProperties: false }),
  },
});
const base = nube({
  name: 'notes',
  namespace: 'notes',
  title: 'Notes',
  version: '1',
  origin,
  tokens: {},
  errors: catalog,
});
type Handler = Parameters<typeof defineHandler>[0]['handler'];
/** The codes of this catalog, as a project's generated types register them. */
type Thrown = Record<
  'NOTE_INCOMPLETE' | 'NOTE_NOT_FOUND' | 'FORBIDDEN' | 'NOTE_LOCKED',
  (details?: object) => Error
>;

afterEach(() => {
  vi.restoreAllMocks();
});

/** The status and body of one call to a route with this handler, middleware and declared codes. */
const call = async (
  handler: (context: { errors: Thrown }) => unknown,
  options: { declared?: string[]; middleware?: unknown; context?: unknown } = {}
) => {
  const { declared = ['NOTE_NOT_FOUND', 'NOTE_LOCKED'], middleware, context } = options;
  const route = defineHandler({
    description: 'Open a note.',
    permissions: false,
    errors: declared as never,
    output: { opened: t.Boolean() },
    handler: handler as unknown as Handler,
  } as never);
  const application = context ? bindContext(base, context as never) : base;
  const app = application
    .mount(
      bindRoute(application as typeof base, route as never, {
        method: 'POST',
        path: '/v1/notes',
        name: 'openNote',
        ...(middleware ? { middleware: [middleware as never] } : {}),
      })
    )
    .build();
  const dispatch = createTestHandler(app, {
    verify: async () => ({ sub: 'user_ana', org_id: 'org_acme', client_id: 'client_app' }),
  });
  const request = new Request(`${origin}/v1/notes`, {
    method: 'POST',
    headers: { authorization: 'Bearer token', 'content-type': 'application/json' },
    body: '{}',
  });
  const response = await dispatch(request, {});
  const body = (await response.json()) as Record<string, unknown>;
  return { status: response.status, body };
};

it("lists the fields to correct of an error whose data takes them, and no other error's data", async () => {
  const incomplete = await call(
    ({ errors }) => {
      throw errors.NOTE_INCOMPLETE({
        issues: [
          { path: '/title', message: 'A title is required.', code: 'REQUIRED' },
          { path: '/tags/0', message: 'Too long.' },
        ],
      });
    },
    { declared: ['NOTE_INCOMPLETE'] }
  );
  expect(incomplete.status).toBe(422);
  expect(incomplete.body).toMatchObject({
    code: 'NOTE_INCOMPLETE',
    errors: [
      { pointer: '/title', detail: 'A title is required.', code: 'REQUIRED' },
      { pointer: '/tags/0', detail: 'Too long.' },
    ],
  });
  const locked = await call(({ errors }) => {
    throw errors.NOTE_LOCKED({ minutes: 5 });
  });
  expect(locked.body).not.toHaveProperty('errors');
});

it('answers a thrown error with its status, code and data, however deep it was thrown', async () => {
  const missing = await call(({ errors }) => {
    throw errors.NOTE_NOT_FOUND();
  });
  expect(missing).toMatchObject({
    status: 404,
    body: { code: 'NOTE_NOT_FOUND', title: 'No note has that id.' },
  });
  const rollback = vi.fn();
  /** A database's transaction: an exception rolls it back, as any driver does. */
  const transaction = async (work: () => Promise<void>) => {
    try {
      await work();
    } catch (error) {
      rollback();
      throw error;
    }
  };
  const locked = await call(async ({ errors }) => {
    await transaction(async () => {
      throw errors.NOTE_LOCKED({ minutes: 5 });
    });
    return { opened: true };
  });
  expect(locked).toMatchObject({ status: 409, body: { code: 'NOTE_LOCKED' } });
  expect(rollback).toHaveBeenCalledOnce();
  const standard = await call(({ errors }) => {
    throw errors.FORBIDDEN();
  });
  expect(standard).toMatchObject({ status: 403, body: { code: 'FORBIDDEN' } });
});

it('keeps an undeclared error and any other exception out of the answer', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const log = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const undeclared = await call(
    ({ errors }) => {
      throw errors.NOTE_NOT_FOUND();
    },
    { declared: [] }
  );
  expect(undeclared).toMatchObject({ status: 500, body: { code: 'INTERNAL_ERROR' } });
  const unexpected = await call(() => {
    throw Object.assign(new Error('password=secret'), { code: 'NOTE_NOT_FOUND' });
  });
  expect(unexpected).toMatchObject({ status: 500, body: { code: 'INTERNAL_ERROR' } });
  expect(JSON.stringify([unexpected.body, log.mock.calls])).not.toContain('secret');
});

it('ends the call from a folder middleware or the context, before the handler runs', async () => {
  const handler = vi.fn(() => ({ opened: true }));
  const middleware = defineMiddleware({
    errors: ['NOTE_LOCKED'],
    handler({ errors }) {
      throw (errors as unknown as Thrown).NOTE_LOCKED({ minutes: 1 });
    },
  });
  const stopped = await call(handler, { declared: [], middleware });
  expect(stopped).toMatchObject({ status: 409, body: { code: 'NOTE_LOCKED' } });
  const context = defineContext(({ errors, principal }) => {
    if (principal.actorKind === 'user') {
      throw errors.FORBIDDEN();
    }
    return { reader: principal.actorId };
  });
  const refused = await call(handler, { context });
  expect(refused).toMatchObject({ status: 403, body: { code: 'FORBIDDEN' } });
  expect(handler).not.toHaveBeenCalled();
  // A middleware that goes on answers what the handler threw.
  const passes = defineMiddleware({ handler: (_context, next) => next({ reader: 'ana' }) });
  const downstream = await call(
    ({ errors }) => {
      throw errors.NOTE_NOT_FOUND();
    },
    { middleware: passes }
  );
  expect(downstream.status).toBe(404);
});
