/**
 * The small checks every module shares: whether an untrusted value has fields, whether a name has the form
 * its place takes, and the refusal of a declaration that breaks a rule, a TypeError whose message names the
 * rule.
 */

/**
 * Set only in the Worker that `vp build` makes, whose application is already checked. Compare it in the `if`
 * around a check, never through a function, so the bundler drops the check.
 */
export type BuiltWorker = { NUBE_APPLICATION_CHECKED?: boolean };
/**
 * The type of a mistake, whose name says what to write: an editor underlines the mistake and shows the
 * sentence.
 */
// eslint-disable-next-line typescript/consistent-indexed-object-style -- the compiler would print the `Record`, not this name.
export type Mistake<Sentence extends string> = { readonly [S in Sentence]: never };
/**
 * Refuses a field that `T` does not know in an object a declaration infers, which would otherwise take any,
 * and lists those it knows: one by one, since of `keyof T` the compiler says just that.
 */
export type OnlyKnownFields<T, Stated> = Stated extends object
  ? Readonly<
      Record<
        Exclude<keyof Stated, keyof T>,
        { readonly 'no such field, only': { [K in keyof T]-?: K }[keyof T] }
      >
    >
  : unknown;

/** Throws the rule's TypeError when it is broken. */
export const refuse = (broken: unknown, message: string): void => {
  if (broken) {
    throw new TypeError(message);
  }
};

/**
 * A mistake in the project's code or configuration that only a call shows. Its message is logged, so it names
 * code and no data; `logged` takes its place there when it names a key of the data.
 */
export class ProjectError extends TypeError {
  override readonly name: string = 'ProjectError';
  readonly #logged: string;
  constructor(message: string, options: { logged?: string; cause?: unknown } = {}) {
    super(message, options);
    this.#logged = options.logged ?? message;
  }
  /** What a deployed Worker logs of it. */
  get logged(): string {
    return this.#logged;
  }
}

/**
 * What an error of Nube's own adds to its description in a log: constant words, statuses and names of
 * declared fields, never a value.
 */
export const logged = Symbol('nube.logged');

/** Throws the mistake a call shows, when it shows it. */
export const refuseMistake = (shown: unknown, message: string): void => {
  if (shown) {
    throw new ProjectError(message);
  }
};

/** Says which fields of an object `owner` does not take, and nothing when it takes them all. */
export const unknownFields = (owner: string, stated: object, fields: Iterable<string>): string => {
  const known = [...fields];
  const unknown = Object.keys(stated).filter((field) => !known.includes(field));
  return unknown.length > 0
    ? `${owner} does not take ${unknown.join(', ')}. It takes ${known.join(', ')}.`
    : '';
};

/** Refuses a field `owner` does not know, so a misspelled one is never ignored. `hint` says where others go. */
export const refuseUnknownFields = (
  owner: string,
  stated: object,
  fields: Iterable<string>,
  hint = '',
): void => {
  const unknown = unknownFields(owner, stated, fields);
  refuse(unknown, `${unknown}${hint}`);
};

/** Whether an untrusted value is an object with fields: neither null nor an array. */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Whether an object is plain, as JSON and `{}` make them, and no instance of a class. */
export const isPlain = (held: object): boolean => {
  const parent: unknown = Object.getPrototypeOf(held);
  return parent === null || Object.getPrototypeOf(parent) === null;
};

/** What an untrusted value lists, and nothing when it is no list. */
export const readList = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);

/**
 * Whether a value is an HTTPS origin and nothing more: no path, not even a slash, no query and no
 * credentials.
 */
export const isHttpsOrigin = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.startsWith('https:') &&
  URL.canParse(value) &&
  new URL(value).origin === value;

/** A `.` or `..` in a path, spelled either way: a URL resolves it to an address the caller did not write. */
const DOT_SEGMENT = /[\/\\](?:\.|%2e){1,2}(?:[\/\\?#]|$)/iv;
/**
 * Whether a path has a segment that leaves where it was written to go. `encodeURIComponent` lets `..` through
 * as it is.
 */
export const hasDotSegment = (path: string): boolean => DOT_SEGMENT.test(path);

/** Lowercase words joined by single hyphens, the first one starting with a letter: `summarize-tasks`. */
const KEBAB_CASE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/v;

/** Whether a name is kebab-case and of an admitted length, any by default. */
export const isKebabCase = (name: string, { min = 1, max = Infinity } = {}): boolean =>
  name.length >= min && name.length <= max && KEBAB_CASE.test(name);

/**
 * A tool name every host takes: MCP recommends up to 128 characters, and the OpenAI API, Gemini and the
 * Claude connector directory take 64. Letters, digits and underscores are the characters all of them share.
 */
const TOOL_NAME = /^[a-z][A-Za-z0-9_]{0,63}$/v;

/** Whether a name is one every MCP host takes for a tool. */
export const isToolName = (name: string): boolean => TOOL_NAME.test(name);
