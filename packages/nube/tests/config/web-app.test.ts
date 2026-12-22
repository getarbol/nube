/**
 * What a web app's build adds to Vite's: one file for the framework, no `data:` its security policy refuses, and
 * a year of caching for exactly the files the build holds.
 */
import type { Plugin } from 'vite';
import { expect, it } from 'vite-plus/test';

import { hashedFiles, immutableRules, webAppPlugins } from '../../src/config/web-app';

/** What Nube's plugin adds to one environment of a build. */
const buildOf = (name: string, build: object = {}) => {
  const plugins = webAppPlugins([]).flat() as Plugin[];
  const plugin = plugins.find((candidate) => candidate.name === 'nube:web-app');
  const configure = plugin?.configEnvironment as unknown as (
    name: string,
    config: object
  ) => object | undefined;
  const configured = configure(name, { build });
  return configured as
    | { build: { assetsInlineLimit?: (file: string) => boolean | undefined; rolldownOptions?: object } }
    | undefined;
};

it('gives each file of the build its own rule, never one a missing file would match', () => {
  expect(immutableRules('/*\n  X-Frame-Options: DENY\n', ['assets/index-a1.js', 'assets/index-b2.css'])).toBe(
    [
      '',
      '/assets/index-a1.js',
      '  Cache-Control: public, max-age=31536000, immutable',
      '/assets/index-b2.css',
      '  Cache-Control: public, max-age=31536000, immutable',
      '',
    ].join('\n')
  );
  expect(immutableRules('', [])).toBe('');
});

it('stays within the rules Cloudflare reads and leaves a project the caching it states', () => {
  const files = Array.from({ length: 150 }, (_, index) => `assets/page-${index}.js`);
  const own =
    '# comment\n/*\n  X-Frame-Options: DENY\nhttps://preview.example.test/*\n  X-Robots-Tag: noindex\n';
  expect(immutableRules(own, files).match(/^\//gm)).toHaveLength(98);
  // Cloudflare joins the values of every rule that matches, so any caching a project states for them wins.
  for (const stated of [
    '/assets/*\n  Cache-Control: no-cache\n',
    '  /assets/*\n  cache-control: no-cache\n',
    '/*\n  X-Frame-Options: DENY\n  Cache-Control: no-cache\n',
    'https://notes.example.test/assets/*\n  Cache-Control: no-cache\n',
    '/:folder/:file\n  Cache-Control: no-cache\n',
  ]) {
    expect(immutableRules(stated, files)).toBe('');
  }
  for (const unrelated of [
    '/assets/*\n  Access-Control-Allow-Origin: *\n',
    '/robots.txt\n  Cache-Control: no-cache\n',
    '/fonts/*\n  Cache-Control: no-cache\n',
  ]) {
    expect(immutableRules(unrelated, files)).toContain('/assets/page-0.js');
  }
});

it('keeps the framework in a file of its own and inlines images alone', () => {
  const added = buildOf('client')?.build;
  expect(added?.rolldownOptions).toMatchObject({
    output: { codeSplitting: { groups: [{ name: 'framework', tags: ['$initial'] }] } },
  });
  expect(added?.assetsInlineLimit?.('/app/assets/dot.svg')).toBeUndefined();
  expect(added?.assetsInlineLimit?.('/app/assets/text.woff2')).toBe(false);
  // The Worker's build, and what a project states itself, stay as they are.
  expect(buildOf('web_app')).toBeUndefined();
  for (const splitting of [{ codeSplitting: false }, { manualChunks: {} }, { inlineDynamicImports: true }]) {
    const own = { assetsInlineLimit: 0, rolldownOptions: { output: splitting } };
    expect(buildOf('client', own)?.build).toEqual({});
    const older = { assetsInlineLimit: 0, rollupOptions: { output: splitting } };
    expect(buildOf('client', older)?.build).toEqual({});
  }
});

it('keeps for a year only the files named by their content, the largest first and no source map', () => {
  const bundle = {
    entry: { type: 'chunk', isEntry: true, fileName: 'assets/index-a1.js', code: 'x'.repeat(10) },
    page: { type: 'chunk', isEntry: false, fileName: 'assets/notes-b2.js', code: 'x'.repeat(20) },
    font: { type: 'asset', fileName: 'assets/text-c3.woff2', source: 'x'.repeat(30) },
    map: { type: 'asset', fileName: 'assets/index-a1.js.map', source: 'x'.repeat(99) },
    html: { type: 'asset', fileName: 'index.html', source: '<!doctype html>' },
  } as unknown as Parameters<typeof hashedFiles>[1];
  const hashed = 'assets/[name]-[hash].js';
  const names = {
    entryFileNames: hashed,
    chunkFileNames: hashed,
    assetFileNames: 'assets/[name]-[hash][extname]',
  };
  expect(hashedFiles(names, bundle)).toEqual([
    'assets/text-c3.woff2',
    'assets/notes-b2.js',
    'assets/index-a1.js',
  ]);
  // A name without a hash holds something else after the next deployment.
  expect(hashedFiles({ ...names, entryFileNames: 'assets/app.js' }, bundle)).not.toContain(
    'assets/index-a1.js'
  );
  expect(hashedFiles({ ...names, chunkFileNames: () => hashed }, bundle)).not.toContain('assets/notes-b2.js');
});
