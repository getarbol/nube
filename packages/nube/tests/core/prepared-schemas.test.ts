import { describe, expect, it } from 'bun:test';

import { Type } from 'typebox';
import type { TSchema } from 'typebox';
import { Value } from 'typebox/value';

import { preparedSchema } from '../../src/core/schemas/prepared';
import { admitsValue, fillDefaults } from '../../src/core/schemas/typebox';

const Address = Type.Object(
  { city: Type.String({ minLength: 1 }), country: Type.String({ pattern: '^[A-Z]{2}$' }) },
  { $id: 'Address', additionalProperties: false },
);
const Person = Type.Object(
  { name: Type.String(), home: Type.Optional(Address), work: Type.Optional(Address) },
  { $id: 'Person', additionalProperties: false },
);
const Folder = Type.Cyclic(
  {
    Folder: Type.Object(
      { name: Type.String(), folders: Type.Array(Type.Ref('Folder')) },
      { additionalProperties: false },
    ),
  },
  'Folder',
);
const Question = Type.Object(
  { text: Type.String(), item: Type.Optional(Type.Array(Type.Ref('Question'))) },
  { $id: 'Question', additionalProperties: false },
);
const home = { city: 'Bogotá', country: 'CO' };

/** Each schema, with values it admits and values it refuses. */
const CASES: Record<string, { schema: TSchema; admitted: unknown[]; refused: unknown[] }> = {
  'a closed object': {
    schema: Person,
    admitted: [{ name: 'Ana' }, { name: 'Ana', home, work: home }],
    refused: [
      {},
      { name: 'Ana', age: 3 },
      { name: 'Ana', home: { ...home, zip: '1' } },
      { name: 'Ana', home: { city: 'Bogotá', country: 'co' } },
      { name: 'Ana', constructor: 1 },
      JSON.parse('{"name":"Ana","__proto__":{}}'),
      [],
      'Ana',
      null,
      undefined,
    ],
  },
  'a closed object without fields': {
    schema: Type.Object({}, { additionalProperties: false }),
    admitted: [{}],
    refused: [{ any: 1 }, []],
  },
  'names that a regular expression reads otherwise': {
    schema: Type.Object(
      { 'a.b': Type.Number(), $x: Type.Optional(Type.Number()) },
      { additionalProperties: false },
    ),
    admitted: [{ 'a.b': 1 }, { 'a.b': 1, $x: 2 }],
    refused: [{ acb: 1 }, { 'a.b': 1, acb: 1 }, { 'a.b': 1, 'a.b\n': 1 }],
  },
  'an open object': {
    schema: Type.Object({ name: Type.String() }, { additionalProperties: Type.Number() }),
    admitted: [{ name: 'a' }, { name: 'a', other: 1 }],
    refused: [{ name: 'a', other: 'b' }],
  },
  'a map': {
    schema: Type.Record(Type.String({ pattern: '^k' }), Address, { additionalProperties: false }),
    admitted: [{}, { k1: home }],
    refused: [{ other: home }, { k1: {} }],
  },
  'a union of closed objects': {
    schema: Type.Union([Address, Person, Type.Null()]),
    admitted: [home, { name: 'Ana' }, null],
    refused: [{ ...home, name: 'Ana' }, {}, 1],
  },
  'what refers to itself': {
    schema: Question,
    admitted: [{ text: 'a' }, { text: 'a', item: [{ text: 'b', item: [{ text: 'c' }] }] }],
    refused: [
      { text: 'a', item: [{ text: 'b', other: 1 }] },
      { text: 'a', item: [{ item: [] }] },
    ],
  },
  'a list of what refers to itself, beside what does not': {
    schema: Type.Object({ data: Type.Array(Question), owner: Person }, { additionalProperties: false }),
    admitted: [{ data: [{ text: 'a', item: [{ text: 'b' }] }], owner: { name: 'Ana', home } }],
    refused: [
      { data: [{ text: 'a', item: [{ text: 1 }] }], owner: { name: 'Ana' } },
      { data: [], owner: { name: 'Ana', home: { city: 'x' } } },
    ],
  },
  'a cyclic definition': {
    schema: Folder,
    admitted: [{ name: 'a', folders: [{ name: 'b', folders: [] }] }],
    refused: [
      { name: 'a', folders: [{ name: 'b' }] },
      { name: 'a', folders: [], other: 1 },
    ],
  },
  'one schema that each use describes': {
    schema: Type.Object({
      first: Type.Optional(Type.With(Question, { description: 'The first.' })),
      last: Type.With(Question, { description: 'The last.' }),
    }),
    admitted: [{ last: { text: 'a', item: [{ text: 'b' }] } }],
    refused: [{ last: { text: 'a', item: [{ text: 1 }] } }, { first: { text: 1 }, last: { text: 'a' } }],
  },
  'a refinement of a reference': {
    schema: Type.Object({
      root: Question,
      short: Type.Refine(
        Type.Ref('Question'),
        (question) => (question as { text: string }).text.length < 3,
        () => 'must be short',
      ),
    }),
    admitted: [{ root: { text: 'long' }, short: { text: 'a' } }],
    refused: [
      { root: { text: 'long' }, short: { text: 'long' } },
      { root: { text: 'long' }, short: {} },
    ],
  },
  'a reference to nothing': {
    schema: Type.Object({ lost: Type.Optional(Type.Ref('Nowhere')) }),
    admitted: [{}],
    refused: [{ lost: 1 }],
  },
  'a reference by a pointer': {
    schema: Type.Unsafe({
      type: 'object',
      $defs: { Code: { type: 'string', pattern: '^[a-z]+$' } },
      properties: { code: { $ref: '#/$defs/Code' } },
      additionalProperties: false,
    }),
    admitted: [{}, { code: 'a' }],
    refused: [{ code: '1' }, { other: 'a' }],
  },
  'fields no part of it evaluates': {
    schema: Type.Unsafe({
      allOf: [{ properties: { a: { type: 'number' } } }, { properties: { b: { type: 'number' } } }],
      unevaluatedProperties: false,
    }),
    admitted: [{ a: 1, b: 2 }],
    refused: [{ a: 1, c: 2 }],
  },
  'a refinement of a closed object': {
    schema: Type.Refine(
      Address,
      (address) => (address as { city: string }).city !== 'Nowhere',
      () => 'must be a place',
    ),
    admitted: [home],
    refused: [
      { ...home, city: 'Nowhere' },
      { ...home, zip: '1' },
    ],
  },
  'a refinement of what is no object': {
    schema: Type.Object({
      codes: Type.Array(
        Type.Refine(
          Type.String(),
          (text) => text !== 'none',
          () => 'must be a code',
        ),
      ),
    }),
    admitted: [{ codes: ['a'] }],
    refused: [{ codes: ['a', 'none'] }],
  },
  'several refinements of an open object': {
    schema: Type.Refine(
      Type.Refine(
        Type.Object({ from: Type.Number(), to: Type.Number() }),
        ({ from, to }) => from <= to,
        () => 'must end after',
      ),
      ({ from }) => from > 0,
      () => 'must start after zero',
    ),
    admitted: [{ from: 1, to: 2 }],
    refused: [
      { from: 2, to: 1 },
      { from: 0, to: 1 },
    ],
  },
  'a codec with a refinement': {
    schema: Type.Codec(
      Type.Refine(
        Type.String(),
        (text) => text.includes(','),
        () => 'must be a list',
      ),
    )
      .Decode((text) => text.split(','))
      .Encode((texts) => texts.join(',')),
    admitted: ['a,b'],
    refused: ['a', 1],
  },
};

describe('a schema as it is checked', () => {
  it.each(Object.entries(CASES))(
    'admits what it says it does: %s',
    (_name, { schema, admitted, refused }) => {
      for (const candidate of admitted) {
        expect([candidate, Value.Check(schema, candidate), admitsValue(schema, candidate)]).toEqual([
          candidate,
          true,
          true,
        ]);
      }
      for (const candidate of refused) {
        expect([candidate, Value.Check(schema, candidate), admitsValue(schema, candidate)]).toEqual([
          candidate,
          false,
          false,
        ]);
      }
    },
  );

  it('answers as TypeBox does where two definitions have one name', () => {
    const nested = (size: TSchema) =>
      Type.Cyclic({ Node: Type.Object({ size, in: Type.Optional(Type.Ref('Node')) }) }, 'Node');
    const schema = Type.Object({ small: nested(Type.Number()), large: nested(Type.String()) });
    const sizes = [1, 'a'].flatMap((small) =>
      [1, 'a'].map((large) => ({ small: { size: small }, large: { size: large } })),
    );
    expect(sizes.map((sized) => admitsValue(schema, sized))).toEqual(
      sizes.map((sized) => Value.Check(schema, sized)),
    );
  });

  it('leaves the schema as its project wrote it', () => {
    const before = JSON.stringify(Person);
    admitsValue(Person, { name: 'Ana', home });
    expect([JSON.stringify(Person), Object.hasOwn(Person, '~refine')]).toEqual([before, false]);
  });

  it('is made once, and shares the schemas that several hold', () => {
    const people = preparedSchema(Type.Array(Person)) as unknown as { items: TSchema };
    expect(preparedSchema(Person)).toBe(preparedSchema(Person));
    expect(people.items).toBe(preparedSchema(Person));
  });

  it('fills no default where a schema declares none, and every one it does', () => {
    const Page = Type.Object({
      limit: Type.Optional(Type.Integer({ default: 25 })),
      at: Type.Optional(Address),
    });
    expect([fillDefaults(Address, {}), fillDefaults(Page, {})]).toEqual([{}, { limit: 25 }]);
  });

  it.each(['example', 'enum', 'const', 'default', 'x-origin'])(
    'fills the default of a field that is called %s, as a keyword that holds data is',
    (name) => {
      const filled = { [name]: 'd' };
      expect(fillDefaults(Type.Object({ [name]: Type.String({ default: 'd' }) }), {})).toEqual(filled);
      const held = Type.Object({ [name]: Type.Object({ city: Type.String({ default: 'd' }) }) });
      expect(fillDefaults(held, { [name]: {} })).toEqual({ [name]: { city: 'd' } });
    },
  );

  it('reads the names of a closed object once, however many values it checks', () => {
    let reads = 0;
    const fields = { name: Type.String() };
    const watched = Type.Unsafe({
      type: 'object',
      additionalProperties: false,
      get properties() {
        reads += 1;
        return fields;
      },
    });
    admitsValue(watched, { name: 'Ana' });
    const once = reads;
    for (let index = 0; index < 50; index += 1) {
      admitsValue(watched, { name: 'Ana' });
    }
    expect(reads).toBe(once);
  });
});
