/** How a provider's entry says what a token's claims must be, and which of them is why it refuses one. */
import type { Claims } from '../core/identity/principal';

/**
 * What a token must say, by the name a log gives each: the first that does not hold is why it is refused.
 * `Expected` is what the request expects of it.
 */
export type ClaimChecks<Expected> = readonly (readonly [
  name: Lowercase<string>,
  holds: (claims: Claims, expected: Expected) => boolean,
])[];

/** The first of a token's checks that does not hold, or undefined when all do. */
export const findWrongClaim = <Expected>(
  checks: ClaimChecks<Expected>,
  claims: Claims,
  expected: Expected,
): Lowercase<string> | undefined => checks.find(([, holds]) => !holds(claims, expected))?.[0];

/** Whether a value is an id as a provider writes it. */
export const isId = (pattern: RegExp, value: unknown): value is string =>
  typeof value === 'string' && pattern.test(value);

/** Whether an `aud`, one or a list, names a resource this request may reach. */
export const namesResource = (aud: unknown, audience: readonly unknown[]): boolean =>
  [aud].flat().some((resource) => typeof resource === 'string' && audience.includes(resource));
