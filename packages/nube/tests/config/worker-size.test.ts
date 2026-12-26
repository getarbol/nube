/** What a build says of the large packages its Worker loads as it starts. */
import { expect, it } from 'vite-plus/test';

import { largePackages, sizeNotice } from '../../src/config/worker-size';
import type { BuiltFile } from '../../src/config/worker-size';

const module = (path: string, kilobytes: number) => ({ [path]: { renderedLength: kilobytes * 1000 } });
const files: BuiltFile[] = [
  {
    type: 'chunk',
    fileName: 'index.js',
    isEntry: true,
    imports: ['shared.js', 'cloudflare:workers'],
    modules: {
      ...module('/app/lib/patients.ts', 300),
      ...module('/app/node_modules/pdf-lib/es/index.js', 90),
      ...module('/app/node_modules/pdf-lib/es/core.js', 60),
      ...module('/app/node_modules/typebox/build/index.mjs', 260),
      ...module('/app/node_modules/.bun/rou3@1/node_modules/rou3/dist/index.mjs', 15),
    },
  },
  {
    type: 'chunk',
    fileName: 'shared.js',
    imports: ['index.js'],
    modules: module('/app/node_modules/.bun/a@1/node_modules/@workos-inc/node/lib/index.js', 220.4),
  },
  { type: 'chunk', fileName: 'mcp.js', modules: module('/app/node_modules/zod/index.js', 500) },
  { type: 'asset', fileName: 'logo.svg' },
];

it('names the large packages of the files the entry imports, the largest first', () => {
  expect(largePackages(files)).toStrictEqual([
    ['@workos-inc/node', 220],
    ['pdf-lib', 150],
  ]);
});

it('says how to load one later, and nothing when there is none', () => {
  expect(sizeNotice(files)).toMatch(/@workos-inc\/node \(220 kB\), pdf-lib \(150 kB\).*await import\(\)/u);
  expect(sizeNotice(files.slice(2))).toBeUndefined();
});
