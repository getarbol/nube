/** The apps a developer can run or check from a workspace root. Only declared member folders are searched. */
import { existsSync, globSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';

import { projectExecutor, workspaceGlobs } from './create';

/** Member directories that have a Nube configuration, relative to the workspace. */
const workspaceApps = (root: string): string[] => {
  const members = workspaceGlobs(root);
  const patterns = members.filter((glob) => !glob.startsWith('!')).map((glob) => `${glob}/nube.config.ts`);
  const exclude = members.filter((glob) => glob.startsWith('!')).map((glob) => `${glob.slice(1)}/**`);
  return globSync(patterns, { cwd: root, exclude: ['**/node_modules/**', '**/.git/**', ...exclude] })
    .map(dirname)
    .filter((folder) => existsSync(join(root, folder, 'package.json')))
    .toSorted();
};

/** A command argument as a person can paste it, also when a directory has spaces. */
const shellWord = (word: string) =>
  /^[a-zA-Z0-9_.\/\-]+$/v.test(word) ? word : `'${word.replaceAll("'", String.raw`'\''`)}'`;

/** A workspace refusal the CLI can render as text or as fields a coding agent can act on. */
export class WorkspaceError extends TypeError {
  readonly diagnostic: { code: string; apps: string[]; commands: string[][]; file?: string };

  constructor(message: string, diagnostic: WorkspaceError['diagnostic']) {
    super(message);
    this.name = 'WorkspaceError';
    this.diagnostic = diagnostic;
  }
}

/** Points a check at the actual configuration, keeping the requested mode and output format. */
export const checkDirectory = (root: string, flags: readonly string[]) => {
  if (existsSync(join(root, 'nube.config.ts'))) {
    return;
  }
  const apps = workspaceApps(root).map((app) => relative(process.cwd(), resolve(root, app)));
  if (apps.length === 0) {
    return;
  }
  const exec = projectExecutor(root);
  const commands = apps.map((app) => [...exec, 'nube', 'check', app, ...flags]);
  const choices = commands.map((command) => command.map(shellWord).join(' ')).join('\n  ');
  throw new WorkspaceError(`Choose an app to check:\n  ${choices}`, {
    code: 'APP_REQUIRED',
    apps,
    commands,
    ...(apps.length === 1 && apps[0] && { file: join(apps[0], 'nube.config.ts') }),
  });
};

/** Selects one app in a terminal; without a terminal the caller supplies its folder. */
const chooseApp = async (apps: string[], named?: string): Promise<string> => {
  const only = apps.length === 1 ? apps[0] : undefined;
  const choices = apps.join(', ');
  const terminal =
    !named && !only && apps.length > 0 && process.stdin.isTTY
      ? createInterface({ input: process.stdin, output: process.stderr })
      : undefined;
  try {
    const pick = named ?? only ?? (await terminal?.question(`Choose an app (${choices}): `))?.trim();
    const matches = apps.filter((app) => pick && (resolve(app) === resolve(pick) || basename(app) === pick));
    const [selected] = matches;
    if (matches.length === 1 && selected) {
      return selected;
    }
    throw new TypeError(
      choices ? `Use nube dev <app>. Available apps: ${choices}.` : 'No workspace app has a nube.config.ts.',
    );
  } finally {
    terminal?.close();
  }
};

/** Hands the foreground process and its flags to the installed Vite+ dev server. */
export const runDev = async (args: string[]) => {
  const named = args[0] && !args[0].startsWith('-') ? args.shift() : undefined;
  const apps = workspaceApps(process.cwd());
  const folder = await chooseApp(apps, named);
  process.chdir(folder);
  process.argv.splice(2, Infinity, 'dev', ...(args[0] === '--' ? args.slice(1) : args));
  await import(import.meta.resolve('vite-plus/bin'));
};
