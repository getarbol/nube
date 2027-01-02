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
const toAnchor = (heading: string) =>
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
/** The names some files export with a keyword, each with the file that declares it. */
const findExports = (files: typeof sources, keyword: string, isType: boolean) =>
  files.flatMap(({ file, code }) =>
    [...code.matchAll(new RegExp(`^export (?:${keyword}) (\\w+)`, 'gmv'))].map(([, name = '']) => {
      const module = file.replaceAll(/^packages\/nube\/|\.tsx?$/gv, '');
      return [name, { module, isType }] as const;
    }),
  );
/** The file that declares each name these export. A schema and its type share one: the schema is both. */
const mapDeclarations = (files: typeof sources) =>
  new Map([...findExports(files, 'type|interface', true), ...findExports(files, 'const|function', false)]);
const declared = mapDeclarations(sources);

/**
 * An example as a module: it imports what it takes from the package, as the reader's own file does. Of two
 * with one name, it is the one of the file it documents.
 */
const toModule = (example: string, file: string): string => {
  const nearby = mapDeclarations(sources.filter((source) => source.file === file));
  const text = example.replaceAll(/^```\w*$/gmv, '').trim();
  const own = new Set([...text.matchAll(/\b(?:const|function) (\w+)/gv)].map(([, name]) => name));
  const imported = new Set(
    text
      // A name after one dot is a field of another; after three it is spread.
      .match(/(?<![\w'$]|(?<!\.\.)\.)\w+(?![\w:'])/gv)
      ?.filter((name) => declared.has(name) && !ambient.has(name) && !own.has(name)),
  );
  const imports = [...imported].map((name) => {
    const { module, isType } = nearby.get(name) ?? declared.get(name) ?? {};
    return `import ${isType ? 'type ' : ''}{ ${name} } from '../../../${module}';`;
  });
  return `${[...imports, text].join('\n')}\nexport {};\n`;
};

/** Whether the repository has a page, with a heading of that anchor when the link has one. */
const isPage = (page: string, anchor: string): boolean =>
  existsSync(page) &&
  (!anchor ||
    (readFileSync(page, 'utf-8').match(/^#+ .*$/gmv) ?? []).some((heading) => toAnchor(heading) === anchor));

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
  writeFileSync(`${FOLDER}/${basename(file).split('.')[0]}-${index + 1}.ts`, toModule(example, file));
}
