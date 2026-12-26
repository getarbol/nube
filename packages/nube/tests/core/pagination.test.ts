/**
 * Stripe-style lists: `limit`, `startingAfter` and `endingBefore` take item ids, a page answers
 * `{ object: 'list', data, hasMore }`, and an id keeps its place after its item is deleted.
 */
import { Type } from 'typebox';
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vite-plus/test';

import {
  dateRange,
  Day,
  defineId,
  isInDateRange,
  List,
  ListQuery,
  ListLimit,
  listOf,
  listRange,
  sliceList,
  Timestamp,
} from '../../src';

interface Note {
  id: string;
}

// Ids sort by when their item was made: note_e is the newest.
const notes: Note[] = ['note_d', 'note_a', 'note_c', 'note_e', 'note_b'].map((id) => ({ id }));
const ids = (list: { data: readonly Note[] }) => list.data.map(({ id }) => id);

describe('sliceList', () => {
  it('lists newest first and walks every page by the last id, without repeating or skipping an item', () => {
    const seen: string[] = [];
    let startingAfter: string | undefined;
    for (let pages = 0; pages < 10; pages += 1) {
      const page = sliceList(notes, { limit: 2, startingAfter });
      seen.push(...ids(page));
      if (!page.hasMore) {
        break;
      }
      startingAfter = page.data.at(-1)?.id;
    }
    expect(seen).toEqual(['note_e', 'note_d', 'note_c', 'note_b', 'note_a']);
  });

  it('walks back with endingBefore, in the list order, telling whether newer items remain', () => {
    const before = sliceList(notes, { limit: 2, endingBefore: 'note_b' });
    expect(ids(before)).toEqual(['note_d', 'note_c']);
    expect(before.hasMore).toBe(true);
    const first = sliceList(notes, { limit: 2, endingBefore: 'note_c' });
    expect(ids(first)).toEqual(['note_e', 'note_d']);
    expect(first.hasMore).toBe(false);
  });

  it('answers the items between startingAfter and endingBefore', () => {
    const between = sliceList(notes, { limit: 10, startingAfter: 'note_e', endingBefore: 'note_a' });
    expect(ids(between)).toEqual(['note_d', 'note_c', 'note_b']);
    expect(between.hasMore).toBe(false);
  });

  it('lists oldest first with asc', () => {
    const page = sliceList(notes, { limit: 3 }, { order: 'asc' });
    expect(ids(page)).toEqual(['note_a', 'note_b', 'note_c']);
    expect(ids(sliceList(notes, { limit: 3, startingAfter: 'note_c' }, { order: 'asc' }))).toEqual([
      'note_d',
      'note_e',
    ]);
  });

  it('keeps a page meaningful when the item its id names is gone', () => {
    const remaining = notes.filter(({ id }) => id !== 'note_c');
    expect(ids(sliceList(remaining, { limit: 2, startingAfter: 'note_c' }))).toEqual(['note_b', 'note_a']);
  });

  it('answers an empty page past the end, and an empty list, without more', () => {
    expect(sliceList(notes, { limit: 2, startingAfter: 'note_a' })).toEqual({
      object: 'list',
      data: [],
      hasMore: false,
    });
    expect(sliceList([] as Note[], { limit: 2 })).toEqual({ object: 'list', data: [], hasMore: false });
  });
});

describe('listRange and listOf', () => {
  it('reads one row more than the page, newest first, with no bounds on the first page', () => {
    expect(listRange({ limit: 10 })).toEqual({ id: {}, order: 'desc', limit: 11 });
  });

  it('bounds the id below startingAfter and above endingBefore, reading toward the cursor for endingBefore', () => {
    expect(listRange({ limit: 2, startingAfter: 'note_c' })).toEqual({
      id: { lt: 'note_c' },
      order: 'desc',
      limit: 3,
    });
    expect(listRange({ limit: 2, endingBefore: 'note_c' })).toEqual({
      id: { gt: 'note_c' },
      order: 'asc',
      limit: 3,
    });
    expect(listRange({ limit: 2, startingAfter: 'note_e', endingBefore: 'note_a' })).toEqual({
      id: { lt: 'note_e', gt: 'note_a' },
      order: 'desc',
      limit: 3,
    });
  });

  it('mirrors the bounds for a list ordered oldest first', () => {
    expect(listRange({ limit: 2, startingAfter: 'note_c' }, { order: 'asc' }).id).toEqual({ gt: 'note_c' });
    expect(listRange({ limit: 2, endingBefore: 'note_c' }, { order: 'asc' })).toMatchObject({
      id: { lt: 'note_c' },
      order: 'desc',
    });
  });

  it('never puts an undefined bound in the where object, which Drizzle refuses', () => {
    const { id } = listRange({ limit: 2, startingAfter: undefined, endingBefore: undefined });
    expect(Object.keys(id)).toEqual([]);
  });

  it('trims the extra row into hasMore and turns a page read backward into the list order', () => {
    const query: ListQuery = { limit: 2 };
    expect(listOf([{ id: 'note_e' }, { id: 'note_d' }, { id: 'note_c' }], query)).toEqual({
      object: 'list',
      data: [{ id: 'note_e' }, { id: 'note_d' }],
      hasMore: true,
    });
    const backward: ListQuery = { limit: 2, endingBefore: 'note_c' };
    expect(ids(listOf([{ id: 'note_d' }, { id: 'note_e' }], backward))).toEqual(['note_e', 'note_d']);
  });
});

describe('ListQuery and List', () => {
  const NoteId = defineId('note');

  it('defaults the limit to 10 and caps it at 100, or at a lower maximum', () => {
    const query = ListQuery(NoteId);
    expect(query).toMatchObject({ type: 'object', additionalProperties: false });
    expect(Value.Default(query, {})).toEqual({ limit: 10 });
    expect(Value.Check(query, { limit: 100 })).toBe(true);
    expect(Value.Check(query, { limit: 101 })).toBe(false);
    expect(Value.Check(ListQuery(NoteId, {}, { maximum: 20 }), { limit: 21 })).toBe(false);
    expect(() => ListLimit({ maximum: 5, default: 10 })).toThrow(TypeError);
  });

  it('checks startingAfter and endingBefore against the id kind, or the id schema given', () => {
    const query = ListQuery(NoteId);
    expect(Value.Check(query, { limit: 2, startingAfter: NoteId.create() })).toBe(true);
    expect(Value.Check(query, { limit: 2, startingAfter: 'note_bad' })).toBe(false);
    expect(Value.Check(query, { limit: 2, endingBefore: 'invoice_01jfw8c3zqe5s9t0hbg2mz8x4k' })).toBe(false);
    const fixed = ListQuery(Type.String({ pattern: '^greeting_[0-9]{3}$' }));
    expect(Value.Check(fixed, { limit: 2, startingAfter: 'greeting_007' })).toBe(true);
    expect(Value.Check(fixed, { limit: 2, startingAfter: 'greeting_7' })).toBe(false);
  });

  it('takes the list filters in the same strict object and refuses one named like a list field', () => {
    const query = ListQuery(NoteId, {
      status: Type.Optional(Type.Union([Type.Literal('open'), Type.Literal('archived')])),
    });
    expect(Value.Check(query, { limit: 2, status: 'open' })).toBe(true);
    expect(Value.Check(query, { limit: 2, status: 'gone' })).toBe(false);
    expect(Value.Check(query, { limit: 2, page: 3 })).toBe(false);
    expect(() => ListQuery(NoteId, { limit: Type.Integer() })).toThrow(/"limit" is a list field/);
  });

  it('names the list after its item, or by the name given, and refuses a name that is not PascalCase', () => {
    const Note = Type.Object(
      { id: NoteId.schema, object: NoteId.object },
      { $id: 'Note', additionalProperties: false }
    );
    const NoteList = List(Note);
    expect(NoteList.$id).toBe('NoteList');
    expect(
      Value.Check(NoteList, {
        object: 'list',
        data: [{ id: NoteId.create(), object: 'note' }],
        hasMore: false,
      })
    ).toBe(true);
    expect(
      Value.Check(NoteList, {
        object: 'list',
        data: [{ id: NoteId.create(), object: 'invoice' }],
        hasMore: false,
      })
    ).toBe(false);
    expect(Value.Check(NoteList, { object: 'list', data: [], hasMore: false, pageInfo: {} })).toBe(false);
    expect(List(Note, { $id: 'ArchivedNoteList' }).$id).toBe('ArchivedNoteList');
    expect(() => List(Type.Object({ id: Type.String() }))).toThrow(/name the item with a \$id/);
    expect(() => List(Type.String(), { $id: 'note-list' })).toThrow(TypeError);
  });
});

describe('dateRange', () => {
  const day = (text: string) => Temporal.PlainDate.from(text);
  const instant = (text: string) => Temporal.Instant.from(text);

  it('is the from and the to of a list, each optional and a date in code', () => {
    const query = ListQuery(defineId('note'), dateRange(Day));
    const { from, to } = Value.Decode(query, { limit: 10, from: '2026-12-01' });
    expect(String(from)).toBe('2026-12-01');
    expect(to).toBeUndefined();
    expect(Value.Check(query, { limit: 10, to: '01/12/2026' })).toBe(false);
    expect(dateRange(Timestamp).to).toMatchObject({ description: 'Only what is before this date.' });
  });

  it('includes both days', () => {
    const december = { from: day('2026-12-01'), to: day('2026-12-31') };
    expect(
      ['2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01'].map((text) =>
        isInDateRange(day(text), december)
      )
    ).toEqual([false, true, true, false]);
    expect(isInDateRange(day('2026-12-01'), {})).toBe(true);
  });

  it('leaves out the last instant', () => {
    const hour = { from: instant('2026-12-01T10:00:00Z'), to: instant('2026-12-01T11:00:00Z') };
    expect(
      ['10:00:00', '10:59:59', '11:00:00'].map((time) => isInDateRange(instant(`2026-12-01T${time}Z`), hour))
    ).toEqual([true, true, false]);
  });
});
