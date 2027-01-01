/**
 * What may be said of an error outside the code that threw it: its class, where it was thrown and a message
 * that names only code. Any other message may hold a record, so it is withheld.
 */
import { ProjectError } from '../internal/checks';
import { withoutCredentials } from './redaction';

/** The built-in error names. */
const BUILTIN_ERROR_NAMES: ReadonlySet<string> = new Set([
  'AbortError',
  'AggregateError',
  'DOMException',
  'Error',
  'EvalError',
  'RangeError',
  'ReferenceError',
  'SyntaxError',
  'TimeoutError',
  'TypeError',
  'URIError',
]);

/** What a log line may say about an error. */
export interface ErrorDescription {
  /** The name of its class, else `UnknownError`; `NonError` when the thrown value is not an `Error`. */
  name: string;
  /** The names of up to three errors in its `cause` chain, nearest first; absent without a cause. */
  causes?: string[];
  /** How many entries its `issues` array holds, or its direct cause's; absent when neither has one. */
  issueCount?: number;
  /** Line and column numbers of up to eight stack frames, without file names; absent when there are none. */
  locations?: {
    /** The line in the file that runs: the bundle in a deployed Worker, which its source map reads. */
    line: number;
    /** The column of that line, by which a source map finds the source in a bundle of few lines. */
    column: number;
  }[];
}

/**
 * A property of a thrown value, or undefined when it has none or reading it throws, so a getter or a Proxy
 * cannot break the handling of an error.
 */
const errorProperty = (value: unknown, key: string): unknown => {
  try {
    if (typeof value !== 'object' || value === null || !(key in value)) {
      return undefined;
    }
    const property: unknown = Reflect.get(value, key);
    return property;
  } catch {
    return undefined;
  }
};

/** The name of an error class, such as `ProviderError`: code, never what a record holds. */
const ERROR_CLASS = /^[A-Z][A-Za-z]{0,60}(?:Error|Exception)$/v;

/**
 * The error's name when it is built in, named as an error class is or among `known`, constant names of the
 * caller's own errors.
 */
export const safeErrorName = (error: unknown, known: readonly string[] = []): string => {
  const name = errorProperty(error, 'name');
  if (
    typeof name !== 'string' ||
    !(BUILTIN_ERROR_NAMES.has(name) || ERROR_CLASS.test(name) || known.includes(name))
  ) {
    return 'UnknownError';
  }
  return name;
};

/** An identifier or a property of one, as the engine's messages quote it. */
const CODE = String.raw`[\w$.]{1,80}`;
/**
 * The engine's messages that name only code: what was read, called or used too early, and where it was
 * missing.
 */
const ENGINE_MESSAGES = [
  String.raw`Cannot (?:read|set) properties of (?:undefined|null) \((?:reading|setting) '${CODE}'\)`,
  String.raw`Cannot destructure property '${CODE}' of '${CODE}' as it is (?:undefined|null)\.`,
  String.raw`Cannot access '${CODE}' before initialization`,
  String.raw`(?:\(intermediate value\)\.)?${CODE} is not (?:defined|a function|a constructor|iterable)`,
  String.raw`Assignment to constant variable\.`,
  String.raw`Maximum call stack size exceeded`,
  String.raw`Invalid time value`,
].map((message) => new RegExp(`^${message}$`, 'v'));

/**
 * The error's message when it names only code, as a `ProjectError`'s and the engine's own do; undefined for
 * any other.
 */
const codeMessage = (error: unknown): string | undefined => {
  if (error instanceof ProjectError) {
    return error.logged;
  }
  const message = errorProperty(error, 'message');
  const isBuiltin = BUILTIN_ERROR_NAMES.has(String(errorProperty(error, 'name')));
  if (typeof message !== 'string' || !isBuiltin || !ENGINE_MESSAGES.some((known) => known.test(message))) {
    return undefined;
  }
  return message;
};

/** The frames of a V8 stack below its heading, which holds the message and is skipped: up to `limit` of them. */
const stackFrames = (error: Error, limit: number): string[] => {
  const stack = errorProperty(error, 'stack');
  const message = errorProperty(error, 'message');
  if (typeof stack !== 'string') {
    return [];
  }
  // A class that sets its name after `super()` leaves the name of its parent in the heading.
  const [, heading = ''] = /^([\w$.]*(?:: )?)/v.exec(stack) ?? [];
  const headed = typeof message === 'string' && message ? `${heading}${message}` : heading;
  if (!stack.startsWith(`${headed}\n`)) {
    return [];
  }
  const frames = stack
    .slice(headed.length + 1, headed.length + 8001)
    .split('\n')
    .filter((frame) => /^ {4}at [^\n]+:\d+:\d+\)?$/v.test(frame));
  return frames.slice(0, limit);
};

/**
 * What an error and up to three of its causes say, without their credentials: what a project that logs its
 * error messages reads.
 */
const shownMessage = (error: unknown): string => {
  const said: string[] = [];
  const seen = new Set<unknown>();
  let current: unknown = error;
  while (current && !seen.has(current) && seen.size < 4) {
    seen.add(current);
    const message = typeof current === 'string' ? current : errorProperty(current, 'message');
    const text = typeof message === 'string' ? withoutCredentials(message) : 'no message';
    said.push(seen.size > 1 ? `${safeErrorName(current)}: ${text}` : text);
    current = errorProperty(current, 'cause');
  }
  return said.join(' | caused by ');
};

/**
 * An error to log in place of the one thrown: the same class and stack, and its message when it names nothing
 * but code or `showsMessage` says that the project logs them all. `context` says where it was caught, in
 * constant words.
 */
export const reportableError = (error: unknown, context: string, showsMessage = false): Error => {
  if (error === undefined) {
    return new Error(context);
  }
  const name = error instanceof Error ? safeErrorName(error) : 'NonError';
  const withheld = 'Its message is withheld, since it may hold data.';
  const message = codeMessage(error) ?? `${context}. ${showsMessage ? shownMessage(error) : withheld}`;
  const reported = new Error(message);
  const frames = error instanceof Error ? stackFrames(error, 20) : [];
  Object.defineProperty(reported, 'name', { value: name, enumerable: false });
  reported.stack = [`${name}: ${message}`, ...frames].join('\n');
  return reported;
};

/** Up to eight `line:column` pairs of the error's stack. */
const stackLocations = (error: Error): ErrorDescription['locations'] => {
  const locations = stackFrames(error, 8).map((frame) => {
    const [, line, column] = /:(\d+):(\d+)\)?$/v.exec(frame) ?? [];
    return { line: Number(line), column: Number(column) };
  });
  return locations.length > 0 ? locations : undefined;
};

/** The error's safe description: its name, up to three cause names, its issue count and stack locations. */
export const describeError = (
  /** What was caught. */
  error: unknown,
  /** Names of errors of yours that do not end in `Error`, which are safe to log: any other is `UnknownError`. */
  known: readonly string[] = [],
): ErrorDescription => {
  if (!(error instanceof Error)) {
    const nonError: ErrorDescription = { name: 'NonError' };
    return nonError;
  }
  const described: ErrorDescription = { name: safeErrorName(error, known) };
  const seen = new Set<unknown>([error]);
  const causes: string[] = [];
  let current = errorProperty(error, 'cause');
  while (current && !seen.has(current) && causes.length < 3) {
    seen.add(current);
    causes.push(safeErrorName(current, known));
    current = errorProperty(current, 'cause');
  }
  if (causes.length > 0) {
    described.causes = causes;
  }
  const issues = errorProperty(error, 'issues') ?? errorProperty(errorProperty(error, 'cause'), 'issues');
  if (Array.isArray(issues)) {
    described.issueCount = issues.length;
  }
  const locations = stackLocations(error);
  if (locations) {
    described.locations = locations;
  }
  return described;
};
