/**
 * The small checks every module shares: whether an untrusted value has fields, whether a name has the form its place
 * takes, and the refusal of a declaration that breaks a rule, a TypeError whose message names the rule.
 */

/**
 * What Nube's plugin writes into the bundle `vp build` makes of a project's Worker, and nothing else sets: the build made
 * every check of a declaration on this very application. Compare it in the `if` around a check, never through a function:
 * the bundler then drops the check from the Worker.
 */
export type BuiltWorker = { NUBE_APPLICATION_CHECKED?: boolean };
/**
 * The type of a mistake, whose name says what to write: nothing has it, so an editor underlines what was written and
 * shows the sentence. A text alone would not do: beside another text it is `never`, which says nothing.
 */
// oxlint-disable-next-line typescript/consistent-indexed-object-style -- the compiler would print the `Record`, not this name.
export type Mistake<Sentence extends string> = { readonly [S in Sentence]: never };
/**
 * Refuses a field that `T` does not know in an object a declaration infers, which would otherwise take any, and lists those
 * it knows: one by one, since of `keyof T` the compiler says just that.
 */
export type OnlyFieldsOf<T, Stated> = Stated extends object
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
 * A mistake in the project's code or configuration that only a call shows: an answer its output does not declare, a
 * binding that holds no secret, a credential a service refuses. A deployed Worker withholds the message of any other
 * error, since it may hold data; this one says what to correct in names of code alone, so it is logged. `logged` is the
 * message for a log when the whole one names a key of the data.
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
  return unknown.length ? `${owner} does not take ${unknown.join(', ')}. It takes ${known.join(', ')}.` : '';
};

/** Refuses a field `owner` does not know, so a misspelled one is never ignored. `hint` says where others go. */
export const refuseUnknownFields = (
  owner: string,
  stated: object,
  fields: Iterable<string>,
  hint = ''
): void => {
  const unknown = unknownFields(owner, stated, fields);
  refuse(unknown, `${unknown}${hint}`);
};

/** Whether an untrusted value is an object with fields: neither null nor an array. */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Whether a value is an HTTPS origin and nothing more: no path, not even a slash, no query and no credentials. */
export const isHttpsOrigin = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.startsWith('https:') &&
  URL.canParse(value) &&
  new URL(value).origin === value;

/** A `.` or `..` in a path, spelled either way: a URL resolves it to an address the caller did not write. */
const DOT_SEGMENT = /[/\\](?:\.|%2e){1,2}(?:[/\\?#]|$)/i;
/** Whether a path has a segment that leaves where it was written to go. `encodeURIComponent` lets `..` through as it is. */
export const hasDotSegment = (path: string): boolean => DOT_SEGMENT.test(path);

/** Lowercase words joined by single hyphens, the first one starting with a letter: `summarize-tasks`. */
const KEBAB_CASE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

/** Whether a name is kebab-case and of an admitted length, any by default. */
export const isKebabCase = (name: string, { min = 1, max = Infinity } = {}): boolean =>
  name.length >= min && name.length <= max && KEBAB_CASE.test(name);

/**
 * A tool name every host takes: MCP recommends up to 128 characters, and the OpenAI API, Gemini and the
 * Claude connector directory take 64. Letters, digits and underscores are the characters all of them share.
 */
const TOOL_NAME = /^[a-z][A-Za-z0-9_]{0,63}$/;

/** Whether a name is one every MCP host takes for a tool. */
export const isToolName = (name: string): boolean => TOOL_NAME.test(name);
