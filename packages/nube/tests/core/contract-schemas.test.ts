/**
 * The objects of a contract, each closed to the fields it does not declare whatever holds it, and the ones
 * that say what else they take.
 */
import { describe, expect, it } from 'bun:test';

import { bindRoute } from '../../src/bind/index';
import { createOpenApi } from '../../src/core/documents/openapi';
import { toContractSchema } from '../../src/core/schemas/contract';
import { Value } from '../../src/core/schemas/typebox';
import { defineErrors, defineHandler, List, nube, Nullable, t } from '../../src/index';
import { createTestHandler } from '../../src/testing/index';
import { known } from '../ids';

const Note = t.Object({ id: t.String(), title: t.String() }, { $id: 'Note' });
const note = { id: known.note(1), title: 'Milk' };
const row = { ...note, ownerEmail: 'ana@example.test' };

const notes = () =>
  nube({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1.0.0',
    origin: 'https://notes.example.test',
    tokens: {},
    errors: defineErrors({}),
  });
/** An application whose one route takes and answers what `contract` says. */
const application = (contract: object) => {
  const base = notes();
  const route = defineHandler({ description: 'Save a note.', permissions: false, ...contract } as never);
  return base.mount(bindRoute(base, route, { method: 'POST', path: '/v1/notes', name: 'saveNote' })).build();
};
/** What that route answers to a JSON body. */
const post = async (contract: object, body: object = {}) => {
  const dispatch = createTestHandler(application(contract), {
    verify: async () => ({ sub: 'user_ana', org_id: 'org_acme', client_id: 'client_app' }),
  });
  const request = new Request('https://notes.example.test/v1/notes', {
    method: 'POST',
    headers: { authorization: 'Bearer token', 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const response = await dispatch(request, {});
  return { status: response.status, body: await response.json() };
};

describe('an object of a contract', () => {
  it('never answers a field below the root that its output does not declare', async () => {
    const answered = await post({ output: { note: Note }, handler: () => ({ note }) });
    expect(answered).toStrictEqual({ status: 200, body: { note } });
    const leaked = await post({ output: { note: Note }, handler: () => ({ note: row }) });
    expect(leaked.status).toBe(500);
    expect(JSON.stringify(leaked.body)).not.toContain('ana@example.test');
  });

  it('refuses a field below the root that its input does not declare, and names it', async () => {
    const contract = { input: { note: Note }, handler: () => undefined };
    const saved = await post(contract, { note });
    expect(saved.status).toBe(200);
    const refused = await post(contract, { note: row });
    expect(refused.status).toBe(400);
    expect(refused.body).toMatchObject({
      code: 'INVALID_INPUT',
      errors: [{ pointer: '/note/ownerEmail', detail: 'must not be present' }],
    });
  });

  it('is one component of the OpenAPI document wherever it is used, and written in place where it takes more', () => {
    const base = notes();
    const contract = { description: 'Read notes.', permissions: false, openapi: true } as const;
    const one = defineHandler({ ...contract, output: Note, handler: () => note });
    const many = defineHandler({
      ...contract,
      output: List(Note),
      handler: () => ({ object: 'list' as const, data: [note], hasMore: false }),
    });
    const pinned = defineHandler({
      ...contract,
      output: { note: t.Intersect([Note, t.Object({ pinned: t.Boolean() })]) },
      handler: () => ({ note: { ...note, pinned: true } }),
    });
    const app = base
      .mount(bindRoute(base, one, { method: 'GET', path: '/v1/notes/last', name: 'getLastNote' }))
      .mount(bindRoute(base, many, { method: 'GET', path: '/v1/notes', name: 'listNotes' }))
      .mount(bindRoute(base, pinned, { method: 'GET', path: '/v1/notes/pinned', name: 'getPinnedNote' }))
      .build();
    const { components } = createOpenApi(app) as { components: { schemas: Record<string, object> } };
    const open = {
      type: 'object',
      required: ['id', 'title'],
      properties: { id: { type: 'string' }, title: { type: 'string' } },
    };
    expect(components.schemas.Note).toStrictEqual({ ...open, additionalProperties: false });
    expect(components.schemas.GetPinnedNoteResult).toMatchObject({
      properties: { note: { allOf: [open, { type: 'object' }], unevaluatedProperties: false } },
    });
  });

  const tree = t.Cyclic({ Tree: t.Object({ children: t.Array(t.Ref('Tree')) }) }, 'Tree');
  const Branch = t.Intersect([t.Ref('Tree'), t.Object({ open: t.Boolean() })]);
  const extended = t.Cyclic({ Tree: t.Object({ children: t.Array(Branch) }) }, 'Tree');
  const branch = { children: [], open: true };
  it.each([
    ['a list', t.Array(Note), [note], [row]],
    ['a nullable field', t.Object({ note: Nullable(Note) }), { note: null }, { note: row }],
    [
      'a choice',
      t.Union([Note, t.Object({ gone: t.Literal(true) })]),
      { gone: true },
      { ...note, gone: true },
    ],
    ['a record', t.Record(t.String(), Note), { any: note }, { any: row }],
    ['a record, under any text', t.Record(t.String(), Note), { 'two\nlines': note }, { 'two\nlines': row }],
    ['the keys of a record', t.Record(t.String({ pattern: '^[a-z]+$' }), t.Integer()), { a: 1 }, { A: 1 }],
    ['a recursive schema', tree, { children: [{ children: [] }] }, { children: [{ children: [], x: 1 }] }],
    ['one that adds to itself', extended, { children: [branch] }, { children: [{ ...branch, x: 1 }] }],
    [
      'what TypeBox derives from a closed object',
      t.Object({ patch: t.Partial(t.Object({ title: t.String() }, { additionalProperties: false })) }),
      { patch: {} },
      { patch: { ownerEmail: '' } },
    ],
    [
      'an intersection, as a whole',
      t.Intersect([Note, t.Union([t.Object({ pinned: t.Boolean() }), t.Object({ archived: t.Boolean() })])]),
      { ...note, pinned: true },
      { ...row, pinned: true },
    ],
    [
      'an intersection with a map, under any text',
      t.Intersect([t.Object({ id: t.String() }), t.Record(t.String(), t.String())]),
      { id: known.note(1), 'two\nlines': '' },
      { id: known.note(1), 'two\nlines': 2 },
    ],
    [
      'an intersection with a map of some keys',
      t.Intersect([t.Object({ id: t.String() }), t.Record(t.String({ pattern: '^x-' }), Note)]),
      { id: known.note(1), 'x-draft': note },
      { id: known.note(1), 'x-draft': row },
    ],
    [
      'fields beside a choice of others',
      t.Object(
        { id: t.String() },
        { anyOf: [t.Object({ email: t.String() }), t.Object({ phone: t.String() })] },
      ),
      { id: 'contact_1', phone: '+573001112233' },
      { id: 'contact_1', phone: '+573001112233', ownerEmail: '' },
    ],
  ])('is closed in %s', (_, schema, admitted, refused) => {
    const contract = toContractSchema({ held: schema });
    expect(Value.Check(contract, { held: admitted })).toBe(true);
    expect(Value.Check(contract, { held: refused })).toBe(false);
  });

  it('admits all that the members of an intersection say of one field between them', () => {
    const Sized = t.Object({ size: t.Object({ width: t.Integer() }), owner: t.Object({ id: t.String() }) });
    const Framed = t.Object({ size: t.Object({ height: t.Integer() }) });
    const contract = toContractSchema({ image: t.Intersect([Sized, Framed]) });
    const image = { size: { width: 4, height: 3 }, owner: { id: 'user_ana' } };
    expect(Value.Check(contract, { image })).toBe(true);
    expect(Value.Check(contract, { image: { ...image, size: { width: 4 } } })).toBe(false);
    expect(Value.Check(contract, { image: { ...image, owner: { id: '', email: '' } } })).toBe(false);
  });

  it("is a map when its keys are the caller's own, at the root too", async () => {
    const Positions = t.Record(t.String({ pattern: '^note_' }), t.Integer());
    const contract = {
      input: Positions,
      output: t.Record(t.String(), t.Integer()),
      handler: ({ input }: { input: Record<string, number> }) => ({ ...input, 'two\nlines': 0 }),
    };
    expect(await post(contract, { note_1: 1 })).toStrictEqual({
      status: 200,
      body: { note_1: 1, 'two\nlines': 0 },
    });
    expect((await post(contract, { user_1: 1 })).body).toMatchObject({
      code: 'INVALID_INPUT',
      errors: [{ pointer: '/user_1', detail: 'must not be present' }],
    });
  });

  it('admits other fields when it says so', async () => {
    const Open = t.Object({ id: t.String() }, { additionalProperties: true });
    const answered = await post({ output: { note: Open }, handler: () => ({ note: row }) });
    expect(answered).toStrictEqual({ status: 200, body: { note: row } });
  });

  it('keeps the rules, the codecs and the optional fields of what it copies', async () => {
    const Period = t.Refine(
      t.Object({ from: t.Integer(), to: t.Integer() }),
      ({ from, to }) => from <= to,
      () => 'must end after it starts',
    );
    const Tags = t
      .Codec(t.Object({ text: t.String() }))
      .Decode(({ text }) => text.split(','))
      .Encode((tags) => ({ text: tags.join(',') }));
    const contract = {
      input: { period: t.Optional(Period), tags: Tags },
      output: { tags: t.Array(t.String()) },
      handler: ({ input }: { input: { tags: string[] } }) => ({ tags: input.tags }),
    };
    expect(await post(contract, { tags: { text: 'a,b' } })).toStrictEqual({
      status: 200,
      body: { tags: ['a', 'b'] },
    });
    const refused = await post(contract, { tags: { text: '' }, period: { from: 2, to: 1 } });
    expect(refused.body).toMatchObject({
      errors: [{ pointer: '/period', detail: 'must end after it starts' }],
    });
  });

  /** What another library makes: it says `~standard`, and some also a `type`. */
  const foreign = { '~standard': { version: 1, vendor: 'other', validate: () => ({}) }, type: 'object' };
  it.each([
    ['nested fields with no t.Object', { note: { id: t.String() } }, 'output.note is'],
    ['fields inside a list', { notes: t.Array({ id: t.String() } as never) }, 'output.notes[] is'],
    ['the name of a type', { id: 'string' }, 'output.id is'],
    ['a constructor', { id: String }, 'output.id is'],
    ['what a misspelled name leaves', { id: undefined, title: undefined }, 'output.id, output.title are'],
    ["another library's schema", { note: foreign }, 'output.note is'],
    ['a text for the whole', 'Note', 'output is'],
  ])('refuses %s, which is no schema', (_, output, place) => {
    expect(() => application({ output, handler: () => ({}) })).toThrow(
      `Operation "saveNote": ${place} no schema${place.endsWith('are') ? 's' : ''}. Write a TypeBox type, such as t.String(), or t.Object({ … }) around nested fields.`,
    );
  });

  it.each([
    ['the copy of a type under other words', { note: { ...Note, description: 'The note saved.' } }],
    ['JSON Schema of its own', { note: { type: 'object', properties: { id: { type: 'string' } } } }],
    ['what t.Unsafe types', { note: t.Unsafe<object>({ anyOf: [{ type: 'object' }, { title: 'Any' }] }) }],
    ['anything', { note: t.Any(), other: t.Optional(t.Unknown()) }],
    ['a field one choice never has', { note: t.Union([Note, t.Object({ title: t.Optional(t.Never()) })]) }],
    ['a field whose name is a keyword', { type: t.String(), enum: t.String(), note: t.Any() }],
  ])('takes %s', (_, output) => {
    expect(() => application({ output, handler: () => ({}) })).not.toThrow();
  });

  it('is the same schema when it already says it, and one copy for every operation when it does not', () => {
    const Closed = t.Object(
      { note: t.Object({}, { additionalProperties: false }) },
      { additionalProperties: false },
    );
    expect(toContractSchema(Closed)).toBe(Closed);
    expect(toContractSchema(Note)).toBe(toContractSchema(Note));
    const excluded = t.Unsafe<unknown>({ not: Note });
    expect(toContractSchema(excluded)).toBe(excluded);
  });
});
