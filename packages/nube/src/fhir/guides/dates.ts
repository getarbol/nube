/** What a guide asks of the dates of a period. FHIR takes any, even a year alone or one to come. */
import { admitsValue } from '../../core/schemas/typebox';
import type { GuideIssue } from '../../core/schemas/writer';
import { dateTime, instant } from '../fields';
import { refused } from './issues';
import { isObject } from './rules';
import type { PeriodRule, ProfileRules } from './rules';

/** The length of a date with its day, `2026-12-01`, which its hour comes after. */
const DAY = 10;
const hasHour = (date: string): boolean => date.length > DAY;

/**
 * Whether a date is not after another. Of two in one day, nobody can tell when only one has its hour, and the
 * Ministry of Health refuses them.
 */
const isInOrder = (first: string, second: string): boolean => {
  const [day, next] = [first.slice(0, DAY), second.slice(0, DAY)];
  if (hasHour(first) && hasHour(second)) {
    return Temporal.Instant.compare(first, second) <= 0;
  }
  return hasHour(first) === hasHour(second) ? day <= next : day < next;
};

/** The moment that a document says it was put together, or now when it says none that FHIR takes. */
export const parseTimestampOrNow = (timestamp: unknown): Temporal.Instant => {
  const said = String(timestamp);
  return admitsValue(instant, said) ? Temporal.Instant.from(said) : Temporal.Now.instant();
};

/** What a guide does not take of one date, as of a moment if there is one. */
const findDateIssues = (
  { days, past, years, timeZone = 'UTC' }: PeriodRule,
  date: string,
  path: string,
  now?: Temporal.Instant,
): GuideIssue[] => {
  if (date.length < DAY) {
    return days ? [refused(path, 'must have its day')] : [];
  }
  if (!now) {
    return [];
  }
  const local = now.toZonedDateTimeISO(timeZone);
  const oldest = years === undefined ? '' : String(local.toPlainDate().subtract({ years }));
  return [
    ...(past && !isInOrder(date, local.toString({ timeZoneName: 'never' }))
      ? [refused(path, 'must be in the past, and have its hour if it is of today')]
      : []),
    ...(date.slice(0, DAY) < oldest ? [refused(path, `must not be before ${oldest}`)] : []),
  ];
};

const findPeriodIssues = (
  rule: PeriodRule,
  period: unknown,
  path: string,
  now?: Temporal.Instant,
): GuideIssue[] => {
  const { start, end } = isObject(period) ? period : {};
  // What is no date for FHIR is told by the schema of the resource.
  const dates = Object.entries({ start, end }).flatMap(([name, date]) =>
    typeof date === 'string' && admitsValue(dateTime, date) ? [{ at: `${path}/${name}`, date }] : [],
  );
  const [first, last] = dates;
  const isBackwards =
    rule.past && first && last && last.date.length >= DAY && !isInOrder(first.date, last.date);
  return [
    ...dates.flatMap(({ at, date }) => findDateIssues(rule, date, at, now)),
    ...(isBackwards
      ? [refused(last.at, 'must not be before the start, and have its hour if that does')]
      : []),
  ];
};

/** Each value at some fields, and its place: one for each `event` of `event.period`. */
const listValues = (said: unknown, fields: readonly string[], path: string): [string, unknown][] => {
  if (Array.isArray(said)) {
    return said.flatMap((one, index) => listValues(one, fields, `${path}/${index}`));
  }
  const [field, ...rest] = fields;
  if (field === undefined) {
    return [[path, said]];
  }
  return isObject(said) ? listValues(said[field], rest, `${path}/${field}`) : [];
};

/** What a guide does not take of the periods of a resource, as of a moment if there is one. */
export const findResourceDateIssues = (
  { periods = {} }: ProfileRules,
  resource: unknown,
  at: string,
  now?: Temporal.Instant,
): GuideIssue[] =>
  Object.entries(periods).flatMap(([place, rule]) =>
    listValues(resource, place.split('.'), at).flatMap(([path, period]) =>
      findPeriodIssues(rule, period, path, now),
    ),
  );
