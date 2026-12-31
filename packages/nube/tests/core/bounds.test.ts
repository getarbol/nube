/** Ranges: what a caller may ask of a value that has an order, and the instants that a range of days covers. */
import { describe, expect, expectTypeOf, it } from 'vite-plus/test';

import { Bounds, Day, instantBounds, isInBounds, Moment, t } from '../../src';
import type { Static, Timestamp } from '../../src';
import { checkSchema, readSchema } from '../../src/schemas';

const day = (text: string) => Temporal.PlainDate.from(text);
const instant = (text: string) => Temporal.Instant.from(text);

describe('Bounds', () => {
  const Range = Bounds(Day);

  it('reads each bound as its schema does', () => {
    expect(readSchema(Range, { gte: '2026-01-01', lt: '2026-02-01' })).toEqual({
      gte: day('2026-01-01'),
      lt: day('2026-02-01'),
    });
    expect(readSchema(Range, {})).toEqual({});
    expectTypeOf<Static<typeof Range>['gte']>().toEqualTypeOf<Temporal.PlainDate | undefined>();
  });

  it('takes one bound on each side', () => {
    const { error } = checkSchema(Range, { gt: '2026-01-01', gte: '2026-01-02' });
    expect(error?.issues).toEqual([
      { code: 'custom', message: 'must take gt or gte, and lt or lte, not both', path: [] },
    ]);
  });

  it('says in the contract what each bound is', () => {
    const { properties } = Bounds(t.Integer({ minimum: 0 })) as unknown as {
      properties: Record<string, object>;
    };
    expect(properties.gte).toEqual({
      type: 'integer',
      minimum: 0,
      description: 'Only what is this value or above it.',
    });
  });
});

describe('Moment', () => {
  it('is a day or an instant, as the caller wrote it', () => {
    expect(readSchema(Moment, '2026-01-31')).toEqual(day('2026-01-31'));
    expect(readSchema(Moment, '2026-01-31T15:04:05Z')).toEqual(instant('2026-01-31T15:04:05Z'));
  });

  it.each(['2026-02-30', '2026-01-31T15:04', '9999-12-31T23:59:59-05:00', 'yesterday', ''])(
    'refuses %j',
    (text) => {
      expect(checkSchema(Moment, text).error?.issues).toEqual([
        expect.objectContaining({
          message: 'must be a day, as 2026-01-31, or an instant, as 2026-01-31T15:04:05Z',
        }),
      ]);
    }
  );
});

describe('isInBounds', () => {
  it('compares numbers, days and instants', () => {
    expect([1, 2, 3, 4].filter((size) => isInBounds(size, { gt: 1, lte: 3 }))).toEqual([2, 3]);
    expect([1, 2, 3, 4].filter((size) => isInBounds(size, { gte: 2, lt: 4 }))).toEqual([2, 3]);
    expect(isInBounds(day('2026-01-31'), { lte: day('2026-01-31') })).toBe(true);
    expect(isInBounds(day('2026-01-31'), { lt: day('2026-01-31') })).toBe(false);
    expect(isInBounds(instant('2026-01-31T00:00:00Z'), { gt: instant('2026-01-30T23:59:59Z') })).toBe(true);
  });

  it('has everything in no range', () => {
    expect(isInBounds(7, undefined)).toBe(true);
    expect(isInBounds(0, {})).toBe(true);
  });
});

describe('instantBounds', () => {
  const bogota = (bounds: Bounds<Day | Timestamp> | undefined) =>
    Object.fromEntries(
      Object.entries(instantBounds(bounds, 'America/Bogota')).map(([bound, edge]) => [bound, String(edge)])
    );

  it('covers whole days of the time zone', () => {
    expect(bogota({ gte: day('2026-01-01'), lte: day('2026-01-31') })).toEqual({
      gte: '2026-01-01T05:00:00Z',
      lt: '2026-02-01T05:00:00Z',
    });
    expect(bogota({ gt: day('2026-01-01'), lt: day('2026-01-31') })).toEqual({
      gte: '2026-01-02T05:00:00Z',
      lt: '2026-01-31T05:00:00Z',
    });
  });

  it('leaves an instant as it is, and no range without bounds', () => {
    const noon = instant('2026-01-01T12:00:00Z');
    expect(instantBounds({ gt: noon, lte: noon }, 'America/Bogota')).toEqual({ gt: noon, lte: noon });
    expect(bogota(undefined)).toEqual({});
  });

  it('begins a day when its clock does, where midnight is skipped', () => {
    // Santiago moved its clock forward at midnight on 2024-09-08.
    const { gte } = instantBounds({ gte: day('2024-09-08') }, 'America/Santiago');
    expect(String(gte)).toBe('2024-09-08T04:00:00Z');
  });
});
