import { afterAll, describe, it } from 'bun:test';
/**
 * The `nube` oxlint plugin: each rule run by oxlint's own rule tester, on synthetic sources.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { RuleTester } from 'oxlint/plugins-dev';

// @ts-expect-error The plugin is plain JavaScript, shipped as is.
import plugin from '../../config/oxlint-plugin.js';

RuleTester.describe = describe;
RuleTester.it = (title, checkRule) => it(title, checkRule);
const tester = new RuleTester();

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
  ].join('\n')
);
const route = join(root, 'routes/v1/notes/index.get.ts');

describe('the nube oxlint plugin', () => {
  tester.run('throw-error', plugin.rules['throw-error'], {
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

  tester.run('await-access', plugin.rules['await-access'], {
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

  tester.run('no-generic-name', plugin.rules['no-generic-name'], {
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
    ],
    invalid: [
      ...['data', 'newItem', 'processData', 'tempResult', 'RESULT', 'item2'].map((name) => ({
        code: `const ${name} = listNotes();`,
        errors: [{ messageId: 'generic' }],
      })),
      { code: 'function handle(note) {}', errors: [{ messageId: 'generic' }] },
      { code: 'notes.map((item) => item.title);', errors: [{ messageId: 'generic' }] },
      { code: 'const { id: value } = note;', errors: [{ messageId: 'generic' }] },
      { code: 'export const retry = 1;', filename: 'lib/utils.ts', errors: [{ messageId: 'genericFile' }] },
    ],
  });

  tester.run('cognitive-complexity', plugin.rules['cognitive-complexity'], {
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

  tester.run('no-generated-description', plugin.rules['no-generated-description'], {
    valid: ["defineHandler({ description: 'Returns one note of the caller organization.' });"],
    invalid: [
      {
        code: "defineHandler({ description: 'Write one sentence that tells callers what GET /v1/notes does.' });",
        errors: [{ messageId: 'generated', line: 1 }],
      },
    ],
  });

  tester.run('tenant-filter', plugin.rules['tenant-filter'], {
    valid: [
      {
        filename: route,
        code: 'db.select().from(notes).where(eq(notes.organizationId, auth.organizationId));',
      },
      {
        filename: route,
        code: 'db.query.notes.findMany({ where: { organizationId: auth.organizationId } });',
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
      {
        filename: route,
        code: 'db.select().from(countries);',
        settings: { nube: { tenantTables: ['countries'] } },
        errors: [{ messageId: 'unscoped' }],
      },
    ],
  });

  tester.run('tenant-input', plugin.rules['tenant-input'], {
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
        errors: [{ messageId: 'fromInput', column: 55 }],
      },
    ],
  });

  tester.run('no-fetch-redirect-error', plugin.rules['no-fetch-redirect-error'], {
    valid: ["fetch(url, { redirect: 'manual' });"],
    invalid: [{ code: "fetch(url, { redirect: 'error' });", errors: [{ messageId: 'redirectError' }] }],
  });
});
