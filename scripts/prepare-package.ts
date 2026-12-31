/**
 * Prepares the packages before they are built, as `bun run build` runs it: copies the canonical Agent Skill
 * into Nube with the documentation inside it, and the repository's LICENSE into each package. An agent then
 * reads the pages of the version it has installed, without a network.
 */
import { copyFileSync, cpSync, existsSync, globSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';

const SKILL = '.agents/skills/nube/';
const COPY = 'packages/nube/skills/nube';
const REPOSITORY = 'https://github.com/getarbol/nube/blob/main/';

/** Where the installed skill holds a file of the repository: `docs/` beside its own; undefined for any other. */
const installedPath = (path: string): string | undefined => {
  if (path.startsWith(SKILL)) {
    return path.slice(SKILL.length);
  }
  return path.startsWith('docs/') ? path : undefined;
};

/** The file of the repository a link in `file` leads to, or undefined for another site. */
const linkedFile = (file: string, target: string): string | undefined => {
  if (target.startsWith(REPOSITORY)) {
    return target.slice(REPOSITORY.length);
  }
  return /^[a-z]+:/v.test(target) ? undefined : posix.join(posix.dirname(file), target);
};

/**
 * The page `file` as the skill holds it: a link to a page it also holds is relative, and any other is to
 * GitHub.
 */
const installedPage = (file: string, page: string): string =>
  readFileSync(file, 'utf-8').replaceAll(/\]\(([^\)\s#]+)/gv, (link, target: string) => {
    const linked = linkedFile(file, target);
    if (linked === undefined) {
      return link;
    }
    if (!existsSync(linked)) {
      throw new Error(`${file} links to ${linked}, which does not exist.`);
    }
    const inside = installedPath(linked);
    return `](${inside ? posix.relative(posix.dirname(page), inside) : `${REPOSITORY}${linked}`}`;
  });

// Never edit the copies: edit .agents/skills, docs and LICENSE.
rmSync('packages/nube/skills', { recursive: true, force: true });
cpSync(SKILL, COPY, { recursive: true });
for (const file of globSync(['docs/**/*.md', `${SKILL}**/*.md`])) {
  const page = installedPath(file) ?? file;
  cpSync(file, posix.join(COPY, page));
  writeFileSync(posix.join(COPY, page), installedPage(file, page));
}
for (const name of ['nube', 'create-nube']) {
  copyFileSync('LICENSE', `packages/${name}/LICENSE`);
}
