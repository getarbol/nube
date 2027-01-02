/**
 * Prepares the packages before they are built, as `bun run build` runs it: copies the canonical Agent Skill
 * into Nube with the documentation inside it, what every insurer shares of `examples/payer` into its
 * template, and the repository's LICENSE into each package. An agent then reads the pages of the version it
 * has installed, without a network.
 */
import {
  copyFileSync,
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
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

/** The files of `examples/payer` that are the same in every insurer, by the layer of the starter they go in. */
const SHARED_BY_INSURERS = {
  payer: ['routes/v1/affiliations/lookup.get.ts', 'tests/integration.test.ts', 'tests/support/service.ts'],
  authorizations: ['routes/v1/authorizations/index.get.ts'],
};

/** A file of the example as every insurer has it: what it sends goes to a website, and not to a function. */
const adaptExampleFile = (file: string): string => {
  const adapted = readFileSync(`examples/payer/${file}`, 'utf-8')
    .replace("import * as network from '#lib/invented-portal';\n", '')
    .replace("spyOn(network, 'askPortal')", "spyOn(globalThis, 'fetch')");
  if (/network|invented-portal/v.test(adapted)) {
    throw new Error(`examples/payer/${file} says more of its invented portal than this script takes out.`);
  }
  return adapted;
};

// Never edit the copies: edit .agents/skills, docs, examples/payer and LICENSE.
rmSync('packages/nube/skills', { recursive: true, force: true });
cpSync(SKILL, COPY, { recursive: true });
for (const file of globSync(['docs/**/*.md', `${SKILL}**/*.md`])) {
  const page = installedPath(file) ?? file;
  cpSync(file, posix.join(COPY, page));
  writeFileSync(posix.join(COPY, page), installedPage(file, page));
}
for (const [layer, files] of Object.entries(SHARED_BY_INSURERS)) {
  for (const file of files) {
    const copy = `packages/nube/templates/${layer}/${file}.template`;
    mkdirSync(posix.dirname(copy), { recursive: true });
    writeFileSync(copy, adaptExampleFile(file));
  }
}
for (const name of ['nube', 'create-nube']) {
  copyFileSync('LICENSE', `packages/${name}/LICENSE`);
}
