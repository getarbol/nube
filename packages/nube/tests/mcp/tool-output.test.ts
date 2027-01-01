import { describe, expect, it } from 'bun:test';

/**
 * The output of an MCP tool, checked when the application is built: a schema a client cannot compile, and a
 * list an agent cannot page or bound, are refused with the field and what to write instead, so an operation
 * never reaches a host with an output agents cannot use.
 */
import { Type } from 'typebox';

import { defineId, List, ListQuery, ok, SearchQuery, SearchResult, t } from '../../src';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import { toolInputSchema } from '../../src/core/tools/input';
import { checkToolOutput, toolOutputFaults, toolOutputSchema } from '../../src/core/tools/output';

const NoteId = defineId('note');
const Note = t.Object(
  { id: NoteId.schema, object: NoteId.object, title: t.String() },
  { $id: 'Note', additionalProperties: false },
);
const strict = <P extends Record<string, ReturnType<typeof t.String>>>(fields: P) =>
  t.Object(fields, { additionalProperties: false });

/** The faults of a tool with this input and output, by field. */
const listFaults = (
  input: Parameters<typeof toolInputSchema>[0],
  output: Parameters<typeof toolOutputSchema>[0],
) =>
  toolOutputFaults(toolOutputSchema(output), toolInputSchema(input)).map(({ path, problem }) => ({
    path,
    problem,
  }));

describe('MCP tool outputs', () => {
  it('takes a List paged by ListQuery, a bounded array and an array below the root', () => {
    expect(listFaults(ListQuery(NoteId), List(Note))).toEqual([]);
    expect(
      listFaults(
        strict({}),
        t.Object(
          {
            recent: t.Array(Note, { maxItems: 5 }),
            note: t.Object({ tags: t.Array(t.String()) }, { additionalProperties: false }),
          },
          { additionalProperties: false },
        ),
      ),
    ).toEqual([]);
  });

  it('refuses a list with no bound at the root, in each member of a union', () => {
    const faults = listFaults(
      strict({}),
      t.Union([
        t.Object({ notes: t.Array(Note) }, { additionalProperties: false }),
        t.Object({ ids: t.Array(NoteId.schema) }, { additionalProperties: false }),
      ]),
    );
    expect(faults.map(({ path }) => path)).toEqual(['output.notes', 'output.ids']);
    expect(faults[0]?.problem).toContain('a list with no bound');
  });

  it('refuses a List whose input takes no list query, so no agent can ask for the next page', () => {
    const faults = listFaults(strict({ q: t.String() }), List(Note));
    expect(faults).toEqual([
      { path: 'output.data', problem: expect.stringContaining('the input takes no limit or startingAfter') },
    ]);
  });

  it('takes a SearchResult paged by SearchQuery, and refuses it with any other input', () => {
    expect(listFaults(SearchQuery({ title: t.String() }), SearchResult(Note))).toEqual([]);
    expect(listFaults(ListQuery(NoteId), SearchResult(Note))).toEqual([
      { path: 'output.data', problem: expect.stringContaining('the input takes no limit or page') },
    ]);
  });

  it('takes a list that says its nextPage with the page that asks for it, and refuses it with a list query', () => {
    const changes = t.Object(
      { ...List(Note).properties, nextPage: t.String() },
      { additionalProperties: false },
    );
    const { limit } = ListQuery(NoteId).properties;
    expect(
      listFaults(t.Object({ limit, page: t.Optional(t.String()) }, { additionalProperties: false }), changes),
    ).toEqual([]);
    expect(listFaults(ListQuery(NoteId), changes)).toEqual([
      { path: 'output.data', problem: expect.stringContaining('the input takes no limit or page') },
    ]);
  });

  it('refuses a foreign reference', () => {
    const output = t.Object(
      {
        author: Type.Unsafe<string>({ $ref: 'https://schemas.example.test/author.json' }),
      },
      { additionalProperties: false },
    );
    expect(listFaults(strict({}), output).map(({ path }) => path)).toEqual(['output.author']);
  });

  it('names the operation, the tool, each field and the way back to HTTP', () => {
    expect(() =>
      checkToolOutput('listNotes', 'list_notes', strict({}), t.Object({ notes: t.Array(Note) })),
    ).toThrow(
      /Operation "listNotes": agents cannot use the output of its MCP tool "list_notes"[\s\S]*output\.notes: a list with no bound[\s\S]*Write output: List\(Item\) with input: ListQuery\(ItemId\)[\s\S]*keep the route on HTTP/v,
    );
  });

  it('stops the build of an application whose tool answers an unbounded list, and passes the same route on HTTP', () => {
    const declare = (mcp: boolean) =>
      registerOperation(
        nube<Record<string, string>>({
          name: 'notes',
          namespace: 'notes',
          title: 'Notes',
          version: '1',
          origin: 'https://notes.example.test',
          tokens: { audience: 'https://notes.example.test/mcp' },
          errors: defineErrors({}),
        }),
        'listNotes',
        {
          scope: 'notes:notes:read',
          title: 'List notes',
          description: 'List the notes of the organization.',
          effect: 'read',
          input: t.Object({}, { additionalProperties: false }),
          output: t.Object(
            { notes: t.Array(t.Object({ title: t.String() }, { additionalProperties: false })) },
            { additionalProperties: false },
          ),
          ...(mcp ? { mcp: { name: 'list_notes', idempotent: true } } : {}),
        },
        async () => ok({ notes: [] }),
      ).build();
    expect(() => declare(true)).toThrow(/agents cannot use the output of its MCP tool "list_notes"/v);
    expect(() => declare(false)).not.toThrow();
  });
});
