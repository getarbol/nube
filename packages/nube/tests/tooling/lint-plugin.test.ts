/** The Nube lint rules, checked against synthetic projects by Bun's native linter. */
import { afterAll, describe, expect, it } from 'bun:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import plugin from '../../config/lint-plugin.js';

/** A project with a tenant table, `notes`, and a table without one, `countries`. */
const root = mkdtempSync(join(tmpdir(), 'nube-lint-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
mkdirSync(join(root, 'database'));
writeFileSync(join(root, 'package.json'), '{}');
writeFileSync(
  join(root, 'database/schema.ts'),
  [
    "export const notes = pgTable('notes', { id: text(), organizationId: text() });",
    "export const countries = pgTable('countries', { code: text() });",
    '',
  ].join('\n'),
);
const route = join(root, 'routes/v1/notes/index.get.ts');

interface ExpectedDiagnostic {
  messageId: string;
  data?: Record<string, number>;
  line?: number;
  column?: number;
}

interface Sample {
  code: string;
  filename?: string;
  settings?: object;
  options?: unknown[];
  errors?: ExpectedDiagnostic[];
}

interface LintDiagnostic {
  code: string;
  message: string;
  labels: { span: { line: number; column: number } }[];
}

/** A case can ask for the message ID alone, or also require each value interpolated into it. */
const matchesMessage = (template: string, argumentsByName: ExpectedDiagnostic['data']): RegExp => {
  const parts = template.split(/\{\{\s*(\w+)\s*\}\}/v);
  const pattern = parts.map((part, index) => {
    if (index % 2 === 0) {
      return RegExp.escape(part);
    }
    return argumentsByName?.[part] === undefined ? '.+?' : RegExp.escape(String(argumentsByName[part]));
  });
  return new RegExp(`^${pattern.join('')}$`, 'v');
};

const checkSample = (rule: string, sample: Sample) => {
  const filename = sample.filename ?? 'note.ts';
  const expected = sample.errors ?? [];
  writeFileSync(
    join(root, 'rules.json'),
    JSON.stringify({
      plugins: [],
      categories: { correctness: 'off' },
      jsPlugins: [fileURLToPath(new URL('../../config/lint-plugin.js', import.meta.url))],
      settings: sample.settings,
      rules: { [`nube/${rule}`]: ['error', ...(sample.options ?? [])] },
    }),
  );
  const lint = spawnSync(
    process.execPath,
    ['lint', '--no-script', '-c', 'rules.json', '--stdin', '--stdin-filename', filename, '-f', 'json'],
    { cwd: root, input: sample.code, encoding: 'utf-8' },
  );
  expect(lint.status, lint.stderr).toBe(expected.length > 0 ? 1 : 0);
  const { diagnostics } = JSON.parse(lint.stdout) as { diagnostics: LintDiagnostic[] };
  expect(diagnostics).toHaveLength(expected.length);
  for (const [index, { messageId, data, ...position }] of expected.entries()) {
    const diagnostic = diagnostics[index];
    const template = plugin.rules[rule]?.meta.messages[messageId];
    assert.ok(diagnostic && template);
    expect(diagnostic.code).toBe(`nube(${rule})`);
    expect(diagnostic.message).toMatch(matchesMessage(template, data));
    expect(diagnostic.labels[0]?.span).toMatchObject(position);
  }
};

const checkCases = (rule: string, cases: { valid: (Sample | string)[]; invalid: Sample[] }) =>
  describe(rule, () => {
    for (const entry of [...cases.valid, ...cases.invalid]) {
      const sample = typeof entry === 'string' ? { code: entry } : entry;
      it(sample.code, () => checkSample(rule, sample));
    }
  });

describe('the Nube lint plugin', () => {
  checkCases('throw-error', {
    valid: [
      'defineHandler({ handler: ({ errors }) => { if (!found) throw errors.NOTE_NOT_FOUND(); } });',
      // A callback inside the handler is its own function, and an unrelated errors is not the context's.
      'defineHandler({ handler: ({ errors }) => { notes.forEach(() => { errors.X(); }); } });',
      'function check() { errors.X(); }',
      'defineHandler({ handler: ({ errors }) => { errors.push(1); } });',
    ],
    invalid: [
      {
        code: 'defineHandler({ handler: async ({ errors, input }) => { if (!input) errors.NOTE_NOT_FOUND(); } });',
        errors: [{ messageId: 'throwError' }],
      },
      {
        code: 'defineTool({ handler: ({ errors }) => { return errors.NOTE_NOT_FOUND(); } });',
        errors: [{ messageId: 'throwError' }],
      },
    ],
  });

  checkCases('await-access', {
    valid: [
      "async () => { if (!(await access.check('edit', 'note', id))) { throw errors.FORBIDDEN(); } };",
      "async () => { const allowed = access.check('edit', 'note', id); await save(); return await allowed; };",
      "async () => { await Promise.all(ids.map((id) => access.unregister('note', id))); };",
      "async () => { await Promise.all([access.register('note', id), access.grant('note', id, grant)]); };",
      "async () => { await (isNew ? access.register('note', id) : access.revoke('note', id, holder)); };",
      "async () => isOwner || access.check('edit', 'note', id);",
      "() => { background.waitUntil(access.unregister('note', id)); };",
      // Another object's method, and another method of an access.
      "() => { notes.register('note', id); access.log('note'); };",
    ],
    invalid: [
      "if (!access.check('edit', 'note', id)) { throw errors.FORBIDDEN(); }",
      "if (isShared && !context.access.check('edit', 'note', id)) { throw errors.FORBIDDEN(); }",
      "if (isShared || access.check('edit', 'note', id)) { save(); }",
      "const label = access.check('edit', 'note', id) ? 'Edit' : 'Read';",
      "const isDenied = access.check('edit', 'note', id) === false;",
      "access.register('note', id);",
      "void access.grant('note', id, { user, role });",
      "isLeaving && access.revoke('note', id, { user });",
    ].map((code) => ({ code, errors: [{ messageId: 'unawaited' }] })),
  });

  checkCases('no-generic-name', {
    valid: [
      'const noteItems = listNotes(); const handleBooking = () => {};',
      // The name a field already has, one of a pair, and what a type documents.
      'const { data } = useQuery(); for (const [key, value] of Object.entries(note)) {}',
      { code: 'type Read = (value: string) => void;', filename: 'note.ts' },
      // Nothing more is known of a guard's argument, or of a type parameter's.
      { code: 'function isNote(value: unknown) {} function wrap<T>(value: T) {}', filename: 'note.ts' },
      // A field of the API's own vocabulary is not a declared name.
      "const note = { object: 'note', data: [] };",
      "import { data } from './notes.js';",
      // What stands in for the platform's own function has its name.
      { code: 'const fetch = async () => new Response();', filename: 'fetch.test.ts' },
    ],
    invalid: [
      ...['data', 'newItem', 'processData', 'fetchData', 'tempResult', 'RESULT', 'item2'].map((name) => ({
        code: `const ${name} = listNotes();`,
        errors: [{ messageId: 'generic' }],
      })),
      { code: 'function handle(note) {}', errors: [{ messageId: 'generic' }] },
      { code: 'notes.map((item) => item.title);', errors: [{ messageId: 'generic' }] },
      { code: 'const { id: value } = note;', errors: [{ messageId: 'generic' }] },
      { code: 'export const retry = 1;', filename: 'lib/utils.ts', errors: [{ messageId: 'genericFile' }] },
    ],
  });

  checkCases('cognitive-complexity', {
    valid: [
      // A flat list of checks reads one line at a time: six points, however many branches it has.
      {
        code: `function check(note) { ${"if (!note.title) { return 'title'; } ".repeat(6)} }`,
        options: [{ max: 6 }],
      },
      // `??` and `?.` cost nothing, one run of an operator costs one, and a function inside is its own.
      {
        code: 'const title = (note) => { const find = () => { if (note) { if (note.id) {} } }; return note?.title ?? (note && note.id && find()); };',
        options: [{ max: 3 }],
      },
    ],
    invalid: [
      // if 1, for 2, if 3, else 1, and one mixed condition of two runs.
      {
        code: [
          'function publish(notes, actor) {',
          '  if (actor) {',
          '    for (const note of notes) {',
          '      if (note.draft && actor.id || actor.admin) {} else {}',
          '    }',
          '  }',
          '}',
        ].join('\n'),
        options: [{ max: 8 }],
        errors: [{ messageId: 'tooComplex', data: { total: 9, max: 8, line: 4 } }],
      },
    ],
  });

  checkCases('no-generated-description', {
    valid: ["defineHandler({ description: 'Returns one note of the caller organization.' });"],
    invalid: [
      {
        code: "defineHandler({ description: 'Write one sentence that tells callers what GET /v1/notes does.' });",
        errors: [{ messageId: 'generated', line: 1 }],
      },
    ],
  });

  checkCases('tenant-filter', {
    valid: [
      {
        filename: route,
        code: 'db.select().from(notes).where(eq(notes.organizationId, auth.organizationId));',
      },
      {
        filename: route,
        code: 'db.query.notes.findMany({ where: { organizationId: auth.organizationId } });',
      },
      {
        filename: route,
        code: 'db.query.notes.findMany({ ...page, where: { ...page.where, organizationId: auth.organizationId } });',
      },
      { filename: route, code: 'db.select().from(countries);' },
      // A join can filter through the other table; a person reviews it.
      { filename: route, code: 'db.select().from(notes).innerJoin(members, on);' },
      // The preset can name the tenant tables itself.
      { filename: route, code: 'db.select().from(notes);', settings: { nube: { tenantTables: [] } } },
    ],
    invalid: [
      { filename: route, code: 'db.select().from(notes);', errors: [{ messageId: 'unscoped' }] },
      {
        filename: route,
        code: 'db.update(notes).set({ title }).where(eq(notes.id, input.noteId));',
        errors: [{ messageId: 'unscoped' }],
      },
      {
        filename: route,
        code: 'db.query.notes.findFirst({ where: { id } });',
        errors: [{ messageId: 'unscoped' }],
      },
      // A page holds ids, and no organization.
      { filename: route, code: 'db.query.notes.findMany({ ...page });', errors: [{ messageId: 'unscoped' }] },
      {
        filename: route,
        code: 'db.query.notes.findMany({ ...page, where: { ...page.where } });',
        errors: [{ messageId: 'unscoped' }],
      },
      {
        filename: route,
        code: 'db.select().from(countries);',
        settings: { nube: { tenantTables: ['countries'] } },
        errors: [{ messageId: 'unscoped' }],
      },
    ],
  });

  checkCases('tenant-input', {
    valid: [
      {
        filename: route,
        code: 'db.select().from(notes).where(eq(notes.organizationId, auth.organizationId));',
      },
    ],
    invalid: [
      {
        filename: route,
        code: 'db.select().from(notes).where(eq(notes.organizationId, input.organizationId));',
        errors: [{ messageId: 'fromInput', column: 56 }],
      },
    ],
  });

  checkCases('no-legacy-syntax', {
    valid: [
      'const counter = { notes: 1, count() { return this.notes; }, get total() { return this.notes; } };',
      'class Counter { #notes = 1; protected name = "a"; count() { return this.#notes; } }',
      'const countNotes = function* () { yield 1; };',
      'const { promise, resolve } = Promise.withResolvers();',
      'for (const [name, note] of Object.entries(notes)) { print(name, note); }',
      "const STATUS = { open: 'open' } as const;",
    ],
    invalid: [
      { code: 'const count = function () { return 1; };', errors: [{ messageId: 'functionExpression' }] },
      { code: 'Counter.prototype.count = count;', errors: [{ messageId: 'prototype' }] },
      {
        code: 'const wait = new Promise((resolve) => { listen(resolve); });',
        errors: [{ messageId: 'promiseConstructor' }],
      },
      { code: 'for (const name in notes) { print(name); }', errors: [{ messageId: 'forIn' }] },
      { code: "enum Status { Open = 'open' }", errors: [{ messageId: 'enum' }] },
      { code: 'export = notes;', errors: [{ messageId: 'exportAssignment' }] },
      { code: 'class Counter { private notes = 1; }', errors: [{ messageId: 'accessibility' }] },
      { code: 'class Counter { public count() { return 1; } }', errors: [{ messageId: 'accessibility' }] },
      {
        code: 'class Counter { constructor(private notes: number) {} }',
        errors: [{ messageId: 'accessibility' }],
      },
    ],
  });

  checkCases('no-legacy-api', {
    valid: [
      'const now = Temporal.Now.instant();',
      'const text = bytes.toBase64();',
      "const bytes = Uint8Array.fromBase64(text, { alphabet: 'base64url' });",
      'const written = note.Date;',
      // How a library that asks for a `Date` gets one.
      'send(new Date(instant.epochMilliseconds));',
    ],
    invalid: [
      { code: 'const now = new Date();', errors: [{ messageId: 'date' }] },
      { code: 'const now = Date.now();', errors: [{ messageId: 'dateMethod' }] },
      { code: "const bytes = Buffer.from(text, 'base64');", errors: [{ messageId: 'buffer' }] },
      { code: 'const text = btoa(note);', errors: [{ messageId: 'encodeBase64' }] },
      { code: 'const note = atob(text);', errors: [{ messageId: 'decodeBase64' }] },
    ],
  });

  checkCases('no-unknown-cast', {
    valid: ['const note = body as Note;', 'const body = text as unknown;'],
    invalid: [{ code: 'const note = body as unknown as Note;', errors: [{ messageId: 'unknownCast' }] }],
  });

  checkCases('no-fetch-redirect-error', {
    valid: ["fetch(url, { redirect: 'manual' });"],
    invalid: [{ code: "fetch(url, { redirect: 'error' });", errors: [{ messageId: 'redirectError' }] }],
  });
});
