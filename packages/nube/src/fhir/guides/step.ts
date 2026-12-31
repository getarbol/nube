/**
 * What writing something gives: the thing as written, and a note of each part that is missing or has no
 * place.
 */

/** Something of the resource that did not go as it was said, and where. */
export type Note = readonly [
  /** `changed` is left out too, and without it the resource means another thing. */
  what: 'missing' | 'leftOut' | 'changed',
  path: string,
];
/** Something as it was written, with its notes. */
export interface Step<Said = unknown> {
  readonly said: Said;
  readonly notes: readonly Note[];
}

/** Notes, when something is so. */
export const when = (isSo: unknown, ...notes: readonly Note[]): readonly Note[] => (isSo ? notes : []);
/** The places of one kind of note. */
export const pathsOf = (notes: readonly Note[], what: Note[0]): string[] =>
  notes.flatMap(([kind, path]) => (kind === what ? [path] : []));
