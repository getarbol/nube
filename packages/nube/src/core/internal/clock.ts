/** The clock, and the dates that other services write. */

/** The time now, in milliseconds since 1970: how a deadline is kept and compared. */
export const nowMs = (): number => Temporal.Now.instant().epochMilliseconds;
/** An instant kept as milliseconds since 1970, as RFC 3339 text. */
export const instantText = (epochMs: number): string =>
  Temporal.Instant.fromEpochMilliseconds(epochMs).toString();
/** Reads the instant another service wrote; `undefined` for a text that is none. */
export const readInstant = (text: string): Temporal.Instant | undefined => {
  try {
    return Temporal.Instant.from(text);
  } catch {
    return undefined;
  }
};
/** Whether a text is a day of the calendar, as `YYYY-MM-DD`. */
export const isDay = (text: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/u.test(text) && readInstant(`${text}T00:00:00Z`) !== undefined;
