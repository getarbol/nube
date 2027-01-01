import { describe, expect, it } from 'bun:test';

/**
 * The whole OpenAPI document of a service that uses every kind of route: a GET with a list query, a JSON body
 * beside path parameters, a DELETE without a body, a byte upload with header metadata, an attachment, events,
 * a task, metering, required features and domain errors. The snapshot holds the document exactly, so a change
 * to how it is written shows as a diff.
 */
import type { TSchema } from 'typebox';

import { Attachment, createOpenApi, defineHandler, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { nube, registerOperation } from '../../src/core/application/builder';
import { operationDocs } from '../../src/core/documents/operation-docs';
import { defineErrors } from '../../src/core/errors/errors';
import { ok } from '../../src/core/errors/result';
import { defineFeatures } from '../../src/core/execution/features';
import { known, NoteId } from '../ids';

const ORIGIN = 'https://notes.example.test';
const strict = { additionalProperties: false } as const;
const Note = t.Object({ id: t.String(), text: t.String() }, { ...strict, $id: 'Note' });

/** A notes service with one route of each kind. */
const application = (tokens: object = { issuer: 'https://issuer.example.test' }) => {
  const errors = defineErrors({
    NOTE_LOCKED: { status: 409, retryAfter: 5 },
    NOTE_ARCHIVED: 409,
  });
  const features = defineFeatures({ features: { SYNC: 'sync' }, resolve: () => ['sync'] });
  const base = nube<Record<string, string>>({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    description: 'Notes of an organization.',
    version: '1',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp`, ...tokens },
    errors,
    features,
    meter: { send: async () => {}, features: ['notes.write'] },
    groups: { notes: 'The notes themselves.' },
  });
  const withListNotes = registerOperation(
    base,
    'listNotes',
    {
      scope: 'notes:notes:read',
      title: 'List notes',
      description: 'List the notes.',
      effect: 'read',
      openapi: true,
      input: t.Object({ tags: t.Optional(t.Array(t.String())), limit: t.Optional(t.Integer()) }, strict),
      output: t.Object({ items: t.Array(Note) }, strict),
      http: { method: 'GET', path: '/v1/notes' },
    },
    async () => ok({ items: [] }),
  );
  const withUpdateNote = registerOperation(
    withListNotes,
    'updateNote',
    {
      scope: ['notes:notes:write', 'notes:notes:admin'],
      scopeMatch: 'any',
      title: 'Update a note',
      description: 'Change the text of a note.',
      effect: 'write',
      openapi: true,
      requires: ['sync'],
      meter: 'notes.write',
      errors: ['NOTE_LOCKED', 'NOTE_ARCHIVED'],
      conditionalScopes: ['notes:notes:share'],
      task: true,
      input: t.Object({ noteId: t.String({ description: 'The note to change.' }), text: t.String() }, strict),
      output: Note,
      http: { method: 'PATCH', path: '/v1/notes/{noteId}' },
    },
    async () => ok({ id: known.note(1), text: '' }),
  );
  const withDeleteNote = registerOperation(
    withUpdateNote,
    'deleteNote',
    {
      scope: 'notes:notes:write',
      title: 'Delete a note',
      description: 'Delete a note.',
      effect: 'delete',
      openapi: true,
      credentials: ['session', 'consent'],
      errors: [],
      input: t.Object({ noteId: NoteId.schema }, strict),
      output: t.Object({}, strict),
      http: { method: 'DELETE', path: '/v1/notes/{noteId}' },
    },
    async () => ok({}),
  );
  const withUploadFile = registerOperation(
    withDeleteNote,
    'uploadFile',
    {
      scope: 'notes:files:write',
      title: 'Upload a file',
      description: 'Upload the bytes of a file.',
      effect: 'write',
      openapi: true,
      credentials: ['api_key'],
      errors: [],
      maxBodyBytes: 1024,
      input: t.Object({ name: t.String(), kind: t.Optional(t.String()) }, strict),
      output: t.Object({ size: t.Integer() }, strict),
      http: { method: 'POST', path: '/v1/files', body: 'bytes', headers: { kind: 'x-file-kind' } },
    },
    async () => ok({ size: 0 }),
  );
  const withDownloadFile = registerOperation(
    withUploadFile,
    'downloadFile',
    {
      scope: 'notes:files:read',
      title: 'Download a file',
      description: 'Download a file.',
      effect: 'read',
      openapi: true,
      actorKinds: ['user'],
      errors: [],
      input: t.Object({ fileId: t.String() }, strict),
      output: Attachment,
      http: { method: 'GET', path: '/v1/files/{fileId}', response: 'attachment' },
    },
    async () => ok({ body: new Uint8Array(), contentType: 'text/plain', filename: 'a.txt' }) as never,
  );
  const withSummarizeNotes = registerOperation(
    withDownloadFile,
    'summarizeNotes',
    {
      scope: 'notes:notes:read',
      title: 'Summarize notes',
      description: 'Summarize the notes, step by step.',
      effect: 'read',
      openapi: true,
      group: 'notes',
      errors: [],
      input: t.Object({}, strict),
      output: t.Object({ summary: t.String(), words: t.Record(t.String(), t.Integer()) }, strict),
      events: t.Object({ step: t.String() }, strict),
      http: { method: 'POST', path: '/v1/notes/summary', successStatus: 202 },
    },
    async () => ok({ summary: '', words: {} }),
  );
  const withHiddenNote = registerOperation(
    withSummarizeNotes,
    'hiddenNote',
    {
      scope: 'notes:notes:read',
      title: 'Hidden',
      description: 'Not published.',
      effect: 'read',
      input: t.Object({}, strict),
      output: t.Object({}, strict),
      http: { method: 'GET', path: '/v1/hidden' },
    },
    async () => ok({}),
  );
  return withHiddenNote.build();
};

describe('createOpenApi', () => {
  it('writes the document of every kind of route', () => {
    const document = createOpenApi(application());
    expect(document).toMatchSnapshot();
  });

  it('gives each failure an example of its answer', () => {
    const { schemas } = createOpenApi(application()).components as unknown as {
      schemas: Record<
        string,
        { examples?: object[]; allOf: { properties: Record<string, { const?: unknown }> }[] }
      >;
    };
    const failures = Object.entries(schemas).filter(([name]) => /.Problem$/v.test(name));
    expect(failures.length).toBeGreaterThan(5);
    for (const [, { examples, allOf }] of failures) {
      const { type, status, code } = allOf[1]?.properties ?? {};
      expect(examples).toEqual([
        expect.objectContaining({
          type: type?.const,
          status: status?.const,
          code: code?.const,
          retryable: expect.any(Boolean),
          requestId: expect.any(String),
        }),
      ]);
    }
    expect(schemas.InvalidInputProblem?.examples).toMatchObject([{ errors: [{ pointer: '/name' }] }]);
  });

  it('publishes the components it refers to, and no other', () => {
    const { paths, components } = createOpenApi(application()) as Record<string, Record<string, object>>;
    const { securitySchemes: _named, ...referable } = components ?? {};
    const published = Object.entries(referable).flatMap(([kind, named]) =>
      Object.keys(named).map((name) => `#/components/${kind}/${name}`),
    );
    const text = JSON.stringify([paths, referable]);
    const referred = new Set(
      [...text.matchAll(/"\$ref":"([^"]+)"/gv)].flatMap(([, reference]) => reference ?? []),
    );
    expect(published.toSorted()).toEqual<unknown>([...referred].toSorted());
  });

  it("gives an upload's body the media types the field that reads its Content-Type lists", () => {
    const upload = (contentType: TSchema) => {
      const base = nube({
        name: 'notes',
        namespace: 'notes',
        title: 'Notes',
        version: '1',
        origin: ORIGIN,
        tokens: {},
        errors: defineErrors({}),
      });
      const route = defineHandler({
        description: 'Upload a scan.',
        permissions: false,
        openapi: true,
        input: { contentType, name: t.String({ description: 'Its name.' }) },
        http: { body: 'bytes', headers: { contentType: 'Content-Type', name: 'x-file-name' } },
        handler: () => ({}),
      });
      const app = base
        .mount(bindRoute(base, route, { method: 'POST', path: '/v1/scans', name: 'uploadScan' }))
        .build();
      const { paths } = createOpenApi(app) as {
        paths: Record<
          string,
          { post?: { parameters: { name: string }[]; requestBody: { content: object } } }
        >;
      };
      const { parameters = [], requestBody } = paths['/v1/scans']?.post ?? {};
      expect(parameters.map(({ name }) => name)).toEqual(['Content-Type', 'x-file-name']);
      return requestBody?.content;
    };
    const bytes = { schema: { type: 'string', format: 'binary' } };
    const images = { 'image/png': bytes, 'image/jpeg': bytes };
    const description = 'What the scan is.';
    const literals = [t.Literal('image/png'), t.Literal('image/jpeg')];
    expect(upload(t.Enum(['image/png', 'image/jpeg'], { description }))).toEqual(images);
    expect(upload(t.Union(literals, { description }))).toEqual(images);
    const any = { 'application/octet-stream': bytes };
    expect(upload(t.String({ description, pattern: '^image/' }))).toEqual(any);
    expect(upload(t.Union([...literals, t.String()], { description }))).toEqual(any);
  });

  it('gives each operation the failures its Markdown page lists', () => {
    const app = application();
    const { paths } = createOpenApi(app) as {
      paths: Record<string, Record<string, { operationId: string; responses: Record<string, unknown> }>>;
    };
    const errors = JSON.parse(operationDocs(app, '/api')['/errors.json']) as {
      status: number;
      operations: string[];
    }[];
    const operations = Object.values(paths).flatMap((methods) => Object.values(methods));
    const documented = operations.map(({ operationId, responses }) => [
      operationId,
      Object.keys(responses).filter((status) => Number(status) >= 400),
    ]);
    const listed = operations.map(({ operationId }) => {
      const answered = errors.filter((failure) => failure.operations.includes(operationId));
      return [operationId, [...new Set(answered.map(({ status }) => String(status)))].toSorted()];
    });
    expect(documented).toEqual(listed);
    // Its path carries all it takes, so it has no body to refuse.
    expect(Object.fromEntries(documented).deleteNote).not.toEqual(expect.arrayContaining(['413']));
  });

  it('offers each credential the service admits, for a gateway or a generator with no rule of ours', () => {
    const apiKey = () => Promise.resolve(null);
    const createDocument = (tokens: object) =>
      createOpenApi(application(tokens)) as unknown as {
        paths: Record<string, Record<string, { operationId: string; security: Record<string, string[]>[] }>>;
        components: {
          securitySchemes: Record<string, { flows?: { authorizationCode: Record<string, unknown> } }>;
        };
      };
    const issuer = 'https://issuer.example.test';
    const names = (tokens: object) => Object.keys(createDocument(tokens).components.securitySchemes);
    expect([names({ issuer, apiKey }), names({ issuer }), names({ apiKey }), names({})]).toEqual([
      ['oauth2', 'apiKey'],
      ['oauth2'],
      ['apiKey'],
      ['bearer'],
    ]);
    const { paths, components } = createDocument({ issuer, apiKey, tokenUrl: `${issuer}/oauth2/token` });
    const flow = components.securitySchemes.oauth2?.flows?.authorizationCode;
    expect(flow).toMatchObject({
      authorizationUrl: `${issuer}/authorize`,
      tokenUrl: `${issuer}/oauth2/token`,
    });
    const operations = Object.values(paths).flatMap((methods) => Object.values(methods));
    const required = operations.flatMap(({ security }) => security.flatMap((need) => Object.entries(need)));
    // Every credential an operation names exists, and the flow describes every scope one asks for.
    expect(required.filter(([scheme]) => !(scheme in components.securitySchemes))).toEqual([]);
    const described = Object.keys((flow?.scopes ?? {}) as object);
    expect(described).toEqual(expect.arrayContaining(required.flatMap(([, scopes]) => scopes)));
    expect(operations[0]?.security).toEqual([
      { oauth2: ['notes:notes:read'] },
      { apiKey: ['notes:notes:read'] },
    ]);
    const findSecurity = (name: string) =>
      operations.find(({ operationId }) => operationId === name)?.security;
    // A key is of a service: one for people alone does not offer it, unless the application admits nothing else.
    expect(findSecurity('downloadFile')).toEqual([{ oauth2: ['notes:files:read'] }]);
    // One that states its credentials offers those alone.
    expect(findSecurity('deleteNote')).toEqual([{ oauth2: ['notes:notes:write'] }]);
    expect(findSecurity('uploadFile')).toEqual([{ apiKey: ['notes:files:write'] }]);
    const { paths: keyed } = createDocument({ apiKey });
    expect(keyed['/v1/files/{fileId}']?.get?.security).toEqual([{ apiKey: ['notes:files:read'] }]);
    expect(JSON.stringify(operations)).not.toContain('"x-forge');
  });
});
