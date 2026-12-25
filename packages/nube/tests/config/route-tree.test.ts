/** The pages' route tree, as `nube check` and `nube prepare` write it without a server or a build. */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, expect, it } from 'vite-plus/test';

import { writeRouteTree } from '../../src/config/web-app';

let root = '';
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'nube-pages-'));
  mkdirSync(join(root, 'app/routes'), { recursive: true });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

/** Writes a page of the app. */
const page = (name: string, text: string) => writeFileSync(join(root, 'app/routes', name), text);

it('lists every page in the route tree without a server or a build, and edits none', async () => {
  page(
    '__root.tsx',
    `import { createRootRoute } from '@tanstack/react-router';\nexport const Route = createRootRoute();\n`
  );
  const notes = `import { createFileRoute } from '@tanstack/react-router';\nexport const Route = createFileRoute('/wrong')({});\n`;
  page('notes.tsx', notes);
  await writeRouteTree(root);
  const tree = readFileSync(join(root, 'app/routeTree.gen.ts'), 'utf-8');
  expect(tree).toContain("from './routes/notes'");
  expect(tree).toContain("'/notes'");
  expect(readFileSync(join(root, 'app/routes/notes.tsx'), 'utf-8')).toBe(notes);
});
