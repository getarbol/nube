import { afterAll, beforeAll, expect, it } from 'bun:test';
/**
 * What an editor shows of the names a project writes and calls, asked of TypeScript's own language server: a
 * type that is mapped or inferred on its way to a project can lose its comments, and every other check still
 * passes.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { generateContract } from '../../src/tooling/contract';
import type { PreparedProject } from '../../src/tooling/prepare';

const SOURCE = join(import.meta.dirname, '../../src');
const TSC = join(import.meta.dirname, '../../../../node_modules/.bin/tsc');
const ROUTE = 'routes/v1/notes/$noteId.patch.ts';
const PAGE = 'app/page.ts';
const FILES: Record<string, string> = {
  'tsconfig.json': JSON.stringify({
    compilerOptions: {
      strict: true,
      noEmit: true,
      target: 'esnext',
      module: 'esnext',
      moduleResolution: 'bundler',
      types: [],
      paths: {
        '@arbol-ai/nube': [join(SOURCE, 'index.ts')],
        '@arbol-ai/nube/bind': [join(SOURCE, 'bind/index.ts')],
        '@arbol-ai/nube/client': [join(SOURCE, 'client/index.ts')],
      },
    },
    include: ['app', 'routes', '.nube/*.ts'],
  }),
  [ROUTE]: `import { defineHandler, t } from '${SOURCE}/index.ts';

export default defineHandler({
  description: 'Rename a note.',
  permissions: ['notes:notes:write'],
  input: { noteId: t.String(), title: t.String(), look: t.Object({ color: t.String({ default: 'red' }) }) },
  output: { title: t.String() },
  handler: ({ auth, input }) => ({ title: auth.organizationId + input.title }),
});
`,
  '.nube/app.ts': `import { nube, standardErrors } from '${SOURCE}/index.ts';
import { bindRoute } from '${SOURCE}/bind/index.ts';
import updateNote from '../routes/v1/notes/$noteId.patch.ts';

const base = nube({
  name: 'notes', namespace: 'notes', title: 'Notes', version: '1', origin: 'https://notes.example.test',
  tokens: {}, errors: standardErrors,
});
export const app = base
  .mount(bindRoute(base, updateNote, { method: 'PATCH', path: '/v1/notes/{noteId}', name: 'updateNote' }))
  .build();
`,
  [PAGE]: `import type { Api } from '../.nube/client';

export const rename = (api: Api) => api.notes.update({ noteId: 'note_1', title: 'Milk', look: {} });
export const save = (api: Api) => api.notes.update.mutationOptions();
`,
};

let directory = '';
let server: ReturnType<typeof spawn> | undefined;
/** The answers awaited, by the id of their request. */
const awaited = new Map<number, (answer: unknown) => void>();

const send = (message: object) => {
  const body = JSON.stringify({ jsonrpc: '2.0', ...message });
  server?.stdin?.write(`Content-Length: ${new TextEncoder().encode(body).byteLength}\r\n\r\n${body}`);
};
const ask = async (method: string, params: object): Promise<unknown> => {
  const { promise, resolve } = Promise.withResolvers<unknown>();
  const id = awaited.size + 1;
  awaited.set(id, resolve);
  send({ id, method, params });
  return await promise;
};
/**
 * Reads each whole message of the server, and answers what it asks with nothing: it then works with its own
 * settings.
 */
const listen = () => {
  let received = '';
  // One character for each byte, which is what Content-Length counts.
  server?.stdout?.setEncoding('latin1').on('data', (chunk: string) => {
    received += chunk;
    for (;;) {
      const start = received.indexOf('\r\n\r\n') + 4;
      const end = start + Number(/Content-Length: (\d+)/v.exec(received.slice(0, start))?.[1]);
      if (start < 4 || received.length < end) {
        return;
      }
      const bytes = Uint8Array.from(received.slice(start, end), (character) => character.codePointAt(0) ?? 0);
      const { id, method, params, result } = JSON.parse(new TextDecoder().decode(bytes));
      received = received.slice(end);
      if (method === undefined) {
        awaited.get(id)?.(result);
      } else if (id !== undefined) {
        send({ id, result: params?.items?.map(() => null) ?? null });
      }
    }
  });
};

/** What the editor shows over the last letter of a text of a file. */
const hover = async (file: string, text: string): Promise<string> => {
  const code = FILES[file] ?? '';
  const before = code.slice(0, code.indexOf(text) + text.length - 1).split('\n');
  const answer = await ask('textDocument/hover', {
    textDocument: { uri: pathToFileURL(join(directory, file)).href },
    position: { line: before.length - 1, character: before.at(-1)?.length },
  });
  return (answer as { contents: { value: string } } | null)?.contents.value ?? '';
};

beforeAll(async () => {
  directory = mkdtempSync(join(tmpdir(), 'nube-editor-'));
  for (const [file, text] of Object.entries(FILES)) {
    mkdirSync(dirname(join(directory, file)), { recursive: true });
    writeFileSync(join(directory, file), text);
  }
  const operations = [{ operation: 'updateNote', route: 'PATCH /v1/notes/{noteId}', file: ROUTE }];
  await generateContract({
    directory,
    basePath: '/api',
    webApp: true,
    operations,
  } as unknown as PreparedProject);
  server = spawn(TSC, ['--lsp', '--stdio'], { cwd: directory, stdio: ['pipe', 'pipe', 'inherit'] });
  listen();
  await ask('initialize', {
    processId: process.pid,
    rootUri: pathToFileURL(directory).href,
    capabilities: { textDocument: { hover: { contentFormat: ['markdown'] } } },
  });
  send({ method: 'initialized', params: {} });
  for (const file of [ROUTE, PAGE]) {
    const uri = pathToFileURL(join(directory, file)).href;
    const textDocument = { uri, languageId: 'typescript', version: 1, text: FILES[file] };
    send({ method: 'textDocument/didOpen', params: { textDocument } });
  }
});
afterAll(() => {
  server?.stdin?.end();
  rmSync(directory, { recursive: true, force: true });
});

it('says what a contract takes and what its handler receives', async () => {
  expect(await hover(ROUTE, 'default defineHandler')).toContain('*@example*');
  expect(await hover(ROUTE, 'permissions')).toContain("The scopes the caller's token must grant");
  expect(await hover(ROUTE, '({ auth')).toContain("The caller's user and organization");
  expect(await hover(ROUTE, 'auth.organizationId')).toContain('scope every query by it');
});

it('says what a page calls, by names it can read', async () => {
  expect(await hover(PAGE, 'api.notes')).toContain('NotesClient\n');
  const update = await hover(PAGE, 'notes.update');
  expect(update).toMatch(/\(input: \{\s+noteId: string;\s+title: string;\s+look: \{\s+color\?: string/v);
  expect(update).toContain('Rename a note.');
  expect(update).toContain('`PATCH /api/v1/notes/{noteId}`, with `notes:notes:write`.');
  expect(update).toContain(ROUTE);
  expect(await hover(PAGE, 'update.mutationOptions')).toContain('For `useMutation`');
});
