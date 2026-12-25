/**
 * The settings a provider's function reads from the environment of the Worker, as in `workosAuth((env) => ({ … }))`. Only a
 * call has them, so the type check reads their fields where a project writes them, and a call reads them again.
 */
import { refuseMistake, unknownFields } from './checks';
import type { Secret } from './secrets';

/** A setting that holds no others: a secret, a number, a list. */
type Plain = Secret | number | boolean | readonly unknown[];

/**
 * Refuses a setting `T` does not declare, at any depth. The compiler lets an object that a function returns have more
 * fields than its type, so a misspelled one would read as one left out.
 */
export type OnlySettingsOf<T, Stated> = {
  [Name in keyof Stated]: Name extends keyof T
    ? NonNullable<T[Name]> extends Plain
      ? unknown
      : OnlySettingsOf<NonNullable<T[Name]>, Stated[Name]>
    : 'no setting has this name';
};

/** Refuses a setting `owner` does not take, for the settings no type check read. */
export const refuseUnknownSettings = (
  owner: string,
  stated: object | undefined,
  known: readonly string[]
): void => {
  const unknown = unknownFields(owner, stated ?? {}, known);
  refuseMistake(unknown, unknown);
};
