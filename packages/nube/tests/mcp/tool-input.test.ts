import { describe, expect, it } from 'bun:test';

/**
 * The input of an MCP tool as hosts read it: rewritten where that changes no meaning, and refused when the
 * application is built where a host would refuse it, naming the field and what to write instead.
 */
import { Type } from 'typebox';

import { toContractSchema } from '../../src/core/schemas/contract';
import { checkToolInput, toolInputFaults, toolInputSchema } from '../../src/core/tools/input';
import { t, withDefault } from '../../src/schemas';

const strict = <P extends Parameters<typeof t.Object>[0]>(fields: P) =>
  t.Object(fields, { additionalProperties: false });

describe('MCP tool inputs', () => {
  it('lists literals as typed enums, a union of objects as one object and a default as optional', () => {
    const input = t.Union([
      strict({ channel: t.Literal('email'), to: t.String({ format: 'email' }) }),
      strict({ channel: t.Literal('sms'), to: t.String(), limit: withDefault(t.Integer(), 1) }),
    ]);
    const listing = toolInputSchema(input);
    expect(listing).toStrictEqual({
      type: 'object',
      properties: {
        channel: { type: 'string', enum: ['email', 'sms'] },
        to: { anyOf: [{ type: 'string', format: 'email' }, { type: 'string' }] },
        limit: { type: 'integer', default: 1 },
      },
      required: ['channel', 'to'],
      additionalProperties: false,
    });
    expect(toolInputFaults(listing)).toStrictEqual([]);
    expect(
      toolInputSchema(strict({ kind: t.Union([t.Literal('a'), t.Literal('b')]) })).properties,
    ).toStrictEqual({
      kind: { type: 'string', enum: ['a', 'b'] },
    });
  });

  it('lists a field of one member alone, whatever every object inherits by its name', () => {
    const listing = toolInputSchema(
      t.Union([strict({ kind: t.Literal('a'), constructor: t.String() }), strict({ kind: t.Literal('b') })]),
    );
    expect(listing.properties).toStrictEqual({
      kind: { type: 'string', enum: ['a', 'b'] },
      constructor: { type: 'string' },
    });
    expect(listing.required).toStrictEqual(['kind']);
  });

  it('lists a map by what each of its keys holds, which hosts read, and the pattern of its keys apart', () => {
    const Counts = t.Record(t.String(), t.Integer(), { description: 'How many of each.' });
    const Labels = t.Record(t.String({ pattern: '^[a-z]+$' }), t.String());
    const labels = {
      type: 'object',
      properties: {},
      propertyNames: { type: 'string', pattern: '^[a-z]+$' },
      additionalProperties: { type: 'string' },
    };
    const listing = toolInputSchema(toContractSchema({ counts: Counts, labels: Labels }));
    expect(listing.properties).toStrictEqual({
      counts: {
        type: 'object',
        properties: {},
        additionalProperties: { type: 'integer' },
        description: 'How many of each.',
      },
      labels,
    });
    expect(toolInputFaults(listing)).toStrictEqual([]);
    const merged = toolInputSchema(toContractSchema(t.Union([t.Object({ id: t.String() }), Labels])));
    expect(merged).toStrictEqual({
      type: 'object',
      properties: { id: { type: 'string' } },
      additionalProperties: { type: 'string' },
    });
  });

  it('refuses what hosts refuse, each at its field', () => {
    const input = strict({
      anything: t.Unknown(),
      author: Type.Unsafe<string>({ $ref: 'https://schemas.example.test/author.json' }),
      pair: t.Tuple([t.String(), t.Number()]),
      'given name': t.String(),
      tags: t.Array(t.Unknown()),
    });
    const paths = toolInputFaults(toolInputSchema(input)).map(({ path }) => path);
    expect(paths).toStrictEqual([
      'input.given name',
      'input.anything',
      'input.author',
      'input.pair',
      'input.tags[]',
    ]);
  });

  it('names the operation, the tool, each field and the fix', () => {
    expect(() => checkToolInput('findNotes', 'find_notes', strict({ filter: t.Any() }))).toThrow(
      /Operation "findNotes": hosts refuse the input of its MCP tool "find_notes"[\s\S]*input\.filter: no type[\s\S]*Write the shape it takes/v,
    );
  });
});
