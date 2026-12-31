import { describe, expect, it } from 'bun:test';

/**
 * What the build refuses of the rules a schema states: one that nothing reads, a format nothing checks, a
 * pattern that does not compile and a default the schema itself refuses. Each refusal names the operation and
 * the field.
 */
import { Format } from 'typebox/format';

import { bindRoute } from '../../src/bind';
import { refuseWrongRules } from '../../src/core/schemas/rules';
import { defineErrors, defineHandler, nube, t } from '../../src/index';
import { withDefault } from '../../src/schemas/index';

const OPERATION = 'Operation "createNote"';
const Status = t.Enum(['open', 'done']);
const Window = t.Object({ days: t.Integer({ minimum: 1, default: 7 }), label: t.Optional(t.String()) });

/** Checks the rules of an input with one field. */
const checkField = (field: unknown) => () =>
  refuseWrongRules(OPERATION, { input: t.Object({ field: field as never }) });

describe('a rule nothing keeps', () => {
  it.each([
    [
      'a misspelled limit',
      t.String({ maxLenght: 80 }),
      'maxLenght is no rule of a string, which takes minLength, maxLength, pattern, format, contentEncoding, contentMediaType, contentSchema',
    ],
    [
      'the limit of another type',
      t.Integer({ maxLength: 80 }),
      'maxLength is no rule of an integer, which takes minimum, maximum, exclusiveMinimum, exclusiveMaximum, multipleOf, format',
    ],
    ['a limit where there is none', t.Boolean({ minLength: 1 }), 'minLength is no rule of a boolean'],
    [
      'an unknown rule of several types',
      t.Union([t.String(), t.Null()], { limit: 3 }),
      'limit is no rule of JSON Schema',
    ],
  ])('refuses %s, and says what there is', (_, field, sentence) => {
    expect(checkField(field)).toThrow(
      new TypeError(`${OPERATION}: input.field: ${sentence}. A note of yours starts with x-.`),
    );
  });

  it('refuses a format nothing checks, and lists those that something does', () => {
    expect(checkField(t.String({ format: 'emial' }))).toThrow(
      /input\.field: no format is called "emial", so any value passes\. Write date-time, date, .*uuid, password, .*, or a rule of yours with t\.Refine\.$/v,
    );
  });

  it('refuses a pattern no call could compile, and a mark that hides nothing', () => {
    expect(checkField(t.String({ pattern: '[' }))).toThrow(
      /input\.field: its pattern does not compile: Invalid /v,
    );
    expect(checkField(t.String({ secret: 'yes' }))).toThrow('input.field: secret takes true, or nothing.');
  });

  it.each([
    ['a type JSON lacks', t.BigInt(), 'JSON has no value of the type "bigint". Write t.String({ pattern: '],
    [
      'a field that is never there',
      t.Undefined(),
      'JSON has no value of the type "undefined". Write t.Optional(',
    ],
    [
      'a misspelled type, one of several',
      t.Unsafe({ type: ['strin', 'null'] }),
      'JSON has no value of the type "strin". Write one of string, number, ',
    ],
    [
      'a map whose keys have a wrong pattern',
      t.Record(t.String({ pattern: '^\\d\\-$' }), t.String()),
      'the pattern of its keys does not compile: Invalid ',
    ],
    ['an enum of nothing', t.Enum([]), 'its enum is empty, so no value passes.'],
    [
      'crossed limits',
      t.Integer({ minimum: 9, maximum: 1 }),
      'its minimum is over its maximum, so no value passes.',
    ],
    [
      'crossed lengths',
      t.String({ minLength: 9, maxLength: 1 }),
      'its minLength is over its maxLength, so no value passes.',
    ],
    ['a negative length', t.String({ minLength: -1 }), 'minLength takes a whole number, 0 or more.'],
    [
      'a length in text',
      t.Array(t.String(), { maxItems: '80' as never }),
      'maxItems takes a whole number, 0 or more.',
    ],
    [
      'a required field nobody declares',
      t.Unsafe({
        type: 'object',
        properties: { a: { type: 'string' } },
        required: ['b'],
        additionalProperties: false,
      }),
      'it requires b, a field it does not declare, so no value passes.',
    ],
  ])('refuses %s, which no call could meet', (_, field, sentence) => {
    expect(checkField(field)).toThrow(`${OPERATION}: input.field: ${sentence}`);
  });

  it('names every field at once, one on each line', () => {
    const input = t.Object({ tags: t.Array(t.String({ max: 3 })), done: t.Boolean({ min: 1 }) });
    expect(() => refuseWrongRules(OPERATION, { input })).toThrow(
      /^Operation "createNote": input\.tags\[\]: max is .*\.\nOperation "createNote": input\.done: min is .*\.$/v,
    );
  });

  it('stops the build of an operation, and an error catalog', () => {
    const base = nube({
      name: 'notes',
      namespace: 'notes',
      title: 'Notes',
      version: '1.0.0',
      origin: 'https://notes.example.test',
      tokens: {},
      errors: defineErrors({}),
    });
    const route = defineHandler({
      description: 'Create a note.',
      permissions: false,
      input: { title: t.String({ maxLenght: 80 }) },
      output: {},
      handler: () => ({}),
    });
    const service = base.mount(
      bindRoute(base, route, { method: 'POST', path: '/v1/notes', name: 'createNote' }),
    );
    expect(() => service.build()).toThrow(`${OPERATION}: input.title: maxLenght is no rule of a string`);
    const dataSchema = { by: t.String({ maxLenght: 80 }) };
    expect(() => defineErrors({ NOTE_LOCKED: { status: 409, dataSchema } })).toThrow(
      'NOTE_LOCKED: dataSchema.by: maxLenght is no rule of a string',
    );
  });
});

describe('a rule something keeps', () => {
  /**
   * The keywords of https://json-schema.org/draft/2020-12/schema and
   * https://spec.openapis.org/oas/3.1/meta/base.
   */
  const KEYWORDS = [
    '$id $schema $ref $anchor $dynamicRef $dynamicAnchor $vocabulary $comment $defs',
    'prefixItems items contains additionalProperties properties patternProperties dependentSchemas propertyNames',
    'if then else allOf anyOf oneOf not unevaluatedItems unevaluatedProperties',
    'type const enum multipleOf maximum exclusiveMaximum minimum exclusiveMinimum maxLength minLength pattern',
    'maxItems minItems uniqueItems maxContains minContains maxProperties minProperties required dependentRequired',
    'title description default deprecated readOnly writeOnly examples',
    'format contentEncoding contentMediaType contentSchema',
    'definitions dependencies $recursiveAnchor $recursiveRef',
    'example discriminator externalDocs xml',
  ].flatMap((vocabulary) => vocabulary.split(' '));

  it('takes every keyword of JSON Schema 2020-12 and of OpenAPI 3.1', () => {
    const node = Object.fromEntries(KEYWORDS.map((keyword) => [keyword, undefined]));
    expect(checkField(node)).not.toThrow();
  });

  it('takes a format once the project registers it with TypeBox', () => {
    const field = t.String({ format: 'note-code' });
    expect(checkField(field)).toThrow('no format is called "note-code"');
    Format.Set('note-code', (text) => text.startsWith('N'));
    expect(checkField(field)).not.toThrow();
  });

  it.each([
    [
      'limits that meet',
      t.Object({ code: t.String({ minLength: 4, maxLength: 4 }), n: t.Integer({ minimum: -5 }) }),
    ],
    ['several types', t.Unsafe({ type: ['string', 'null'] })],
    [
      'a required field that an open object leaves out',
      t.Unsafe({ type: 'object', properties: {}, required: ['b'], additionalProperties: true }),
    ],
    ['a note of the project', t.String({ 'x-order': 1 })],
    ["OpenAPI's formats", t.Tuple([t.Integer({ format: 'int64' }), t.String({ format: 'password' })])],
    [
      'a secret, and a field that is none',
      t.Object({ a: t.String({ secret: true }), b: t.String({ secret: false }) }),
    ],
    ['a field with the name of no keyword', t.Object({ maxLenght: t.Integer() })],
    ['data with the name of no keyword', t.Object({ size: t.Integer() }, { examples: [{ maxLenght: 3 }] })],
    [
      'what TypeBox keeps on a refinement and a codec',
      t
        .Codec(t.Refine(t.String(), () => true))
        .Decode(Number)
        .Encode(String),
    ],
  ])('takes %s', (_, field) => {
    expect(checkField(field)).not.toThrow();
  });
});

describe('a default', () => {
  it.each([
    ['a value of no choice', withDefault(Status, 'opened'), 'must be one of "open", "done"'],
    [
      'a Date for its text',
      // eslint-disable-next-line nube/no-legacy-api -- the mistake this case is about.
      t.String({ format: 'date-time', default: new Date(0) as never }),
      'must be string',
    ],
    [
      'a field below it',
      t.Object({ window: Window }, { default: { window: { days: 0 } } }),
      '/window/days must be >= 1',
    ],
  ])('is refused when the schema refuses it: %s', (_, field, rule) => {
    expect(checkField(field)).toThrow(new TypeError(`${OPERATION}: input.field: its default ${rule}.`));
  });

  const Folder = t.Cyclic(
    { Folder: t.Object({ name: t.String(), folders: t.Array(t.Ref('Folder'), { default: [] }) }) },
    'Folder',
  );
  it.each([
    ['one the schema takes', withDefault(Status, 'open')],
    [
      'one whose fields have defaults of their own',
      t.Object({ window: Window }, { default: { window: {} } }),
    ],
    ['the source of a codec', withDefault(t.Codec(t.String()).Decode(Number).Encode(String), '7')],
    ['one of a schema that refers to itself', Folder],
  ])('is taken: %s', (_, field) => {
    expect(checkField(field)).not.toThrow();
  });
});
