/**
 * Deterministic module discovery: only ordinary source files inside the convention directories are read, and
 * the project's commands write through no folder linked from elsewhere.
 */
import { lstatSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

import { refuse } from '../../core/internal/checks';

/** The convention directories prepare discovers modules in; bindings and triggers stay in nube.config.ts. */
export const PROJECT_DIRECTORIES = [
  'routes',
  'mcp',
  'crons',
  'queues',
  'email',
  'workflows',
  'durable-objects',
  'entrypoints',
] as const;

/** A source module's physical location and its convention name, without mode and source suffixes. */
export interface ProjectFile {
  file: string;
  name: string;
}

/** A full recipient, `local@domain.tld`: what an email module is named after. */
const RECIPIENT = /^[^@\/]+@[^@\/]+\.[^@.\/]+$/v;
/** The convention directories whose module names have no dots, so `.dev` and `.prod` alone name a mode. */
const UNDOTTED = new Set(['middleware', 'crons', 'queues']);

/**
 * Whether a `.dev`, `.prod`, `.test` or `.spec` ending is the last label of an email module's recipient,
 * `help@example.dev`, rather than a mode or test suffix: only what precedes it is no recipient.
 */
const endsRecipient = (directory: string, name: string, rest: string): boolean =>
  directory === 'email' && RECIPIENT.test(name) && !RECIPIENT.test(rest);

/** Sort by code units so generated imports are identical on every locale and platform. */
export const compareNames = (a: string, b: string): number => {
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
};

/** The weekdays in the order Cloudflare numbers them, from 1. */
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

/**
 * Refuses a schedule Cloudflare would not take, and one that numbers its weekdays: 1 is Sunday there and
 * Monday in most crons, so `0 8 * * 1` would run a day early without a word.
 */
export const checkSchedule = (file: string, schedule: string): void => {
  const fields = schedule.trim().split(/\s+/v);
  refuse(
    fields.length !== 5 || fields.some((field) => !/^[\w*,\/#\-]+$/v.test(field)),
    `${file}: write a schedule as five cron fields in UTC, such as '0 8 * * *', not '${schedule}'.`,
  );
  // A step, `*/2`, and an occurrence in the month, `MON#1`, are numbers too, and no weekday.
  const named = (fields[4] ?? '').replaceAll(
    /(?<![\w#\/])[0-7]/gv,
    (day) => WEEKDAYS[Number(day) - 1] ?? 'SUN',
  );
  refuse(
    named !== fields[4],
    `${file}: name the weekday. Cloudflare counts from 1, Sunday, unlike most crons, so '${schedule}' is '${[...fields.slice(0, 4), named].join(' ')}'.`,
  );
};

/**
 * Refuses `folder`, or a folder of the project on the way to it, that is a symlink: what a command writes
 * below it would land wherever the link leads. The project's root itself may be reached through one.
 */
export const checkProjectFolder = (root: string, folder: string): void => {
  let current = root;
  for (const segment of relative(root, folder).split(sep).filter(Boolean)) {
    current = join(current, segment);
    if (lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new TypeError(`Project directory cannot be a symlink: ${relative(root, current)}`);
    }
  }
};

/** Whether discovery leaves a name out: hidden, or private with `_`, but for the two `_` names it knows. */
const isPrivate = (directory: string, name: string): boolean => {
  const known =
    (directory === 'routes' && name === '_middleware.ts') ||
    (directory === 'email' && name.startsWith('_default.'));
  return name.startsWith('.') || (name.startsWith('_') && !known);
};

/** Every source file of a folder and below it, refused when one is a symlink. */
const sourceFiles = (root: string, directory: string, folder: string): string[] => {
  const entries = readdirSync(folder, { withFileTypes: true }).filter(
    ({ name }) => !isPrivate(directory, name),
  );
  const files = entries.flatMap((entry) => {
    const file = join(folder, entry.name);
    if (entry.isSymbolicLink()) {
      throw new TypeError(`Project modules cannot be symlinks: ${relative(root, file)}`);
    }
    if (entry.isDirectory()) {
      return sourceFiles(root, directory, file);
    }
    return entry.isFile() && /\.(?:[cm]?ts|tsx|[cm]?js|jsx)$/v.test(entry.name) ? [file] : [];
  });
  return files;
};

/**
 * Refuses a module name no message, queue or mode would ever reach. `shown` is the file, as the project reads
 * it.
 */
const checkModuleName = (directory: string, name: string, shown: string): void => {
  const own = name.slice(name.lastIndexOf('/') + 1);
  // A message reaches the module named after its recipient, or `_default`: any other name never would.
  if (directory === 'email' && own !== '_default' && !RECIPIENT.test(own)) {
    throw new TypeError(
      `Name an email module after the recipient it handles, such as help@example.com, or _default: ${shown}`,
    );
  }
  // A dot left is a misspelled mode, such as `.development` or `.local`, which would join every mode.
  if (UNDOTTED.has(directory) && own.includes('.')) {
    throw new TypeError(`Name a module without dots but its mode suffix, .dev or .prod: ${shown}`);
  }
};

/** A name without its last label when that is one of `labels` and not the end of an email recipient. */
const splitLabel = (directory: string, name: string, labels: readonly string[]) => {
  const start = name.lastIndexOf('.');
  const label = name.slice(start + 1);
  const stem = name.slice(0, start);
  if (start === -1 || !labels.includes(label) || endsRecipient(directory, name, stem)) {
    return { stem: name, label: undefined };
  }
  return { stem, label };
};

/** The module a source file is in a mode, or undefined for a declaration, a test or another mode's module. */
const moduleOf = (root: string, directory: string, file: string, mode: string): ProjectFile | undefined => {
  const path = relative(resolve(root, directory), file).split(sep).join('/');
  const { stem: name, label: suffix } = splitLabel(directory, path.replace(/\.[^.]+$/v, ''), ['dev', 'prod']);
  // Declarations, tests and specs sit beside modules without being discovered.
  if (name.endsWith('.d') || splitLabel(directory, name, ['test', 'spec']).label) {
    return undefined;
  }
  checkModuleName(directory, name, relative(root, file));
  const servedIn = suffix === 'dev' ? 'development' : 'production';
  return suffix && mode !== servedIn ? undefined : { file, name };
};

/** A folder discovery reads, or undefined when the project has none; one linked from elsewhere is refused. */
export const conventionFolder = (root: string, directory: string): string | undefined => {
  const folder = resolve(root, directory);
  const found = lstatSync(folder, { throwIfNoEntry: false });
  if (found?.isSymbolicLink()) {
    throw new TypeError(`Project directory cannot be a symlink: ${directory}`);
  }
  return found ? folder : undefined;
};

/** Discover without following symlinks or importing user code into the build host. */
export const projectFiles = (root: string, directory: string, mode: string): ProjectFile[] => {
  const folder = conventionFolder(root, directory);
  if (!folder) {
    return [];
  }
  const files = sourceFiles(root, directory, folder)
    .map((file) => moduleOf(root, directory, file, mode))
    .filter((module) => module !== undefined)
    .toSorted((left, right) => compareNames(left.file, right.file));
  return files;
};

/** A file name's segments as a path has them: without `(groups)`, and without the `index` of its folder. */
const pathSegments = (name: string): string[] => {
  const segments = name.split('/').filter((segment) => !/^\([a-zA-Z0-9_\-]+\)$/v.test(segment));
  return segments.at(-1) === 'index' ? segments.slice(0, -1) : segments;
};

/** Whether a file of `routes/` belongs to the API, which lives below a version: `v1/tasks/index.get`. */
export const isVersioned = (name: string): boolean => /^v[1-9][0-9]*$/v.test(pathSegments(name)[0] ?? '');

/** A file name's segments as a path template has them: `$taskId` and `[taskId]` are `{taskId}`. */
const templateSegments = (name: string): string[] =>
  pathSegments(name).map((segment) => {
    const [, bracketed, dollar] =
      /^(?:\[([a-zA-Z][a-zA-Z0-9_]*)\]|\$([a-zA-Z][a-zA-Z0-9_]*))$/v.exec(segment) ?? [];
    const parameter = bracketed ?? dollar;
    if (parameter) {
      return `{${parameter}}`;
    }
    if (!/^[a-zA-Z0-9_\-]+$/v.test(segment)) {
      throw new TypeError(`Unsupported route segment: ${segment}. A parameter is $name or [name].`);
    }
    return segment;
  });

/** The path of an API route from its file's name: `v1/tasks/$taskId` is `/v1/tasks/{taskId}`. */
export const routePath = (name: string): string => {
  const parts = templateSegments(name);
  if (parts.length < 2 || !isVersioned(name)) {
    throw new TypeError(`An API route lives below routes/v1/ (or another version): ${name}`);
  }
  return `/${parts.join('/')}`;
};

/** The path of a plain route from its file's name: `webhooks/$provider` is `/webhooks/{provider}`. */
export const plainPath = (name: string): string => {
  const segments = templateSegments(name);
  if (segments[0]?.startsWith('{')) {
    throw new TypeError(
      `routes/${name}: a route outside a version starts with a fixed segment, such as routes/webhooks/$provider.post.ts. An API route lives below routes/v1/.`,
    );
  }
  return `/${segments.join('/')}`;
};

/** A route path's shape: `/v1/tasks/{taskId}` and `/v1/tasks/{id}` match the same paths. */
export const routeShape = (path: string): string => path.replaceAll(/\{[^\}]+\}/gv, '{}');

/** The name a module's class is exported under: `session-store.ts` exports `SessionStore`. */
export const exportedClass = (name: string): string =>
  name
    .split('-')
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join('');

/**
 * The binding `env` holds for a class the Worker exports: `durable-objects/day-schedule.ts` is `DAY_SCHEDULE`
 * and `workflows/process-lab-request.ts` is `PROCESS_LAB_REQUEST`.
 */
export const exportBinding = (name: string): string => name.replaceAll('-', '_').toUpperCase();
