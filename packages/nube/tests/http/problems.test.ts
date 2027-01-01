/**
 * RFC 9457 problems: the `type` that names a failure across locales, and the fields to correct, the only
 * failure data that crosses the HTTP boundary beside the features an organization lacks.
 */
import { afterEach, describe, expect, it, vi } from 'bun:test';

import { defineErrors, defineHandler, nube } from '../../src';
import { bindRoute } from '../../src/bind';
import { createOpenApi } from '../../src/core/documents/openapi';
import { problem, problemType } from '../../src/core/http/problems';
import { createTestHandler } from '../../src/testing';
import { known } from '../ids';

afterEach(() => {
  vi.restoreAllMocks();
});

const notebook = { namespace: 'notebook' };

describe('problemType', () => {
  it("names a service's own error under its namespace", () => {
    expect(problemType(notebook, 'NOTE_NOT_FOUND')).toBe('urn:nube:problem:notebook:note-not-found');
  });

  it('names a standard error under nube, whichever service answers it', () => {
    expect(problemType(notebook, 'INVALID_INPUT')).toBe('urn:nube:problem:nube:invalid-input');
    expect(problemType({ namespace: 'clinic' }, 'RATE_LIMITED')).toBe('urn:nube:problem:nube:rate-limited');
  });

  it('is a URI, as the problem schema requires', () => {
    expect(new URL(problemType(notebook, 'NOTE_NOT_FOUND')).protocol).toBe('urn:');
  });

  it('never takes a property of Object for a standard error', () => {
    expect(problemType(notebook, 'constructor')).toBe('urn:nube:problem:notebook:constructor');
  });
});

describe('problemTypes of nube.config.ts', () => {
  const service = (problemTypes: unknown) =>
    nube({
      name: 'notebook',
      namespace: 'notebook',
      title: 'Notebook',
      version: '1',
      origin: 'https://notebook.example.test',
      tokens: {},
      errors: defineErrors({ NOTE_LOCKED: 409 }),
      problemTypes: problemTypes as object,
    });
  const openNote = (problemTypes: unknown) => {
    const base = service(problemTypes);
    const route = defineHandler({
      description: 'Open a note.',
      permissions: false,
      openapi: true,
      errors: ['NOTE_LOCKED'] as never,
      handler({ errors }) {
        throw (errors as unknown as Record<'NOTE_LOCKED', () => Error>).NOTE_LOCKED();
      },
    });
    return base
      .mount(bindRoute(base, route, { method: 'POST', path: '/v1/notes', name: 'openNote' }))
      .build();
  };
  /** The address the OpenAPI document gives each problem, by its schema. */
  const documented = (app: ReturnType<typeof openNote>) => {
    const { schemas } = createOpenApi(app).components as unknown as {
      schemas: Record<string, { allOf?: { properties?: { type?: { const?: string } } }[] }>;
    };
    return (name: string) => schemas[name]?.allOf?.[1]?.properties?.type?.const;
  };

  it('starts the address of each problem, in what a call answers and in the document', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = openNote({
      standard: 'https://docs.example.test/errors#',
      project: 'https://docs.example.test/notes/',
    });
    const dispatch = createTestHandler(app, {
      verify: async () => ({ sub: 'user_ana', org_id: 'org_acme', client_id: 'client_app' }),
    });
    const call = async (headers: Record<string, string>) => {
      const request = new Request('https://notebook.example.test/v1/notes', { method: 'POST', headers });
      return (await dispatch(request, {})).json();
    };
    const locked = 'https://docs.example.test/notes/note-locked';
    const unauthorized = 'https://docs.example.test/errors#unauthorized';
    expect(await call({ authorization: 'Bearer token' })).toMatchObject({
      type: locked,
      code: 'NOTE_LOCKED',
    });
    expect(await call({})).toMatchObject({ type: unauthorized, code: 'UNAUTHORIZED' });
    const findAddress = documented(app);
    expect([findAddress('NoteLockedProblem'), findAddress('UnauthorizedProblem')]).toEqual([
      locked,
      unauthorized,
    ]);
  });

  it('leaves the other ones at their URN', () => {
    const findAddress = documented(openNote({ project: 'https://docs.example.test/notes/' }));
    expect(findAddress('UnauthorizedProblem')).toBe('urn:nube:problem:nube:unauthorized');
  });

  it.each([
    '',
    '/problems/',
    'docs.example.test/',
    'https://docs.example.test/notes',
    'https://docs.example.test/a b/',
  ])('refuses %j, which a code cannot follow', (project) => {
    expect(() => openNote({ project })).toThrow(
      'nube.config.ts: problemTypes.project takes an address or a URN that a code can follow, ending in /, # or :, such as https://docs.example.com/problems/.',
    );
  });

  it('refuses another form', () => {
    expect(() => openNote('https://docs.example.test/')).toThrow(
      "nube.config.ts: problemTypes takes an object such as { project: 'https://docs.example.com/problems/' }.",
    );
    expect(() => openNote({ own: 'https://docs.example.test/' })).toThrow(
      'nube.config.ts: problemTypes does not take own. It takes standard, project.',
    );
  });
});

const REQUEST = { requestId: '0190f1a2-7b3c-7d4e-8f5a-6b7c8d9e0f1a', retryable: false };

describe('problem', () => {
  it('carries the type, status, code, retryability and request id, and no failure data', () => {
    const body = problem(
      notebook,
      404,
      {
        code: 'NOTE_NOT_FOUND',
        retryable: false,
        data: { noteId: known.note(1), internal: 'never sent' },
      },
      REQUEST,
    );
    expect(body).toEqual({
      type: 'urn:nube:problem:notebook:note-not-found',
      status: 404,
      code: 'NOTE_NOT_FOUND',
      retryable: false,
      requestId: REQUEST.requestId,
    });
  });

  it('lists the corrections of an invalid input by pointer', () => {
    const body = problem(
      notebook,
      400,
      {
        code: 'INVALID_INPUT',
        retryable: false,
        data: {
          issues: [
            { path: '/title', message: 'Expected a string.', code: 'type' },
            { path: '/tags/0', message: 'Too long.' },
          ],
        },
      },
      { ...REQUEST, correctsFields: true },
    );
    expect(body).toMatchObject({
      code: 'INVALID_INPUT',
      errors: [
        { pointer: '/title', detail: 'Expected a string.', code: 'type' },
        { pointer: '/tags/0', detail: 'Too long.' },
      ],
    });
  });

  it('sends no corrections for another failure that happens to carry issues', () => {
    const body = problem(
      notebook,
      409,
      {
        code: 'NOTE_CONFLICT',
        retryable: false,
        data: { issues: [{ path: '/title', message: 'Stale.' }] },
      },
      REQUEST,
    );
    expect(body).not.toHaveProperty('errors');
  });
});
