/**
 * The schemas services publish alike, the schema of a Result, and the rule that names every schema in
 * PascalCase, as its type is named.
 */
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vite-plus/test';

import { defineId, Deleted, Nullable, ok, PostalAddress, Result, t, Uuid } from '../../src';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import { NoteId } from '../ids';

const CarePlanId = defineId('care_plan');

describe('Deleted', () => {
  it('answers the id, the object and deleted: true, named after the id kind', () => {
    const DeletedNote = Deleted(NoteId);
    const id = NoteId.create();

    expect(DeletedNote.$id).toBe('DeletedNote');
    expect(Value.Check(DeletedNote, { id, object: 'note', deleted: true })).toBe(true);
    expect(Value.Check(DeletedNote, { id, object: 'other', deleted: true })).toBe(false);
    expect(Value.Check(DeletedNote, { id: 'note_1', object: 'note', deleted: true })).toBe(false);
    expect(Value.Check(DeletedNote, { id, object: 'note', deleted: true, extra: 1 })).toBe(false);
  });

  it('names a prefix of several words in PascalCase, or as given', () => {
    expect(Deleted(CarePlanId).$id).toBe('DeletedCarePlan');
    expect(Deleted(NoteId, { $id: 'RemovedNote' }).$id).toBe('RemovedNote');
  });
});

describe('Result', () => {
  it('is a success with its value or a failure with its error', () => {
    const NoteResult = Result(t.String(), t.Object({ code: t.String() }));

    expect(Value.Check(NoteResult, { ok: true, value: 'a' })).toBe(true);
    expect(Value.Check(NoteResult, { ok: false, error: { code: 'X' } })).toBe(true);
    expect(Value.Check(NoteResult, { ok: true, error: { code: 'X' } })).toBe(false);
  });
});

describe('shared schemas', () => {
  it('describes a field that may be null by what it holds', () => {
    const Due = Nullable(t.String({ description: 'When it is due.' }));
    expect(Value.Check(Due, null)).toBe(true);
    expect(Due).toMatchObject({ description: 'When it is due.' });
    expect(Nullable(t.String())).not.toHaveProperty('description');
  });

  it('describe every field, so a public operation that uses them passes the check', () => {
    const fields = Object.values(PostalAddress.properties) as { description?: string }[];

    expect(fields.every((field) => typeof field.description === 'string')).toBe(true);
    expect(typeof (Uuid as { description?: string }).description).toBe('string');
  });
});

describe('schema names', () => {
  const declare = ($id: string) =>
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
      'getNote',
      {
        scope: 'notes:notes:read',
        title: 'Get a note',
        description: 'Get a note of the organization.',
        effect: 'read',
        input: t.Object({}, { additionalProperties: false }),
        output: t.Object({ title: t.String() }, { $id, additionalProperties: false }),
      },
      async () => ok({ title: 'A note' })
    ).build();

  it('refuses a $id that is not PascalCase, naming it', () => {
    expect(() => declare('note')).toThrow(/the schema name "note" is not PascalCase/);
    expect(() => declare('note_view')).toThrow(/"note_view"/);
  });

  it('accepts a PascalCase $id', () => {
    expect(() => declare('NoteView')).not.toThrow();
  });
});
