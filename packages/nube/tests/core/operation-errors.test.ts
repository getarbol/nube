/**
 * How a declaration ends a call with an error of its catalog: `throw errors.CODE()`, in a handler, the
 * middleware of a folder or the project's context. Only the declared codes and the standard ones are
 * answered.
 */
import { afterEach, describe, expect, it, vi } from 'bun:test';

import {
  defineContext,
  defineErrors,
  defineHandler,
  defineMiddleware,
  FieldIssues,
  nube,
  OperationError,
  t,
} from '../../src';
import { bindContext, bindRoute } from '../../src/bind';
import { createOpenApi } from '../../src/core/documents/openapi';
import { operationDocs } from '../../src/core/documents/operation-docs';
import { delay } from '../../src/core/internal/wait';
import { UpstreamError } from '../../src/fetch';
import { createTestHandler } from '../../src/testing';

const origin = 'https://notes.example.test';
const catalog = defineErrors({
  NOTE_NOT_FOUND: 404,
  NOTE_LOCKED: {
    status: 409,
    dataSchema: t.Object({ minutes: t.Integer() }, { additionalProperties: false }),
  },
  NOTE_MOVED: {
    status: 409,
    dataSchema: t.Object({ notebook: t.String() }, { additionalProperties: false }),
  },
  NOTE_INCOMPLETE: {
    status: 422,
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
  'NOTE_INCOMPLETE' | 'NOTE_MOVED' | 'NOTE_NOT_FOUND' | 'FORBIDDEN' | 'NOTE_LOCKED' | 'UPSTREAM_UNAVAILABLE',
  (details?: object) => Error
>;

afterEach(() => {
  vi.restoreAllMocks();
});

/** The status and body of one call to a route with this handler, middleware and declared codes. */
const call = async (
  handler: (context: { errors: Thrown }) => unknown,
  options: { declared?: string[]; middleware?: unknown; context?: unknown } = {},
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
      }),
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
    { declared: ['NOTE_INCOMPLETE'] },
  );
  expect(incomplete.status).toBe(422);
  expect(incomplete.body).toMatchObject({
    code: 'NOTE_INCOMPLETE',
    errors: [
      { pointer: '/title', detail: 'A title is required.', code: 'REQUIRED' },
      { pointer: '/tags/0', detail: 'Too long.' },
    ],
  });
  expect(incomplete.body).not.toHaveProperty('data');
  const locked = await call(({ errors }) => {
    throw errors.NOTE_LOCKED({ minutes: 5 });
  });
  expect(locked.body).not.toHaveProperty('errors');
});

describe('the seconds that a caller waits', () => {
  const own = defineErrors({
    NOTE_PRINTING: { status: 409, retryable: true, retryAfter: 30, dataSchema: { copies: t.Integer() } },
  });
  const service = nube({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin,
    tokens: {},
    errors: own,
  });
  type Waited = 'LOGIN_COOLING_DOWN' | 'NOTE_PRINTING' | 'RATE_LIMITED' | 'VERSION_CONFLICT';
  /** What `Retry-After` says when a handler ends with this error. */
  const retryAfter = async (
    thrown: (errors: Record<Waited, (...given: object[]) => Error>) => Error,
  ): Promise<string | null> => {
    const route = defineHandler({
      description: 'Look up a note.',
      permissions: false,
      errors: ['LOGIN_COOLING_DOWN', 'NOTE_PRINTING', 'VERSION_CONFLICT'],
      output: { found: t.Boolean() },
      handler: ({ errors }: { errors: never }) => {
        throw thrown(errors);
      },
    } as never);
    const app = service
      .mount(bindRoute(service, route as never, { method: 'GET', path: '/v1/notes', name: 'lookUpNote' }))
      .build();
    const dispatch = createTestHandler(app, {
      verify: async () => ({ sub: 'user_ana', org_id: 'org_acme', client_id: 'client_app' }),
    });
    const headers = { authorization: 'Bearer token' };
    const response = await dispatch(new Request(`${origin}/v1/notes`, { headers }), {});
    return response.headers.get('retry-after');
  };

  it('are those really left when the failure says them, in whole seconds', async () => {
    expect(await retryAfter((errors) => errors.LOGIN_COOLING_DOWN({ retryAfter: 839.2 }))).toBe('840');
    expect(await retryAfter((errors) => errors.NOTE_PRINTING({ copies: 2 }, { retryAfter: 4 }))).toBe('4');
    expect(await retryAfter((errors) => errors.RATE_LIMITED({ retryAfter: 12 }))).toBe('12');
    // The pause ended while the call was on its way.
    expect(await retryAfter((errors) => errors.LOGIN_COOLING_DOWN({ retryAfter: -3 }))).toBe('0');
  });

  it('are those its error declares when the failure says none', async () => {
    expect(await retryAfter((errors) => errors.LOGIN_COOLING_DOWN())).toBe('120');
    expect(await retryAfter((errors) => errors.NOTE_PRINTING({ copies: 2 }))).toBe('30');
    expect(await retryAfter((errors) => errors.LOGIN_COOLING_DOWN({ retryAfter: Number.NaN }))).toBe('120');
  });

  it('go with an error that a module of the project builds itself', async () => {
    const cause = new Error('not ready');
    const pause = () =>
      new OperationError(own.LOGIN_COOLING_DOWN.create(), { retryAfter: 60, message: 'wait', cause });
    expect(pause()).toMatchObject({ message: 'wait', cause, retryAfter: 60 });
    expect(await retryAfter(pause)).toBe('60');
  });

  it('are said of no error that tells nobody to wait', async () => {
    expect(await retryAfter((errors) => errors.VERSION_CONFLICT())).toBeNull();
  });
});

it('says which system did not answer in the log, and never to the caller', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const refused = new Error('connect ECONNREFUSED claims.example.test');
  const answer = await call(({ errors }) => {
    console.error('The portal of claims did not answer.', refused);
    throw errors.UPSTREAM_UNAVAILABLE();
  });
  expect(answer.status).toBe(503);
  expect(answer.body).toMatchObject({ code: 'UPSTREAM_UNAVAILABLE', retryable: true });
  expect(JSON.stringify(answer.body)).not.toContain('claims');
  expect(logged).toHaveBeenCalledWith('The portal of claims did not answer.', refused);
});

describe('the line of a call that failed', () => {
  /** The `nube.operation.failed` lines one call writes. */
  const readLines = async (handler: Parameters<typeof call>[0], declared?: string[]) => {
    const lines: Record<string, unknown>[] = [];
    vi.spyOn(console, 'warn').mockImplementation((line: string) => {
      lines.push(JSON.parse(line) as Record<string, unknown>);
    });
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { status } = await call(handler, declared ? { declared } : {});
    return {
      status,
      lines: lines.filter(({ event }) => event === 'nube.operation.failed'),
      errors: errors.mock.calls.flat().map(String),
    };
  };

  it('says the code and the status of an error of the catalog, which is no error of the server', async () => {
    const { lines, errors: logged } = await readLines(
      ({ errors }) => {
        throw errors.NOTE_MOVED({ notebook: 'notebook of Ana' });
      },
      ['NOTE_MOVED'],
    );
    expect(lines).toEqual([
      {
        event: 'nube.operation.failed',
        operation: 'openNote',
        surface: 'http',
        requestId: expect.any(String) as unknown,
        errorCode: 'NOTE_MOVED',
        httpStatus: 409,
      },
    ]);
    expect(logged).toEqual([]);
  });

  it('says how another service failed, which the caller never learns', async () => {
    const {
      status,
      lines,
      errors: logged,
    } = await readLines(() => {
      throw new UpstreamError('refused', { status: 401, refusal: { detail: 'Ana is unknown' } });
    });
    expect(status).toBe(503);
    expect(lines).toEqual([expect.objectContaining({ errorCode: 'UPSTREAM_UNAVAILABLE', httpStatus: 503 })]);
    expect(logged).toEqual(['UpstreamError: UPSTREAM_UNAVAILABLE: refused 401']);
  });

  it('names the declared fields to correct, and hides a key the contract does not declare', async () => {
    const { lines } = await readLines(
      ({ errors }) => {
        throw errors.NOTE_INCOMPLETE({
          issues: [{ path: '/readers/ana@example.test', message: 'Ana has no access.' }],
        });
      },
      ['NOTE_INCOMPLETE'],
    );
    expect(lines[0]).toMatchObject({ errorCode: 'NOTE_INCOMPLETE', fields: ['/*/*'] });
    expect(JSON.stringify(lines).toLowerCase()).not.toContain('ana');
  });

  it('writes none for a call that succeeds', async () => {
    expect(await readLines(() => ({ opened: true }))).toEqual({ status: 200, lines: [], errors: [] });
  });
});

/** The schema the OpenAPI document gives the error whose data the caller receives. */
const movedProblem = () => {
  const route = defineHandler({
    description: 'Open a note.',
    permissions: false,
    openapi: true,
    errors: ['NOTE_MOVED'],
    output: { opened: t.Boolean({ description: 'Whether it opened.' }) },
    handler: () => ({ opened: true }),
  } as never);
  const bound = bindRoute(base, route as never, { method: 'GET', path: '/v1/notes', name: 'openNote' });
  const { components } = createOpenApi(base.mount(bound).build()) as {
    components: { schemas: Record<string, unknown> };
  };
  return components.schemas.NoteMovedProblem;
};

it('sends what an error declares, and nothing of one that declares nothing', async () => {
  const moved = await call(
    ({ errors }) => {
      throw errors.NOTE_MOVED({ notebook: 'travel' });
    },
    { declared: ['NOTE_MOVED'] },
  );
  expect(moved).toMatchObject({ status: 409, body: { code: 'NOTE_MOVED', data: { notebook: 'travel' } } });
  const missing = await call(({ errors }) => {
    throw errors.NOTE_NOT_FOUND();
  });
  expect(missing.body).not.toHaveProperty('data');
  expect(movedProblem()).toMatchObject({
    allOf: [{}, { required: ['data'], properties: { data: { required: ['notebook'] } } }],
  });
});

it('answers a thrown error with its status, code and data, however deep it was thrown', async () => {
  const missing = await call(({ errors }) => {
    throw errors.NOTE_NOT_FOUND();
  });
  expect(missing).toMatchObject({
    status: 404,
    body: { code: 'NOTE_NOT_FOUND', retryable: false },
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
  const diagnostics = vi.spyOn(console, 'error').mockImplementation(() => {});
  const log = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const undeclared = await call(
    ({ errors }) => {
      throw errors.NOTE_NOT_FOUND();
    },
    { declared: [] },
  );
  expect(undeclared).toMatchObject({ status: 500, body: { code: 'INTERNAL_ERROR' } });
  const unexpected = await call(() => {
    throw Object.assign(new Error('password=secret'), { code: 'NOTE_NOT_FOUND' });
  });
  expect(unexpected).toMatchObject({ status: 500, body: { code: 'INTERNAL_ERROR' } });
  expect(JSON.stringify([unexpected.body, log.mock.calls])).not.toContain('secret');
  expect(diagnostics.mock.calls.flat().map(String)).toContain('Error: [withheld]');
});

it('says in the log what to correct when a call answers what it did not declare, and never the data', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const twice = {
    handler: async (_context: unknown, goOn: (fields: object) => Promise<unknown>) => {
      await goOn({});
      return goOn({});
    },
  };
  const opens = () => ({ opened: true });
  const mistakes = [
    call(
      ({ errors }) => {
        throw errors.NOTE_NOT_FOUND();
      },
      { declared: [] },
    ),
    call(() => ({ opened: 'Ana Ruiz' })),
    call(({ errors }) => {
      throw errors.NOTE_LOCKED({ minutes: 'Ana Ruiz' });
    }),
    call(opens, { middleware: twice }),
    call(opens, {
      middleware: { handler: (_context: unknown, goOn: (fields: object) => unknown) => goOn({ input: {} }) },
    }),
  ];
  for (const { status, body } of await Promise.all(mistakes)) {
    expect([status, body.code]).toEqual([500, 'INTERNAL_ERROR']);
    expect(JSON.stringify(body)).not.toMatch(/openNote|minutes|Ana Ruiz/v);
  }
  const messages = log.mock.calls.map(([error]) => String(error)).toSorted();
  expect(messages).toEqual([
    'ProjectError: A middleware called next twice: what it wraps runs once.',
    'ProjectError: A middleware gave next input, which the context already has. Name what it adds something else.',
    'ProjectError: NOTE_LOCKED was given data its dataSchema does not declare: /minutes must be integer.',
    `ProjectError: Operation "openNote" answered NOTE_NOT_FOUND, which its errors do not list. Write errors: ['NOTE_NOT_FOUND'], beside the others it answers.`,
    'ProjectError: Operation "openNote" answered what its output does not declare: /opened must be boolean.',
  ]);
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
    { middleware: passes },
  );
  expect(downstream.status).toBe(404);
});

it('refuses a middleware and a context that could do nothing', () => {
  const handler = () => undefined as never;
  // @ts-expect-error -- `erors` is misspelled.
  expect(() => defineMiddleware({ erors: ['NOTE_LOCKED'], handler })).toThrow(
    'defineMiddleware does not take erors. It takes errors, handler.',
  );
  expect(() => defineMiddleware({ errors: ['NOTE_LOCKED'] } as never)).toThrow(
    'defineMiddleware needs a handler: defineMiddleware({ handler: (context, next) => next({ … }) }).',
  );
  expect(() => defineContext({ reader: 'ana' } as never)).toThrow(
    'defineContext takes the function that prepares each call: defineContext(({ env }) => ({ … })).',
  );
});

it('answers the error a folder middleware makes of what failed behind it', async () => {
  const fails = vi.fn(async () => {
    throw new Error('connection refused');
  });
  const translates = defineMiddleware({
    async handler({ errors }, next) {
      try {
        return await next({});
      } catch {
        throw errors.UPSTREAM_UNAVAILABLE();
      }
    },
  });
  expect(await call(fails, { middleware: translates })).toMatchObject({
    status: 503,
    body: { code: 'UPSTREAM_UNAVAILABLE' },
  });
  expect(fails).toHaveBeenCalledOnce();
});

it('refuses a middleware that hides a failure, and one that does not wait, once the handler is done', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const hides = {
    handler: async (_context: unknown, goOn: (fields: object) => Promise<unknown>) => {
      await goOn({}).catch(() => undefined);
    },
  };
  const hidden = await call(
    () => {
      throw new Error('connection refused');
    },
    { middleware: hides },
  );
  expect(hidden).toMatchObject({ status: 500, body: { code: 'INTERNAL_ERROR' } });
  const done = vi.fn();
  const hurries = {
    handler: (_context: unknown, goOn: (fields: object) => Promise<unknown>) => {
      void goOn({});
    },
  };
  const hurried = await call(
    async () => {
      await delay(5);
      done();
      return { opened: true };
    },
    { middleware: hurries },
  );
  expect(hurried).toMatchObject({ status: 500, body: { code: 'INTERNAL_ERROR' } });
  expect(done).toHaveBeenCalledOnce();
});

it('documents an error that integrations share only where a contract lists it', () => {
  const route = (errors?: readonly string[]) =>
    defineHandler({
      title: 'Look up an affiliation',
      description: 'Look up an affiliation.',
      permissions: false,
      openapi: true,
      ...(errors ? { errors: errors as never } : {}),
      output: { active: t.Boolean() },
      handler: () => ({ active: true }),
    } as never);
  const at = (name: string) => ({ method: 'GET', path: `/v1/${name}`, name }) as const;
  const app = base
    .mount(
      bindRoute(base, route(['CONNECTION_NOT_FOUND']), at('listed')),
      bindRoute(base, route(), at('unlisted')),
    )
    .build();
  const pages: Record<string, unknown> = operationDocs(app, '');
  expect(pages['/errors.json']).toContain('CONNECTION_NOT_FOUND');
  expect(pages['/errors.json']).not.toContain('SESSION_EXPIRED');
  expect(pages['/operations/listed.md']).toContain('CONNECTION_NOT_FOUND');
  expect(pages['/operations/unlisted.md']).not.toContain('CONNECTION_NOT_FOUND');
  expect(JSON.stringify(createOpenApi(app))).toContain('ConnectionNotFoundProblem');
});
