/** Dates: text in JSON and `Temporal` in code. */
import { Type } from 'typebox';
import type { StaticDecode, TOptional } from 'typebox';

import { named } from './named';

/** An instant: RFC 3339 text in JSON, a `Temporal.Instant` in code. Named `Timestamp`. */
export const Timestamp = named(
  Type.Codec(
    Type.String({
      $id: 'Timestamp',
      format: 'date-time',
      pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d{1,9})?(?:Z|[+-]\\d{2}:\\d{2})$',
      description: 'An instant in RFC 3339 format.',
      examples: ['2026-01-31T15:04:05Z'],
    })
  )
    .Decode((text) => Temporal.Instant.from(text))
    .Encode((instant) => instant.toString())
);
/** An instant in code: a `Temporal.Instant`. */
export type Timestamp = StaticDecode<typeof Timestamp>;

/** A day of the calendar: `YYYY-MM-DD` in JSON, a `Temporal.PlainDate` in code. Named `Day`. */
export const Day = named(
  Type.Codec(
    Type.String({
      $id: 'Day',
      format: 'date',
      description: 'A day, as YYYY-MM-DD.',
      examples: ['2026-01-31'],
    })
  )
    .Decode((text) => Temporal.PlainDate.from(text))
    .Encode((day) => day.toString())
);
/** A day of the calendar in code: a `Temporal.PlainDate`. */
export type Day = StaticDecode<typeof Day>;

/**
 * The `from` and `to` of a list, each optional: `ListQuery(VisitId, { status: t.Optional(VisitStatus), ...dateRange(Day) })`.
 * Days include both; instants include `from` and leave out `to`.
 */
export const dateRange = <D extends typeof Day | typeof Timestamp>(
  /** `Day` or `Timestamp`. */
  date: D
): {
  /** Only what is at this date or after it. */
  from: TOptional<D>;
  /** Only what is before this date; for days, or on it. */
  to: TOptional<D>;
} => {
  const at = (description: string) => Type.Optional(Type.With(date, { description })) as TOptional<D>;
  return {
    from: at('Only what is at this date or after it.'),
    to: at(`Only what is before this date${Object.is(date, Day) ? ', or on it' : ''}.`),
  };
};

const compare = (one: Day | Timestamp, other: Day | Timestamp): number =>
  one instanceof Temporal.PlainDate
    ? Temporal.PlainDate.compare(one, other as Day)
    : Temporal.Instant.compare(one, other as Timestamp);

/** What a caller asked with `dateRange`. */
export interface DateRange<D extends Day | Timestamp> {
  /** Only what is at this date or after it. */
  from?: D | undefined;
  /** Only what is before this date; for days, or on it. */
  to?: D | undefined;
}

/** Whether a date is in what a caller asked with `dateRange`. */
export const isInDateRange = <D extends Day | Timestamp>(date: D, { from, to }: DateRange<D>): boolean =>
  (!from || compare(date, from) >= 0) &&
  (!to || compare(date, to) < (date instanceof Temporal.PlainDate ? 1 : 0));

/** The order in which a source writes a day. */
export type DayOrder = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY/MM/DD';

const dayIn = (order: DayOrder, text: string): Temporal.PlainDate | undefined => {
  const written = /^(\d{1,4})([-/.])(\d{1,2})\2(\d{1,4})$/u.exec(text);
  const parts = written ? [written[1], written[3], written[4]] : [];
  const [year = '', month, day] = ['YYYY', 'MM', 'DD'].map((part) => parts[order.split('/').indexOf(part)]);
  try {
    return year.length === 4
      ? Temporal.PlainDate.from(
          { year: Number(year), month: Number(month), day: Number(day) },
          { overflow: 'reject' }
        )
      : undefined;
  } catch {
    return undefined;
  }
};

/** Reads a day, with `/`, `-` or `.` between: `readDay('DD/MM/YYYY')('21-03-1985')`. Midnight after it says nothing. */
export const readDay =
  (order: DayOrder) =>
  (text: string): Temporal.PlainDate | undefined =>
    dayIn(order, text.trim().replace(/[ T]00:00(?::00(?:\.0+)?)?$/u, ''));

const CLOCK = /^(\S+?),?[ T]+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:\s*([ap])\.?\s*m\.?)?$/iu;

/** The hour of a clock of 24 hours, or of 12 with its half of the day; `undefined` for one that no clock shows. */
const hourOf = (written: number, half: string | undefined): number | undefined => {
  if (half === undefined) {
    return written < 24 ? written : undefined;
  }
  return written >= 1 && written <= 12 ? (written % 12) + (half.toLowerCase() === 'p' ? 12 : 0) : undefined;
};

/** Reads a day and its hour where they were written: `readTimestamp('DD/MM/YYYY', 'America/Bogota')('21/03/2026 3:05 p. m.')`. */
export const readTimestamp =
  (order: DayOrder, timeZone: string) =>
  (text: string): Temporal.Instant | undefined => {
    const [, date = '', hours, minute, second = 0, half] = CLOCK.exec(text.trim()) ?? [];
    const day = dayIn(order, date);
    const hour = hourOf(Number(hours), half);
    if (!day || hour === undefined || Number(minute) > 59 || Number(second) > 59) {
      return undefined;
    }
    const plainTime = { hour, minute: Number(minute), second: Number(second) };
    return day.toZonedDateTime({ timeZone, plainTime }).toInstant();
  };
