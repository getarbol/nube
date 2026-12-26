/**
 * The development token `vp dev` accepts from localhost: a random value in `.dev.vars`, which Git ignores and only
 * its owner reads. A new project gets one, and so does a clone of one, the first time its server starts.
 */
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The file Cloudflare's plugin reads local secrets from, before any `.env`. */
const SECRETS = '.dev.vars';
/** The files it reads them from when there is no `.dev.vars`. */
const ENVIRONMENT_FILES = ['.env', '.env.local', '.env.development', '.env.development.local'];
/** What a web app sends under `vp dev` alone. */
const WEB_APP = { file: '.env.development.local', variable: 'VITE_DEVELOPMENT_TOKEN' };

/** The value a file of variables gives a name, or undefined. */
const variableIn = (root: string, file: string, name: string): string | undefined => {
  const path = join(root, file);
  const lines = existsSync(path) ? readFileSync(path, 'utf-8').split('\n') : [];
  const line = lines.find((text) => text.replace(/^export /, '').startsWith(`${name}=`));
  return line
    ?.slice(line.indexOf('=') + 1)
    .trim()
    .replaceAll(/^["']|["']$/g, '');
};

/** Adds a variable at the end of a file only its owner reads. */
const addVariable = (root: string, file: string, line: string): void => {
  const path = join(root, file);
  const text = existsSync(path) ? readFileSync(path, 'utf-8') : '';
  const separator = text && !text.endsWith('\n') ? '\n' : '';
  appendFileSync(path, `${separator}${line}\n`, { mode: 0o600 });
};

/** What a project states for a variable on this machine: in the environment, or in the files Cloudflare's plugin reads. */
export const localVariable = (root: string, name: string): string | undefined =>
  process.env[name] ??
  [SECRETS, ...ENVIRONMENT_FILES].map((file) => variableIn(root, file, name)).find(Boolean);

/**
 * Gives a project its development token when nothing states one, and its web app the same one. Answers the files it
 * wrote. A project that keeps its secrets in `.env` is left alone: a new `.dev.vars` would hide them.
 */
export const ensureDevelopmentToken = (root: string, binding: string, webApp: boolean): string[] => {
  const written: string[] = [];
  const stated = localVariable(root, binding);
  const readsEnvironment =
    !existsSync(join(root, SECRETS)) && ENVIRONMENT_FILES.some((file) => existsSync(join(root, file)));
  if (!stated && readsEnvironment) {
    return written;
  }
  const token = stated ?? randomBytes(32).toString('hex');
  if (!stated) {
    addVariable(root, SECRETS, `${binding}=${token}`);
    written.push(SECRETS);
  }
  if (webApp && !variableIn(root, WEB_APP.file, WEB_APP.variable)) {
    addVariable(root, WEB_APP.file, `${WEB_APP.variable}=${token}`);
    written.push(WEB_APP.file);
  }
  return written;
};
