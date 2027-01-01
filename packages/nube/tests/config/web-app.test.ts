import { describe, expect, it } from 'bun:test';

/**
 * What a web app's build adds to Vite's: few files for the first page, no `data:` its security policy
 * refuses, and a year of caching for exactly the files the build holds.
 */
import type { Plugin } from 'vite';

import {
  admitInlineScripts,
  hashedFiles,
  immutableRules,
  scopesOnly,
  webAppPlugins,
} from '../../src/config/web-app';

/** What Nube's plugin adds to one environment of a build. */
const configureBuild = (name: string, build: object = {}) => {
  const plugins = webAppPlugins([]).flat() as Plugin[];
  const plugin = plugins.find((candidate) => candidate.name === 'nube:web-app');
  const configure = plugin?.configEnvironment as unknown as (
    name: string,
    config: object,
  ) => object | undefined;
  const configured = configure(name, { build });
  return configured as
    | { build: { assetsInlineLimit?: (file: string) => boolean | undefined; rolldownOptions?: object } }
    | undefined;
};

it('gives a page the scopes of auth.ts, without who enters nor what only that used', () => {
  const text = [
    "import { defineAuth, defineScopes } from '@arbol-ai/nube';",
    "import { workosAuth } from '@arbol-ai/nube/workos';",
    "const ISSUER = 'https://login.example.test';",
    'const settings = { issuer: ISSUER };',
    "const SERVICE = 'notes';",
    "export const Scope = defineScopes(SERVICE, { notes: ['read'] });",
    'export default defineAuth(',
    '  workosAuth(() => settings)',
    ');',
    'export const LAST = SERVICE;',
  ].join('\n');
  const kept = scopesOnly(text).split('\n');
  // Each line that stays is where it was, as its source map says.
  expect(kept.map((line) => line.trim())).toEqual([
    "import { defineAuth, defineScopes } from '@arbol-ai/nube';",
    '',
    '',
    '',
    "const SERVICE = 'notes';",
    "export const Scope = defineScopes(SERVICE, { notes: ['read'] });",
    '',
    '',
    '',
    'export const LAST = SERVICE;',
  ]);
  const alone = "import './setup';\nexport const Scope = {};\n";
  expect(scopesOnly(alone)).toBe(alone);
  expect(scopesOnly(`${alone}export { default } from '@acme/identity';`).trimEnd()).toBe(alone.trimEnd());
});

it('leaves out what only who enters used, though a path, a text or a comment says its name', () => {
  const text = [
    "import { defineAuth, defineScopes } from '@arbol-ai/nube';",
    "import { workosAuth } from '@arbol-ai/nube/workos';",
    '/** The scopes that workos grants. */',
    "export const Scope = defineScopes('workos', { notes: ['read'] });",
    "export const LABEL = 'workos';",
    'const workos = workosAuth(() => ({}));',
    'export default defineAuth({ ...workos });',
  ].join('\n');
  expect(scopesOnly(text).trimEnd().split('\n')).toEqual([
    "import { defineAuth, defineScopes } from '@arbol-ai/nube';",
    ' '.repeat(51),
    '/** The scopes that workos grants. */',
    "export const Scope = defineScopes('workos', { notes: ['read'] });",
    "export const LABEL = 'workos';",
  ]);
});

it('gives each file of the build its own rule, never one a missing file would match', () => {
  expect(immutableRules('/*\n  X-Frame-Options: DENY\n', ['assets/index-a1.js', 'assets/index-b2.css'])).toBe(
    [
      '',
      '/assets/index-a1.js',
      '  Cache-Control: public, max-age=31536000, immutable',
      '/assets/index-b2.css',
      '  Cache-Control: public, max-age=31536000, immutable',
      '',
    ].join('\n'),
  );
  expect(immutableRules('', [])).toBe('');
});

it('stays within the rules Cloudflare reads and leaves a project the caching it states', () => {
  const files = Array.from({ length: 150 }, (_, index) => `assets/page-${index}.js`);
  const own =
    '# comment\n/*\n  X-Frame-Options: DENY\nhttps://preview.example.test/*\n  X-Robots-Tag: noindex\n';
  expect(immutableRules(own, files).match(/^\//gmv)).toHaveLength(98);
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

it('refuses to keep every file under /assets/, where index.html answers for a file a version does not have', () => {
  const keeps = (own: string) => () => immutableRules(own, ['assets/index-a1.js']);
  for (const [path, value] of [
    ['/assets/*', 'public, max-age=31536000, immutable'],
    ['/assets/*', 'immutable'],
    ['/assets/*.js', 'Max-Age = 60'],
    ['/*', 'public, max-age=3600'],
    ['/:folder/*', 'max-age="60"'],
    ['https://notes.example.test/assets/*', 'max-age=60'],
    ['/assets/*', 'public, max-age=0, stale-while-revalidate=31536000'],
  ] as const) {
    expect(keeps(`${path}\n  Cache-Control: ${value}\n`)).toThrow(TypeError);
  }
  // One build shows every rule to correct.
  expect(
    keeps(
      '/*\n  Cache-Control: max-age=60\n/assets/*\n  X-A: b\n  cache-control: public\n  cache-control: immutable\n',
    ),
  ).toThrow(
    'public/_headers: with the Cache-Control of /* and /assets/*, a browser also keeps index.html, which answers for a file this version does not have, so the app stays broken once that file is back. Delete that Cache-Control: the build writes a rule for each file.',
  );
  // A browser asks again for these, or they are one file, which is there whenever its page is, or another folder.
  for (const own of [
    '/assets/*\n  Cache-Control: public, max-age=0, must-revalidate\n',
    '/assets/*\n  Cache-Control: s-maxage=3600\n',
    '/assets/*\n  ! Cache-Control\n',
    '/assets/logo.svg\n  Cache-Control: max-age=86400\n',
    '/fonts/*\n  Cache-Control: max-age=86400\n',
    '/assets/*\n  Access-Control-Max-Age: 600\n',
  ]) {
    expect(keeps(own)).not.toThrow();
  }
});

it('gives the first page one file for each time its code changes, and inlines images alone', () => {
  const added = configureBuild('client')?.build;
  expect(added?.rolldownOptions).toMatchObject({
    output: {
      codeSplitting: {
        groups: [
          { name: 'framework', tags: ['$initial'], priority: 2 },
          { name: 'packages', tags: ['$initial'], priority: 1 },
          { debugName: 'app', tags: ['$initial'] },
        ],
      },
    },
  });
  expect(added?.assetsInlineLimit?.('/app/assets/dot.svg')).toBeUndefined();
  expect(added?.assetsInlineLimit?.('/app/assets/text.woff2')).toBe(false);
  // The Worker's build, and what a project states itself, stay as they are.
  expect(configureBuild('web_app')).toBeUndefined();
  for (const splitting of [{ codeSplitting: false }, { manualChunks: {} }, { inlineDynamicImports: true }]) {
    const own = { assetsInlineLimit: 0, rolldownOptions: { output: splitting } };
    expect(configureBuild('client', own)?.build).toEqual({});
    const older = { assetsInlineLimit: 0, rollupOptions: { output: splitting } };
    expect(configureBuild('client', older)?.build).toEqual({});
  }
});

it('keeps for a year only the files named by their content, those most pages ask for first and no source map', () => {
  const code = (size: number) => 'x'.repeat(size);
  const page = { type: 'chunk', isEntry: false, isDynamicEntry: true };
  const bundle = Object.fromEntries(
    [
      { ...page, fileName: 'assets/notes-b2.js', imports: ['assets/list-d4.js'], code: code(20) },
      { ...page, fileName: 'assets/tasks-e5.js', imports: ['assets/list-d4.js'], code: code(40) },
      { type: 'chunk', fileName: 'assets/list-d4.js', imports: ['assets/date-f6.js'], code: code(1) },
      { type: 'chunk', fileName: 'assets/date-f6.js', imports: ['assets/list-d4.js'], code: code(2) },
      {
        type: 'chunk',
        isEntry: true,
        fileName: 'assets/index-a1.js',
        imports: [],
        viteMetadata: { importedCss: new Set(['assets/index-g7.css']), importedAssets: new Set() },
        code: code(10),
      },
      { type: 'asset', fileName: 'assets/index-g7.css', source: code(5) },
      { type: 'asset', fileName: 'assets/photo-c3.avif', source: code(90) },
      { type: 'asset', fileName: 'assets/index-a1.js.map', source: code(99) },
      { type: 'asset', fileName: 'index.html', source: '<!doctype html>' },
    ].map((file) => [file.fileName, file]),
  ) as unknown as Parameters<typeof hashedFiles>[1];
  const hashed = 'assets/[name]-[hash].js';
  const names = {
    entryFileNames: hashed,
    chunkFileNames: hashed,
    assetFileNames: 'assets/[name]-[hash][extname]',
  };
  expect(hashedFiles(names, bundle)).toEqual([
    // The first page, then what both pages share, then each page and what none of them names.
    'assets/index-a1.js',
    'assets/index-g7.css',
    'assets/date-f6.js',
    'assets/list-d4.js',
    'assets/tasks-e5.js',
    'assets/notes-b2.js',
    'assets/photo-c3.avif',
  ]);
  // A name without a hash holds something else after the next deployment.
  expect(hashedFiles({ ...names, entryFileNames: 'assets/app.js' }, bundle)).not.toContain(
    'assets/index-a1.js',
  );
  expect(hashedFiles({ ...names, chunkFileNames: () => hashed }, bundle)).not.toContain('assets/notes-b2.js');
});

describe('admitInlineScripts', () => {
  const page = '<head><script type="module" src="/assets/a.js"></script><script>paint()</script></head>';
  // `printf 'paint()' | openssl dgst -sha256 -binary | base64`
  const hash = "'sha256-6Z05mR7jGVRSmyHx7iStJaiOybZYZUjxiGbPhYYXh1o='";
  /** What a rule says after a build of a page with one inline script. */
  const built = (header: string) => admitInlineScripts(`/*\n  ${header}\n`, page).trim().split('\n  ')[1];

  it('admits the scripts a page is written with by their hash, in the directive that governs them', () => {
    for (const [stated, expected] of [
      [
        "default-src 'self'; script-src 'self'; img-src *",
        `default-src 'self'; script-src 'self' ${hash}; img-src *`,
      ],
      // Without a directive of their own, scripts follow `default-src`, and so do styles, which keep it as it is.
      ["default-src 'self'; style-src *", `default-src 'self'; script-src 'self' ${hash}; style-src *`],
      ["Default-Src 'self';", `Default-Src 'self'; script-src 'self' ${hash}; `],
      ["script-src 'self'; script-src-elem 'self'", `script-src 'self'; script-src-elem 'self' ${hash}`],
      // A page obeys each policy of a header.
      [
        "default-src 'self', script-src 'self'",
        `default-src 'self'; script-src 'self' ${hash}, script-src 'self' ${hash}`,
      ],
      // `'unsafe-inline'` beside a hash admits nothing, so the page's script needs its own.
      ["script-src 'unsafe-inline' 'sha256-AA=='", `script-src 'unsafe-inline' 'sha256-AA==' ${hash}`],
    ] as const) {
      expect(built(`Content-Security-Policy: ${stated}`)).toBe(`Content-Security-Policy: ${expected}`.trim());
      expect(built(`content-security-policy-report-only: ${stated}`)).toContain(hash);
    }
  });

  it('leaves a policy that admits every inline script, or says nothing of them, as it is written', () => {
    for (const policy of [
      "default-src 'self'; script-src 'self' 'unsafe-inline'",
      "default-src 'self' 'unsafe-inline'",
      "frame-ancestors 'none'; style-src 'self'",
    ]) {
      expect(built(`Content-Security-Policy: ${policy}`)).toBe(`Content-Security-Policy: ${policy}`);
    }
    const own = "/*\n  Content-Security-Policy: script-src 'self'\n  X-Script-Src: script-src 'self'\n";
    expect(admitInlineScripts(own, '<script src="/assets/a.js"></script>')).toBe(own);
    expect(admitInlineScripts(own, page)).toContain("\n  X-Script-Src: script-src 'self'\n");
  });

  it('takes the hash of a script as a browser does, with the line endings of HTML', () => {
    const own = "/*\n  Content-Security-Policy: script-src 'self'\n";
    const [unix, windows] = ['\n', '\r\n'].map((end) =>
      admitInlineScripts(own, `<script>${end}paint();${end}</script${end}>`),
    );
    expect(windows).toBe(unix);
    // `printf '\npaint();\n' | openssl dgst -sha256 -binary | base64`
    expect(unix).toContain("script-src 'self' 'sha256-dpeGMdFBaEf3CexufhzyW8WoX83eyURq1jvzTJEGcfo='");
  });
});
