import { Type } from 'typebox';
import type { StaticDecode } from 'typebox';

/** Dates: text in JSON and `Temporal` in code. */
import { schemaPattern } from './json-schema';
import { named } from './named';

/** How an instant is written: its offset is required. */
const INSTANT = String.raw`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$`;

/**
 * Whether an instant is still in the years 0000 to 9999 once in UTC, the only ones RFC 3339 writes. In
 * Bogotá, `9999-12-31T23:59:59-05:00` is not: `Temporal` writes it as `+010000-01-01T04:59:59Z`, which no
 * `Timestamp` admits. A text that is no instant is for the pattern and the format to refuse.
 */
const staysInYears = (text: string): boolean => {
  if (!/^(?:0000-01-01|9999-12-31)T/v.test(text)) {
    return true;
  }
  try {
    return /^\d{4}-/v.test(Temporal.Instant.from(text).toString());
  } catch {
    return true;
  }
};

/** An instant: RFC 3339 text in JSON, a `Temporal.Instant` in code. Named `Timestamp`. */
export const Timestamp = named(
  Type.Refine(
    Type.Codec(
      Type.String({
        $id: 'Timestamp',
        format: 'date-time',
        pattern: INSTANT,
        description: 'An instant in RFC 3339 format.',
        examples: ['2026-01-31T15:04:05Z'],
      }),
    )
      .Decode((text) => Temporal.Instant.from(text))
      .Encode((instant) => instant.toString()),
    (text) => staysInYears(String(text)),
    () => 'must be between the years 0000 and 9999 in UTC',
  ),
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
    }),
  )
    .Decode((text) => Temporal.PlainDate.from(text))
    .Encode((day) => day.toString()),
);
/** A day of the calendar in code: a `Temporal.PlainDate`. */
export type Day = StaticDecode<typeof Day>;

/** The day or the instant a text says, or null when it says neither, such as the 30th of February. */
const readMoment = (text: string): Day | Timestamp | null => {
  try {
    if (/^\d{4}-\d{2}-\d{2}$/v.test(text)) {
      return Temporal.PlainDate.from(text);
    }
    return schemaPattern(INSTANT).test(text) && staysInYears(text) ? Temporal.Instant.from(text) : null;
  } catch {
    return null;
  }
};

/**
 * A day or an instant, whichever the caller writes: what a filter by time takes, as `Bounds(Moment)`. In
 * code, a `Temporal.PlainDate` or a `Temporal.Instant`. Named `Moment`.
 */
export const Moment = named(
  Type.Refine(
    Type.Codec(
      Type.String({
        $id: 'Moment',
        description: 'A day, as YYYY-MM-DD, or an instant in RFC 3339 format.',
        examples: ['2026-01-31', '2026-01-31T15:04:05Z'],
      }),
    )
      // The rule below has admitted the text.
      .Decode((text) => readMoment(text) as Day | Timestamp)
      .Encode((moment) => moment.toString()),
    (text) => readMoment(String(text)) !== null,
    () => 'must be a day, as 2026-01-31, or an instant, as 2026-01-31T15:04:05Z',
  ),
);
/** A day or an instant in code: a `Temporal.PlainDate` or a `Temporal.Instant`. */
export type Moment = StaticDecode<typeof Moment>;

/** The order in which a source writes a day. */
export type DayOrder = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY/MM/DD';

const parseDay = (order: DayOrder, text: string): Temporal.PlainDate | undefined => {
  const written = /^(\d{1,4})([\-\/.])(\d{1,2})\2(\d{1,4})$/v.exec(text);
  const parts = written ? [written[1], written[3], written[4]] : [];
  const [year = '', month, day] = ['YYYY', 'MM', 'DD'].map((part) => parts[order.split('/').indexOf(part)]);
  try {
    return year.length === 4
      ? Temporal.PlainDate.from(
          { year: Number(year), month: Number(month), day: Number(day) },
          { overflow: 'reject' },
        )
      : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Reads a day, with `/`, `-` or `.` between: `readDay('DD/MM/YYYY')('21-03-1985')`. Midnight after it says
 * nothing.
 */
export const readDay =
  (order: DayOrder) =>
  (text: string): Temporal.PlainDate | undefined =>
    parseDay(order, text.trim().replace(/[ T]00:00(?::00(?:\.0+)?)?$/v, ''));

const CLOCK = /^(\S+?),?[ T]+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:\s*([ap])\.?\s*m\.?)?$/iv;

/**
 * The hour of a clock of 24 hours, or of 12 with its half of the day; `undefined` for one that no clock
 * shows.
 */
const toHour = (written: number, half: string | undefined): number | undefined => {
  if (half === undefined) {
    return written < 24 ? written : undefined;
  }
  return written >= 1 && written <= 12 ? (written % 12) + (half.toLowerCase() === 'p' ? 12 : 0) : undefined;
};

/**
 * Reads a day and its hour where they were written: `readTimestamp('DD/MM/YYYY',
 * 'America/Bogota')('21/03/2026 3:05 p. m.')`.
 */
export const readTimestamp =
  (order: DayOrder, timeZone: string) =>
  (text: string): Temporal.Instant | undefined => {
    const [, date = '', hours, minute, second = 0, half] = CLOCK.exec(text.trim()) ?? [];
    const day = parseDay(order, date);
    const hour = toHour(Number(hours), half);
    if (!day || hour === undefined || Number(minute) > 59 || Number(second) > 59) {
      return undefined;
    }
    const plainTime = { hour, minute: Number(minute), second: Number(second) };
    return day.toZonedDateTime({ timeZone, plainTime }).toInstant();
  };
