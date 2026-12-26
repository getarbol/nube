/**
 * Characterization of `prepareProject`: the exact text of every module it writes for a minimal project and
 * for one that uses every convention, so that a change to how the modules are assembled shows up as a diff.
 */
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vite-plus/test';

import { prepareProject } from '../../src/tooling/prepare';
import type { ProjectOptions } from '../../src/tooling/prepare';

const ORIGIN = 'https://notes.example.test';
const made: string[] = [];
afterEach(() => {
  for (const directory of made.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

const project = (files: Record<string, string>): string => {
  const root = mkdtempSync(join(tmpdir(), 'nube-snapshot-'));
  made.push(root);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
};

const options = (production: Record<string, unknown> = {}): ProjectOptions => ({
  application: {
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1.0.0',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
  },
  worker: { http: { basePath: '/api', healthPath: '/health' }, webApp: false },
  env: { production, development: production },
});

/** Every module of `.nube/`, by its path, in name order. */
const modules = (root: string): Record<string, string> => {
  const output = join(root, '.nube');
  const names = readdirSync(output, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(output.length + 1))
    .toSorted();
  return Object.fromEntries(names.map((name) => [name, readFileSync(join(output, name), 'utf-8')]));
};

const handler = (extra = '') =>
  [
    "import { defineHandler, t } from '@arbol-ai/nube';",
    'export default defineHandler({',
    "  description: 'A note.',",
    extra,
    '  input: { noteId: t.String() },',
    '  output: t.Object({ noteId: t.String() }),',
    '  handler: ({ input }) => ({ noteId: input.noteId }),',
    '});',
    '',
  ].join('\n');

describe('prepareProject modules', () => {
  it('writes a minimal project', () => {
    const root = project({ 'routes/v1/notes/[noteId].get.ts': handler() });
    prepareProject(root, 'production', options());
    expect(modules(root)).toMatchSnapshot();
  });

  it('says where the handler goes when it comes before the contract', () => {
    const before =
      "import { defineHandler } from '@arbol-ai/nube';\nexport default defineHandler(async () => ({}), {});\n";
    const root = project({ 'routes/v1/notes/index.get.ts': before });
    expect(() => prepareProject(root, 'production', options())).toThrow(
      'routes/v1/notes/index.get.ts writes its handler before its contract. The handler is a field of the contract'
    );
  });

  it('says the line and the column of a syntax error', () => {
    const root = project({ 'routes/v1/notes/index.get.ts': '// Lists the notes.\nconst é = ;\n' });
    expect(() => prepareProject(root, 'production', options())).toThrow(
      'routes/v1/notes/index.get.ts:2:11: Unexpected token'
    );
  });

  it('writes a project that uses every convention', () => {
    const root = project({
      'errors.ts': 'export default {};\n',
      'verifier.ts': 'export default {};\n',
      'context.ts': 'export default () => ({});\n',
      'capture.ts': 'export default { send: async () => {} };\n',
      'meter.ts': "export default { features: ['lookups'], send: async () => {} };\n",
      'auth.ts': "export const Scope = { NOTES_READ: 'notes:notes:read' };\n",
      'features.ts': 'export const Feature = {};\n',
      'routes/v1/notes/[noteId].get.ts': handler("  mcp: { name: 'get_note' },"),
      'routes/v1/notes/index.post.ts': handler(),
      'routes/v1/_middleware.ts': 'export default async (context, next) => next();\n',
      'routes/v1/live.upgrade.ts': 'export default () => new Response(null);\n',
      'mcp/tools/summarize-notes.ts':
        "import { defineTool } from '@arbol-ai/nube';\nexport default defineTool({});\n",
      'mcp/instructions.md': 'Use the notes tools.\n',
      'routes/status.get.ts': 'export default () => new Response("ok");\n',
      'crons/daily.ts': "export const cron = '0 8 * * *';\nexport default async () => {};\n",
      'queues/reminders.ts':
        "export const consumer = { maxRetries: 5, deadLetterQueue: 'reminders-dead' };\nexport default async () => {};\n",
      'email/help@example.test.ts': 'export default async () => {};\n',
      'workflows/process-lab-request.ts': "export const cron = '0 8 * * *';\nexport default class {}\n",
      'durable-objects/session-store.ts': 'export default class {}\n',
      'entrypoints/lookup-directory.ts': 'export default class {}\n',
    });
    const production = {
      NUBE_TASKS: { type: 'durable-object', worker: 'notes', exportName: 'NubeTasks' },
      SESSIONS: { type: 'durable-object', worker: 'notes', exportName: 'SessionStore' },
    };
    const stated = options(production);
    const queues = { bound: { REMINDERS: 'reminders' }, named: (name: string) => `notes-staging-${name}` };
    const worker = { ...stated.worker, queues };
    const { generated, ...prepared } = prepareProject(root, 'development', { ...stated, worker });
    expect(modules(root)).toMatchSnapshot();
    expect([...generated].filter(([file, text]) => readFileSync(file, 'utf-8') !== text)).toEqual([]);
    const shown = JSON.parse(
      JSON.stringify({ ...prepared, files: prepared.files.length }).replaceAll(root, '<root>')
    );
    expect(shown).toMatchSnapshot();
  });
});
