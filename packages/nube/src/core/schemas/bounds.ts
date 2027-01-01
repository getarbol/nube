/**
 * Ranges: what a filter says of a value that has an order, `{ gt, gte, lt, lte }`. A query string writes each
 * as a key of its own, `createdAt[gte]=2026-01-01`.
 */
import { Type } from 'typebox';
import type { TObject, TOptional, TSchema } from 'typebox';

import type { Day, Timestamp } from './dates';

/** The TypeBox type of `Bounds(edge)`: an object whose four bounds are optional. */
export type TBounds<Edge extends TSchema> = TObject<{
  gt: TOptional<Edge>;
  gte: TOptional<Edge>;
  lt: TOptional<Edge>;
  lte: TOptional<Edge>;
}>;

/**
 * A range as a handler receives it. It fits Drizzle's and Prisma's where objects as it is: `where: {
 * sizeBytes }`.
 */
export interface Bounds<Value> {
  /** Only what is above this value. */
  gt?: Value | undefined;
  /** Only what is this value or above it. */
  gte?: Value | undefined;
  /** Only what is below this value. */
  lt?: Value | undefined;
  /** Only what is this value or below it. */
  lte?: Value | undefined;
}

/**
 * The range a caller may ask of one field: `createdAt: t.Optional(Bounds(Day))`. It takes one bound on each
 * side.
 *
 * @example
 *   const input = ListQuery(NoteId, {
 *     createdAt: t.Optional(Bounds(Moment)),
 *     sizeBytes: t.Optional(Bounds(t.Integer({ minimum: 0 }))),
 *   });
 *
 * @see [docs/guides/schemas-and-validation.md](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md#ranges)
 */
export const Bounds = <Edge extends TSchema>(
  /** What each bound is: `Day`, `Timestamp`, `Moment` or a number. */
  edge: Edge,
): TBounds<Edge> => {
  const bound = (description: string) => Type.Optional(Type.With(edge, { description })) as TOptional<Edge>;
  return Type.Refine(
    Type.Object(
      {
        gt: bound('Only what is above this value.'),
        gte: bound('Only what is this value or above it.'),
        lt: bound('Only what is below this value.'),
        lte: bound('Only what is this value or below it.'),
      },
      { description: 'A range, with one bound on each side at most.', additionalProperties: false },
    ),
    ({ gt, gte, lt, lte }: Bounds<unknown>) =>
      (gt === undefined || gte === undefined) && (lt === undefined || lte === undefined),
    () => 'must take gt or gte, and lt or lte, not both',
  );
};

/** Which of two values comes first: below 0 for the first one, and 0 for the same. */
const compare = <Value extends number | Day | Timestamp>(one: Value, other: Value): number => {
  if (typeof one === 'number') {
    return one - Number(other);
  }
  return one instanceof Temporal.PlainDate
    ? Temporal.PlainDate.compare(one, other as Day)
    : Temporal.Instant.compare(one, other as Timestamp);
};

/** Whether a value held in memory is in the range a caller asked. Without a range, every value is. */
export const isInBounds = <Value extends number | Day | Timestamp>(
  /** The value: a number, a day or an instant. */
  value: Value,
  /** What the caller asked, of the same kind. A range of `Moment` goes through `instantBounds` first. */
  { gt, gte, lt, lte }: Bounds<Value> = {},
): boolean =>
  (gt === undefined || compare(value, gt) > 0) &&
  (gte === undefined || compare(value, gte) >= 0) &&
  (lt === undefined || compare(value, lt) < 0) &&
  (lte === undefined || compare(value, lte) <= 0);

/** The instant a day of a time zone begins, or the one it ends at when `after` is 1. An instant is itself. */
const toDayEdge = (moment: Day | Timestamp, timeZone: string, after = 0): Timestamp =>
  moment instanceof Temporal.PlainDate
    ? moment.add({ days: after }).toZonedDateTime(timeZone).toInstant()
    : moment;

/** The instants an upper bound that includes its value stops at: a day includes all of itself. */
const upTo = (moment: Day | Timestamp, timeZone: string): Bounds<Timestamp> =>
  moment instanceof Temporal.PlainDate ? { lt: toDayEdge(moment, timeZone, 1) } : { lte: moment };

/** The instants a lower bound that leaves its value out starts at: a day leaves out all of itself. */
const past = (moment: Day | Timestamp, timeZone: string): Bounds<Timestamp> =>
  moment instanceof Temporal.PlainDate ? { gte: toDayEdge(moment, timeZone, 1) } : { gt: moment };

/**
 * A range of days, or of days and instants, as the instants it covers: a day is whole, from its midnight in
 * the time zone to the next one. So `lte` the 31st includes the 31st, and `gt` the 31st starts on the 1st.
 *
 * @example
 *   const { gte, lt } = instantBounds({ gte: day, lte: day }, 'America/Bogota'); // All of that day in Bogotá.
 *
 * @see [docs/guides/schemas-and-validation.md](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md#ranges)
 */
export const instantBounds = (
  /** What the caller asked, or undefined for no range, which answers no bound. */
  bounds: Bounds<Day | Timestamp> | undefined,
  /** The IANA name of the time zone whose days they are, such as `America/Bogota`. */
  timeZone: string,
): Bounds<Timestamp> => {
  const { gt, gte, lt, lte } = bounds ?? {};
  return {
    ...(gt && past(gt, timeZone)),
    ...(gte && { gte: toDayEdge(gte, timeZone) }),
    ...(lt && { lt: toDayEdge(lt, timeZone) }),
    ...(lte && upTo(lte, timeZone)),
  };
};
