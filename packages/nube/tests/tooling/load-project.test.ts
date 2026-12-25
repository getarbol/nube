/** Loading a project's application: the file a refusal or an exception names, and the rules of an input the browser takes. */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, expect, it, vi } from 'vite-plus/test';

import { t } from '../../src';
import { inputRules, loadProject } from '../../src/tooling/contract';

const directories: string[] = [];
afterEach(() => {
  vi.unstubAllEnvs();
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
  expect(error.message).toMatch(/^routes\/v1\/notes\/\$noteId\.get\.ts: .*is not a function$/);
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

it('gives the browser the rules of an input without the words about them', () => {
  const input = t.Object({
    title: t.String({ description: 'The title readers see.', examples: ['Groceries'], maxLength: 120 }),
    tags: t.Array(t.String({ title: 'Tag', pattern: '^[a-z]+$' }), { description: 'Its tags.' }),
  });
  expect(inputRules(input)).toStrictEqual({
    type: 'object',
    required: ['title', 'tags'],
    properties: {
      title: { type: 'string', maxLength: 120 },
      tags: { type: 'array', items: { type: 'string', pattern: '^[a-z]+$' } },
    },
  });
});
