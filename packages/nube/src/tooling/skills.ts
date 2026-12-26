/**
 * The Nube skill where coding agents look for it: `.agents/skills/nube`, and a link in `.claude/skills/nube` for the
 * one that reads only there.
 */
import { existsSync, lstatSync, mkdirSync, readlinkSync, symlinkSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import { checkProjectFolder } from './prepare/files';

/** The installed skill, from the project's root. */
const INSTALLED = 'node_modules/@arbol-ai/nube/skills/nube';
/** The folders coding agents read a project's skills from: the shared one, then Claude Code's. */
const HARNESSES = ['.agents', '.claude'] as const;

/**
 * Links the installed Nube skill into each agent's skills folder of the project at `directory`, and answers the
 * links it created, relative to the project.
 */
export const linkAgentSkills = (directory: string): string[] => {
  const root = resolve(directory);
  const planned = HARNESSES.flatMap((harness) => {
    const folder = join(root, harness, 'skills');
    checkProjectFolder(root, dirname(folder));
    if (
      harness !== '.agents' &&
      lstatSync(folder, { throwIfNoEntry: false })?.isSymbolicLink() &&
      resolve(dirname(folder), readlinkSync(folder)) === join(root, '.agents/skills')
    ) {
      return [];
    }
    const link = join(folder, 'nube');
    const target = relative(folder, join(root, INSTALLED));
    return [{ folder, link, target }];
  });
  for (const { folder, link, target } of planned) {
    checkProjectFolder(root, folder);
    const present = lstatSync(link, { throwIfNoEntry: false });
    if (present && !(present.isSymbolicLink() && readlinkSync(link) === target)) {
      throw new TypeError(`${relative(root, link)} exists and is not the Nube skill link; move it first.`);
    }
  }
  const created: string[] = [];
  for (const { folder, link, target } of planned) {
    if (!existsSync(link) && !lstatSync(link, { throwIfNoEntry: false })) {
      mkdirSync(folder, { recursive: true });
      symlinkSync(target, link, 'dir');
      created.push(relative(root, link));
    }
  }
  return created;
};
