import { describe, expect, it } from 'bun:test';

/** How a choice is published: a value out of a few, and one object of several, which readers must tell apart. */
import { validate } from '@scalar/openapi-parser';
import type { TSchema } from 'typebox';
import { Value } from 'typebox/value';

import { createOpenApi, defineErrors, defineHandler, nube, Nullable, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { toolOutputSchema } from '../../src/core/tools/output';
import {
  Conversation,
  ConversationId,
  Day,
  FilePart,
  Message,
  MessageId,
  MessagePart,
  TextPart,
} from '../../src/schemas';

/** The document of a service with one route, which answers `output`. */
const createDocument = (output: TSchema) => {
  const base = nube({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin: 'https://notes.example.test',
    tokens: {},
    errors: defineErrors({}),
  });
  const getNote = defineHandler({
    description: 'Get a note.',
    openapi: true,
    permissions: false,
    output: t.Object({ held: output }, { $id: 'Note' }),
    handler: () => ({}) as never,
  });
  return createOpenApi(
    base.mount(bindRoute(base, getNote, { method: 'GET', path: '/v1/note', name: 'getNote' })).build(),
  ) as { components: { schemas: Record<string, { properties: Record<string, unknown> }> } };
};
const published = (output: TSchema) => createDocument(output).components.schemas.Note?.properties.held;

describe('a value out of a few', () => {
  const open = t.Literal('open');
  const done = t.Literal('done');

  it.each([
    ['an enum', t.Enum(['open', 'done']), { type: 'string', enum: ['open', 'done'] }],
    ['literals', t.Union([open, done]), { type: 'string', enum: ['open', 'done'] }],
    ['numbers', t.Enum([1, 2]), { type: 'number', enum: [1, 2] }],
    [
      'literals or nothing',
      t.Union([open, done, t.Null()]),
      { anyOf: [{ type: 'string', enum: ['open', 'done'] }, { type: 'null' }] },
    ],
    [
      'an enum or nothing',
      Nullable(t.Enum(['open', 'done'])),
      { anyOf: [{ type: 'string', enum: ['open', 'done'] }, { type: 'null' }] },
    ],
    ['one literal', open, { type: 'string', const: 'open' }],
    [
      'literals that say what each is',
      t.Union([t.Literal('open', { description: 'It goes on.' }), done]),
      {
        anyOf: [
          { type: 'string', const: 'open', description: 'It goes on.' },
          { type: 'string', const: 'done' },
        ],
      },
    ],
  ])('publishes %s with its type', (_, output, expected) => {
    expect(published(output)).toStrictEqual(expected);
  });

  it('is the same to an agent', () => {
    expect(toolOutputSchema(t.Object({ status: t.Union([open, done]) })).properties).toStrictEqual({
      status: { type: 'string', enum: ['open', 'done'] },
    });
  });
});

describe('one object of several', () => {
  it('says which field tells them apart, and which component each of its texts is', async () => {
    const document = createDocument(MessagePart);
    expect((await validate(structuredClone(document))).valid).toBe(true);
    expect(document.components.schemas.MessagePart).toStrictEqual<unknown>({
      oneOf: [{ $ref: '#/components/schemas/TextPart' }, { $ref: '#/components/schemas/FilePart' }],
      discriminator: {
        propertyName: 'type',
        mapping: { text: '#/components/schemas/TextPart', file: '#/components/schemas/FilePart' },
      },
    });
  });

  it.each([
    ['have no name', t.Union([t.Object({ type: t.Literal('a') }), t.Object({ type: t.Literal('b') })])],
    ['have no field in common', t.Union([TextPart, t.Object({ note: t.String() }, { $id: 'Loose' })])],
    [
      'may leave the field out',
      t.Union([TextPart, t.Object({ type: t.Optional(t.Literal('note')) }, { $id: 'Loose' })]),
    ],
    ['hold the same text', t.Union([TextPart, t.Object({ type: t.Literal('text') }, { $id: 'Loose' })])],
  ])('stays a plain choice when the objects %s', (_, output) => {
    expect(published(output)).toStrictEqual({ anyOf: [expect.any(Object), expect.any(Object)] });
  });
});

describe('a conversation', () => {
  const message = {
    id: MessageId.create(),
    object: 'message',
    conversationId: ConversationId.create(),
    role: 'assistant',
    authorId: 'user_ana',
    authorKind: 'person',
    parts: [
      { type: 'text', text: 'Here is your lab request.' },
      {
        type: 'file',
        mediaType: 'application/pdf',
        filename: 'lab-request.pdf',
        url: 'https://files.example.test/1',
      },
    ],
    sentAt: '2026-01-31T15:04:05.000Z',
  };

  it('has messages made of texts and files, by who came or who answers', () => {
    const { authorId, ...unsigned } = message;
    expect(authorId).toBe('user_ana');
    expect(Value.Errors(Message, message)).toStrictEqual([]);
    expect(Value.Check(Message, { ...unsigned, authorKind: 'service' })).toBe(true);
    expect(Value.Check(Message, { ...message, authorId: null })).toBe(false);
    expect(Value.Check(Message, { ...message, conversationId: 'conversation_1' })).toBe(false);
    expect(Value.Check(Message, { ...message, role: 'operator' })).toBe(false);
    expect(Value.Check(Message, { ...message, parts: [{ type: 'image', url: 'https://a.test' }] })).toBe(
      false,
    );
  });

  it('is open with no end, or closed', () => {
    const open = {
      id: ConversationId.create(),
      object: 'conversation',
      status: 'open',
      startedAt: '2026-01-31T15:04:05.000Z',
    };
    expect(Value.Errors(Conversation, open)).toStrictEqual([]);
    expect(Value.Check(Conversation, { ...open, status: 'archived' })).toBe(false);
  });

  it('describes every field', () => {
    const fields = [Conversation, Message, TextPart, FilePart].flatMap(({ properties }) =>
      Object.values(properties),
    );
    expect(fields.filter((field) => !('description' in field))).toStrictEqual([]);
  });
});

it('takes a day of the calendar, and no instant', () => {
  expect(Value.Check(Day, '2026-02-28')).toBe(true);
  expect(Value.Check(Day, '2026-02-30')).toBe(false);
  expect(Value.Check(Day, '2026-02-28T00:00:00Z')).toBe(false);
});
