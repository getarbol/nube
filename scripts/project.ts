/** What the scripts do in a project: run its commands, read its JSON and give it Nube from an archive. */
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Runs a command whose words a person reads as it goes, and fails when it does. */
export const runCommand = (
  cwd: string,
  command: string,
  args: readonly string[],
  env = process.env,
): void => {
  execFileSync(command, args, { cwd, env, stdio: 'inherit' });
};

/** Runs a command that may fail, and answers its status and what it printed. */
export const tryCommand = (cwd: string, command: string, args: readonly string[], env = process.env) =>
  spawnSync(command, args, { cwd, env, encoding: 'utf-8' });

/** What a JSON file holds. */
export const readJson = (...path: string[]) => JSON.parse(readFileSync(join(...path), 'utf-8'));

/** Takes Nube from an archive: a workspace develops with it, and an app depends on it. */
export const installArchive = (folder: string, archive: string): void => {
  const manifest = readJson(folder, 'package.json');
  const field = manifest.workspaces ? 'devDependencies' : 'dependencies';
  manifest[field]['@arbol-ai/nube'] = `file:${archive}`;
  writeFileSync(join(folder, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
};
