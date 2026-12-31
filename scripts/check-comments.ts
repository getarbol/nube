/**
 * Checks what the doc comments of Nube tell an editor. Each `@example` becomes a file of
 * `packages/nube/tests/types`, which the type check that follows compiles, so an example breaks with the API
 * it shows; `examples.ts` there has the names of the project an example is part of. Each `@see` leads to a
 * page of this repository, and to a heading it has.
 */
import { existsSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';

const FOLDER = 'packages/nube/tests/types/.examples';
const PAGE = /@see \[[^\]]+\]\(https:\/\/github\.com\/getarbol\/nube\/blob\/main\/([^\)#]+)#?([^\)]*)\)/gv;
const EXAMPLE = /@example\n([\s\S]*?)(?=\n@see|$)/gv;

/** The anchor GitHub gives a heading. */
const anchorOf = (heading: string) =>
  heading
    .replace(/^#+ /v, '')
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}\s_\-]/gv, '')
    .replaceAll(' ', '-');

const sources = globSync('packages/nube/src/**/*.{ts,tsx}').map((file) => ({
  file,
  code: readFileSync(file, 'utf-8'),
}));
/**
 * The names that an example has without an import: those of its project and those of the runtime, such as
 * `Error`.
 */
const ambient = new Set([
  ...Object.getOwnPropertyNames(globalThis),
  ...[
    ...readFileSync('packages/nube/tests/types/examples.ts', 'utf-8').matchAll(
      /^ *(?:var|const|function) (\w+)/gmv,
    ),
  ].map(([, name]) => name),
]);
/** The file that declares each name the package exports. */
const declared = new Map(
  sources.flatMap(({ file, code }) =>
    [...code.matchAll(/^export (?:const|function) (\w+)/gmv)].map(
      ([, name = '']) => [name, file.replaceAll(/^packages\/nube\/|\.tsx?$/gv, '')] as const,
    ),
  ),
);

/** An example as a module: it imports what it takes from the package, as the reader's own file does. */
const moduleOf = (example: string): string => {
  const text = example.replaceAll(/^```\w*$/gmv, '').trim();
  const own = new Set([...text.matchAll(/\b(?:const|function) (\w+)/gv)].map(([, name]) => name));
  const imported = new Set(
    text
      .match(/(?<![.\w'$])\w+(?![\w:'])/gv)
      ?.filter((name) => declared.has(name) && !ambient.has(name) && !own.has(name)),
  );
  const imports = [...imported].map((name) => `import { ${name} } from '../../../${declared.get(name)}';`);
  return `${[...imports, text].join('\n')}\nexport {};\n`;
};

/** Whether the repository has a page, with a heading of that anchor when the link has one. */
const isPage = (page: string, anchor: string): boolean =>
  existsSync(page) &&
  (!anchor ||
    (readFileSync(page, 'utf-8').match(/^#+ .*$/gmv) ?? []).some((heading) => anchorOf(heading) === anchor));

const comments = sources.flatMap(({ file, code }) =>
  [...code.matchAll(/^ *\/\*\*\n(?: *\*(?!\/).*\n)+/gmv)].map(([comment]) => ({
    file,
    text: comment.replaceAll(/^ *(?:\/\*\*|\* ?)/gmv, '').trim(),
  })),
);
const lost = comments.flatMap(({ file, text }) =>
  [...text.matchAll(PAGE)]
    .filter(([, page = '', anchor = '']) => !isPage(page, anchor))
    .map(([link]) => `${file}: ${link} leads nowhere.`),
);
if (lost.length > 0) {
  throw new Error(lost.join('\n'));
}

rmSync(FOLDER, { recursive: true, force: true });
mkdirSync(FOLDER, { recursive: true });
const examples = comments.flatMap(({ file, text }) =>
  [...text.matchAll(EXAMPLE)].map(([, example = '']) => ({ file, example })),
);
for (const [index, { file, example }] of examples.entries()) {
  writeFileSync(`${FOLDER}/${basename(file).split('.')[0]}-${index + 1}.ts`, moduleOf(example));
}
