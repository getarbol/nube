/**
 * `defineId`: TypeID ids that carry their kind, sort by creation and convert to and from the UUID they
 * encode.
 */
import { describe, expect, it } from 'bun:test';

import { defineId } from '../../src';
import { timeOrderedUuid } from '../../src/core/schemas/ids';
import { defineResourceId } from '../../src/fhir';

const NoteId = defineId('note');

describe('defineResourceId', () => {
  const RequestId = defineResourceId('ServiceRequest');

  it('names the resource, in the characters FHIR takes', () => {
    const id = RequestId.create();
    expect(id).toMatch(/^service-request-[0-7][0-9a-hjkmnp-tv-z]{25}$/v);
    expect(id).toMatch(/^[A-Za-z0-9\-.]{1,64}$/v);
    expect(RequestId.fromUuid(RequestId.toUuid(id))).toBe(id);
  });

  it('refuses the id of another resource', () => {
    expect(RequestId.is(defineResourceId('Patient').create())).toBe(false);
  });
});

describe('defineId', () => {
  it('makes ids of its kind in the canonical form', () => {
    const id = NoteId.create();
    expect(id).toMatch(/^note_[0-7][0-9a-hjkmnp-tv-z]{25}$/v);
    expect(NoteId.is(id)).toBe(true);
    // eslint-disable-next-line require-unicode-regexp -- the flag that JSON Schema names.
    expect(new RegExp((NoteId.schema as { pattern?: string }).pattern ?? '', 'u').test(id)).toBe(true);
  });

  it('makes ids that are unique and sort in the order they were made', () => {
    const ids = Array.from({ length: 5000 }, () => NoteId.create());
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.toSorted()).toEqual(ids);
  });

  it('encodes a UUIDv7 and converts back to the same id', () => {
    const id = NoteId.create();
    const uuid = NoteId.toUuid(id);
    expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/v);
    expect(NoteId.fromUuid(uuid)).toBe(id);
  });

  it("agrees with the TypeID specification's own example", () => {
    const uuid = '01890a5d-ac96-774b-bcce-b302099a8057';
    expect(NoteId.fromUuid(uuid)).toBe('note_01h455vb4pex5vsknk084sn02q');
    expect(NoteId.toUuid('note_01h455vb4pex5vsknk084sn02q')).toBe(uuid);
    expect(NoteId.fromUuid(uuid.toUpperCase())).toBe('note_01h455vb4pex5vsknk084sn02q');
  });

  it.each([
    ['another kind', 'task_01h455vb4pex5vsknk084sn02q'],
    ['no prefix', '01h455vb4pex5vsknk084sn02q'],
    ['uppercase', 'note_01H455VB4PEX5VSKNK084SN02Q'],
    ['a suffix past 128 bits', 'note_81h455vb4pex5vsknk084sn02q'],
    ['a letter outside the alphabet', 'note_01h455vb4pex5vsknk084sn02l'],
    ['a short suffix', 'note_01h455vb4pex5vsknk084sn02'],
    ['a long suffix', 'note_01h455vb4pex5vsknk084sn02qq'],
    ['a value that is no string', 12],
  ])('refuses %s', (_case, id) => {
    expect(NoteId.is(id)).toBe(false);
  });

  it('throws for a value it cannot convert', () => {
    expect(() => NoteId.toUuid('task_01h455vb4pex5vsknk084sn02q')).toThrow(TypeError);
    expect(() => NoteId.fromUuid('not-a-uuid')).toThrow(TypeError);
  });

  it.each(['', 'Note', 'note_', '_note', 'note1', 'a'.repeat(64)])('refuses the prefix %j', (prefix) => {
    expect(() => defineId(prefix)).toThrow(TypeError);
  });

  it('admits a prefix with inner underscores, up to 63 characters', () => {
    expect(defineId('lab_request').create()).toMatch(/^lab_request_/v);
    expect(defineId('a'.repeat(63)).prefix).toHaveLength(63);
  });
});

describe('timeOrderedUuid', () => {
  it('makes UUIDv7s from the defineId generator that sort in the order they were made', () => {
    const made = Array.from({ length: 500 }, () => timeOrderedUuid());
    const sorted = made.toSorted();
    expect(made).toEqual(sorted);
    expect(new Set(made).size).toBe(made.length);
    expect(
      made.every((uuid) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/v.test(uuid),
      ),
    ).toBe(true);
  });

  it('shares its clock and counter with defineId', () => {
    const before = timeOrderedUuid();
    const note = NoteId.toUuid(NoteId.create());
    const after = timeOrderedUuid();
    expect([before, note, after]).toEqual([before, note, after].toSorted());
  });
});
