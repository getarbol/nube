/**
 * Loading a project's application: as one module, the file and the line a refusal or an exception names, the names its rules
 * compare, what its errors say to people, and the rules of an input the browser takes.
 */
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, expect, it, vi } from 'vite-plus/test';

import { defineErrors, t } from '../../src';
import type { OperationShape } from '../../src/core/application/manifest';
import { STANDARD_ERRORS } from '../../src/core/errors/standard';
import { inputRules, loadProject } from '../../src/tooling/contract';
import { messagesModule } from '../../src/tooling/messages';
import { namesModule } from '../../src/tooling/prepare/modules';

const directories: string[] = [];
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

/** A prepared project whose application is `files['.nube/app.ts']`. */
const project = (files: Record<string, string>) => {
  const directory = mkdtempSync(join(tmpdir(), 'nube-load-'));
  directories.push(directory);
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(directory, name)), { recursive: true });
    writeFileSync(join(directory, name), content);
  }
  const operations = [
    { operation: 'getNote', route: 'GET /v1/notes/{noteId}', file: 'routes/v1/notes/$noteId.get.ts' },
  ];
  return { directory, operations };
};

const SOURCE = join(import.meta.dirname, '../../src');

/** A project with one route: the lines of its file before the contract, and the fields of the contract besides the usual. */
const notes = (lines = '', fields = ''): Record<string, string> => ({
  'package.json': '{"type":"module","imports":{"#lib/*":"./lib/*.ts"}}',
  '.nube/app.ts': `import { nube, standardErrors } from ${JSON.stringify(join(SOURCE, 'index.ts'))};
import { bindRoute } from ${JSON.stringify(join(SOURCE, 'bind/index.ts'))};
import route from '../routes/v1/notes/$noteId.get';

const base = nube({
  name: 'notes', namespace: 'notes', title: 'Notes', version: '1', origin: 'https://notes.example.test',
  tokens: {}, errors: standardErrors,
});
export const app = base
  .mount(bindRoute(base, route, { method: 'GET', path: '/v1/notes/{noteId}', name: 'getNote' }))
  .build();
`,
  'lib/titles.ts': 'export const title = (text: string) => text.trim();\n',
  'routes/v1/notes/$noteId.get.ts': `import { defineHandler, t } from ${JSON.stringify(join(SOURCE, 'index.ts'))};
${lines}
export default defineHandler({
  description: 'Read a note.',
  permissions: ['notes:notes:read'],
  input: { noteId: t.String() },
  output: { title: t.String() },
  handler: () => ({ title: 'Groceries' }),${fields}
});
`,
});

/** What loading the project throws. */
const refusal = async (files: Record<string, string>): Promise<Error> => {
  const error = await loadProject(project(files)).catch((error_: unknown) => error_);
  expect(error).toBeInstanceOf(Error);
  return error as Error;
};

it('names the file of the operation a rule refuses', async () => {
  const app = `throw new TypeError('Operation "getNote": errors lists each code once.');`;
  const { message, stack } = await refusal({ '.nube/app.ts': app });
  expect(message).toBe('routes/v1/notes/$noteId.get.ts: Operation "getNote": errors lists each code once.');
  expect(stack).not.toContain('node_modules');
});

it('names the file whose own code throws, and keeps the original error for NUBE_DEBUG', async () => {
  const route = 'const settings: { limit?: () => number } = {};\nexport default settings.limit!();\n';
  const files = {
    '.nube/app.ts': "import route from '../routes/v1/notes/$noteId.get';\nexport const app = route;\n",
    'routes/v1/notes/$noteId.get.ts': route,
  };
  const error = await refusal(files);
  expect(error.message).toMatch(/^routes\/v1\/notes\/\$noteId\.get\.ts:\d+:\d+: .*is not a function$/);
  expect(error.stack).toContain('routes/v1/notes/$noteId.get.ts:');
  expect(error.stack).not.toContain('.nube/app.ts');
  expect(error).not.toHaveProperty('cause');
  vi.stubEnv('NUBE_DEBUG', '1');
  expect((await refusal(files)).cause).toBeInstanceOf(TypeError);
});

it('says nothing of a file it does not know', async () => {
  const { message } = await refusal({ '.nube/app.ts': `throw new TypeError('The namespace is reserved.');` });
  expect(message).toBe('The namespace is reserved.');
});

const ROUTE = 'routes/v1/notes/$noteId.get.ts';

it.each([
  [
    'a contract that is wrong',
    notes('', "\n  errors: ['NOTE_LOCKED'],"),
    /^routes\/v1\/notes\/\$noteId\.get\.ts: Operation "getNote": NOTE_LOCKED/,
  ],
  [
    'a module that throws',
    notes("throw new Error('No titles.');"),
    /^routes\/v1\/notes\/\$noteId\.get\.ts:\d+:\d+: No titles\.$/,
  ],
  ['a syntax error', notes('const title = ;'), `${ROUTE}:2:15: Unexpected token`],
  [
    'a JSON file that is broken',
    { ...notes("import '../../../lib/limits.json';"), 'lib/limits.json': '{ "title": }' },
    /^lib\/limits\.json: SyntaxError: .*JSON/,
  ],
  ['a file that does not exist', notes("import './missing';"), `${ROUTE}:2:8: Could not resolve './missing'`],
  [
    'a module that does not exist',
    notes("import '#lib/missing';"),
    `${ROUTE}:2:8: Could not resolve '#lib/missing'`,
  ],
  ['a package that is not installed', notes("import 'absent';"), `${ROUTE}:2:8: Could not resolve 'absent'`],
  [
    'a name that is not exported',
    notes("import { subtitle } from '#lib/titles';\nexport const late = () => String(subtitle);"),
    `${ROUTE}:2:10: "subtitle" is not exported by "lib/titles.ts".`,
  ],
])('says where %s is', async (_, files, said) => {
  const warn = vi.spyOn(console, 'warn');
  const { message } = await refusal(files);
  expect(message).toEqual(typeof said === 'string' ? said : expect.stringMatching(said));
  expect(warn).not.toHaveBeenCalled();
});

it('evaluates a project as one module, with its packages: of either kind, and of its workspace', async () => {
  const warn = vi.spyOn(console, 'warn');
  const lines = `import { title } from 'titles';
import { longest } from 'limits';
import { sample } from 'laboratory/contract';
import limit from '../../../lib/limit.json';
import '../../../lib/terms.md?raw';`;
  const prepared = project({
    ...notes(lines, '\n  title: title(sample.name).slice(limit.first, longest),'),
    'lib/terms.md': '# Terms\n',
    'lib/limit.json': '\uFEFF{ "first": 0 }',
    'node_modules/titles/package.json': '{"type":"module","exports":"./index.js"}',
    'node_modules/titles/index.js': 'export const title = (text) => text.trim();\n',
    'node_modules/limits/package.json': '{"main":"index.cjs"}',
    'node_modules/limits/index.cjs': 'exports.longest = 5;\n',
    'packages/laboratory/package.json': '{"type":"module","exports":{"./contract":"./contract.ts"}}',
    'packages/laboratory/contract.ts': "export const sample: { name: string } = { name: ' Bloods ' };\n",
  });
  symlinkSync('../packages/laboratory', join(prepared.directory, 'node_modules/laboratory'), 'dir');
  const { app, files } = await loadProject(prepared);
  expect(app.operations.getNote?.title).toBe('Blood');
  expect(files).toEqual(
    expect.arrayContaining([ROUTE, 'lib/terms.md'].map((file) => join(prepared.directory, file)))
  );
  expect(warn).not.toHaveBeenCalled();
});

it('gives each module the package it finds from its own file, as Node does', async () => {
  const warn = vi.spyOn(console, 'warn');
  const lines = `import { size } from 'sizes';
import { same, size as other, kind, own } from 'laboratory';`;
  const prepared = project({
    ...notes(lines, "\n  title: [size, other, kind, own, same(size)].join(' '),"),
    'node_modules/sizes/package.json': '{"type":"module","exports":"./index.js"}',
    'node_modules/sizes/index.js': "export const size = 'small';\n",
    'node_modules/kinds/package.json': '{"type":"module","exports":"./index.js"}',
    'node_modules/kinds/index.js':
      "export const kind = Symbol.for('kind').description;\nexport const seen = new Set();\n",
    'packages/laboratory/package.json': '{"type":"module","exports":"./index.ts"}',
    'packages/laboratory/index.ts': `import { basename } from 'path';
import { size } from 'sizes';
export { size };
export { kind } from 'kinds';
export { own } from 'crates';
export const same = (theirs: string) => String(basename(theirs) === size);
`,
    'packages/laboratory/node_modules/sizes/package.json': '{"type":"module","exports":"./index.js"}',
    'packages/laboratory/node_modules/sizes/index.js': "export const size = 'large';\n",
    'packages/laboratory/node_modules/crates/package.json': '{"main":"index.cjs"}',
    'packages/laboratory/node_modules/crates/index.cjs': "exports.own = 'crate';\n",
  });
  symlinkSync('../packages/laboratory', join(prepared.directory, 'node_modules/laboratory'), 'dir');
  const { app } = await loadProject(prepared);
  expect(app.operations.getNote?.title).toBe('small large kind crate false');
  expect(warn).not.toHaveBeenCalled();
});

it('evaluates module by module a project that throws as one, and says why', async () => {
  const warn = vi.spyOn(console, 'warn').mockReturnValue();
  const lines = `import { readFileSync } from 'node:fs';
const terms = readFileSync(new URL('terms.md', import.meta.url), 'utf-8');`;
  const prepared = project({
    ...notes(lines, '\n  title: terms,'),
    'routes/v1/notes/terms.md': 'Terms',
  });
  const { app, files } = await loadProject(prepared);
  expect(app.operations.getNote?.title).toBe('Terms');
  expect(files).toContain(join(prepared.directory, ROUTE));
  expect(warn).toHaveBeenCalledExactlyOnceWith(
    expect.stringMatching(/module by module, because as one it throws: ENOENT.*terms\.md/s)
  );
});

it('lists the operations a rule may name, and never a former address, whose rules read the own name', () => {
  const operations = { listNotes: {}, createNote: {}, createNoteByPut: { became: 'createNote' } };
  const listed = namesModule('production', operations as unknown as Record<string, OperationShape>);
  expect(listed).toContain(`
  interface NubeRegister {
    operations:
      | "listNotes"
      | "createNote";
  }
`);
  expect(namesModule('production', {})).toContain('    operations: never;\n');
});

it('says each standard error in English and Spanish, and an error of the project as it is worded there', () => {
  const { definitions } = defineErrors({
    NOTE_LOCKED: { status: 409, message: { en: 'The note is locked.', es: 'La nota está bloqueada.' } },
    NOTE_GONE: { status: 410, message: 'The note is gone.' },
  });
  const written = messagesModule(definitions);
  const messages = JSON.parse(/ = (\{.*\}) as const;\n$/.exec(written)?.[1] ?? '') as Record<string, object>;
  const { NOTE_LOCKED, NOTE_GONE, ...standard } = messages;
  expect({ NOTE_LOCKED, NOTE_GONE }).toEqual({
    NOTE_LOCKED: { en: 'The note is locked.', es: 'La nota está bloqueada.' },
    NOTE_GONE: { en: 'The note is gone.' },
  });
  expect(standard).toMatchObject({
    FORBIDDEN: {
      en: 'The token does not authorize this operation.',
      es: 'El token no autoriza esta operación.',
    },
  });
  expect(Object.values(standard).map((message) => Object.keys(message))).toEqual(
    Object.values(STANDARD_ERRORS).map(() => ['en', 'es'])
  );
});

it('gives the browser the rules of an input without the words about them', () => {
  const input = t.Object({
    title: t.String({ description: 'The title readers see.', examples: ['Groceries'], maxLength: 120 }),
    tags: t.Array(t.String({ title: 'Tag', pattern: '^[a-z]+$' }), { description: 'Its tags.' }),
    // The default is data, whose fields may have the name of a word about a schema.
    look: t.Object({ title: t.String() }, { default: { title: 'Untitled' } }),
  });
  expect(inputRules(input)).toStrictEqual({
    type: 'object',
    required: ['title', 'tags', 'look'],
    properties: {
      title: { type: 'string', maxLength: 120 },
      tags: { type: 'array', items: { type: 'string', pattern: '^[a-z]+$' } },
      look: {
        type: 'object',
        required: ['title'],
        properties: { title: { type: 'string' } },
        default: { title: 'Untitled' },
      },
    },
  });
});
