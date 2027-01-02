import { expect, it } from 'bun:test';

/**
 * Every shape a contract is written in, as the OpenAPI document publishes it: valid OpenAPI 3.1, and each
 * schema valid JSON Schema 2020-12. OpenAPI's own schema leaves what is below `schema` to the second, so each
 * is asked of who defines it.
 */
import { validate } from '@scalar/openapi-parser';
import { Ajv2020 } from 'ajv/dist/2020.js';

import { createOpenApi, defineErrors, defineHandler, List, ListQuery, nube, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { isRecord } from '../../src/core/internal/checks';
import { bundleSchemas } from '../../src/core/schemas/bundle';
import { defineId, withDefault } from '../../src/schemas';

const NoteId = defineId('note');
const Note = t.Object({ id: NoteId.schema, title: t.String({ maxLength: 80 }) }, { $id: 'Note' });
const Folder = t.Cyclic(
  { Folder: t.Object({ name: t.String(), folders: t.Array(t.Ref('Folder')) }) },
  'Folder',
);
const Shape = {
  text: t.String({ minLength: 1, pattern: '^[a-z]+$', examples: ['milk'] }),
  time: t
    .Codec(t.String({ format: 'date-time' }))
    .Decode((text) => Temporal.Instant.from(text))
    .Encode((instant) => instant.toString()),
  count: t.Integer({ minimum: 0, exclusiveMaximum: 10, multipleOf: 2, default: 4 }),
  share: t.Number(),
  done: t.Boolean(),
  nothing: t.Null(),
  anything: t.Unknown(),
  never: t.Optional(t.Never()),
  literal: t.Literal('milk'),
  template: t.TemplateLiteral([t.Literal('note-'), t.String()]),
  choice: withDefault(t.Enum(['open', 'done']), 'open'),
  mixed: t.Union([t.String(), t.Integer(), t.Null()]),
  each: t.Array(t.String(), { minItems: 1, maxItems: 3, uniqueItems: true }),
  pair: t.Tuple([t.Number(), t.Object({ unit: t.String({ default: 'kg' }) })]),
  none: t.Tuple([]),
  map: t.Record(t.String(), t.Integer()),
  numbered: t.Record(t.Integer(), t.String()),
  coded: t.Record(t.String({ pattern: '^x-[a-z]+$' }), t.String()),
  both: t.Intersect([t.Object({ a: t.String() }), t.Object({ b: t.String() })]),
  refined: t.Refine(
    t.String(),
    (text) => text !== 'no',
    () => 'no',
  ),
  secret: t.String({ secret: true }),
  folder: Folder,
  note: Note,
};

/** The document of a service that takes every shape, answers it and says it of an error. */
const createDocument = () => {
  const errors = defineErrors({
    NOTE_LOCKED: { status: 409, dataSchema: { pair: Shape.pair } },
  });
  const base = nube({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin: 'https://notes.example.test',
    tokens: {},
    errors,
  });
  const { secret: _secret, ...answered } = Shape;
  const create = defineHandler({
    description: 'Create a note.',
    openapi: true,
    permissions: false,
    input: Shape,
    output: answered,
    errors: ['NOTE_LOCKED'] as never,
    handler: () => ({}) as never,
  });
  const list = defineHandler({
    description: 'List the notes.',
    openapi: true,
    permissions: false,
    input: ListQuery(NoteId),
    output: List(Note),
    handler: () => ({}) as never,
  });
  return createOpenApi(
    base
      .mount(
        bindRoute(base, create, { method: 'POST', path: '/v1/notes', name: 'createNote' }),
        bindRoute(base, list, { method: 'GET', path: '/v1/notes', name: 'listNotes' }),
      )
      .build(),
  );
};

/** Every schema of a document: its components, and what each body, answer and parameter says of itself. */
const collectSchemas = (node: unknown, path: string): [path: string, schema: unknown][] => {
  if (!isRecord(node) && !Array.isArray(node)) {
    return [];
  }
  return Object.entries(node).flatMap(([key, held]) => {
    if (key === 'schema') {
      return [[path, held] as [string, unknown]];
    }
    return key === 'schemas'
      ? Object.entries(held as object).map(([name, schema]): [string, unknown] => [name, schema])
      : collectSchemas(held, `${path}/${key}`);
  });
};

it('publishes every shape as OpenAPI 3.1 and JSON Schema 2020-12 define it', async () => {
  const document = createDocument();
  const { valid, errors, version } = await validate(structuredClone(document));
  expect({ valid, errors, version }).toEqual({ valid: true, errors: [], version: '3.1' });
  const ajv = new Ajv2020({ strict: false, validateFormats: false });
  const schemas = collectSchemas(document, '');
  const wrong = schemas.flatMap(([path, schema]) =>
    ajv.validateSchema(schema as object) === true ? [] : [`${path}: ${ajv.errorsText()}`],
  );
  expect(wrong).toEqual([]);
  expect(schemas.length).toBeGreaterThan(5);
});

it('publishes a tuple as a schema for each position and nothing after them', () => {
  const text = JSON.stringify(createDocument());
  expect(text).toContain('"minItems":2,"prefixItems":[{"type":"number"}');
  expect(text).not.toContain('additionalItems');
});

it('says once what a shared schema says, also in a field that is called as a keyword that holds data', () => {
  const Described = t.Object(
    { id: NoteId.schema },
    { $id: 'Described', description: 'A note, once.', additionalProperties: false },
  );
  const { values, components } = bundleSchemas([
    t.Object({ example: Described, enum: Described, note: Described }),
  ]);
  const reference = { $ref: '#/components/schemas/Described' };
  expect(values).toMatchObject([{ properties: { example: reference, enum: reference, note: reference } }]);
  expect(JSON.stringify([values, components]).split('A note, once.')).toHaveLength(2);
});
