/**
 * How a web app is built: TanStack Router writes its route tree and splits each page's code, React compiles it,
 * and Nube decides what a browser downloads again after a deployment. The app is rendered in the browser alone:
 * Nube does no server-side rendering.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import type { Plugin, PluginOption, Rolldown, Rollup } from 'vite';

/** The packages every page runs on: they change with an update of the project, not with the app. */
const FRAMEWORK = /node_modules[\\/](?:react|react-dom|scheduler|use-sync-external-store|@tanstack)[\\/]/;
/** Any other package, which changes with an update too. */
const PACKAGE = /node_modules[\\/]/;
/** The images Vite may inline, which `img-src` of the starter's content security policy admits as `data:`. */
const INLINE_IMAGE = /\.(?:avif|gif|ico|jpe?g|png|svg|webp)$/i;
/** The most rules Cloudflare reads from one `_headers` file. */
const MAX_HEADER_RULES = 100;

/** How a build names its files. */
type FileNames = Pick<Rollup.NormalizedOutputOptions, 'assetFileNames' | 'chunkFileNames' | 'entryFileNames'>;
/** The options of a build's output that say how its code is split: any of them replaces Nube's own grouping. */
const SPLITTING = ['codeSplitting', 'advancedChunks', 'manualChunks', 'inlineDynamicImports'];

/** A rule of a project's `_headers`: the path it is for and the `Cache-Control` it sets, empty when it only drops one. */
interface StatedRule {
  path: string;
  caches?: string;
}

/** The rules a project's `_headers` states, in its order. */
const statedRules = (own: string): StatedRule[] => {
  const rules: StatedRule[] = [];
  for (const line of own.split('\n').map((text) => text.trim())) {
    if (/^(?:\/|https:\/\/)/.test(line)) {
      rules.push({ path: line.replace(/^https:\/\/[^/]*/, '') });
    }
    const rule = rules.at(-1);
    const [, value] = /^!?\s*cache-control\b\s*:?(.*)$/i.exec(line) ?? [];
    if (rule && value !== undefined) {
      rule.caches = `${rule.caches ?? ''}${value}`;
    }
  }
  return rules;
};

/** Whether a rule's path, up to its first wildcard or placeholder, can match a file under `/assets/`. */
const matchesAssets = (path: string): boolean => {
  const [fixed = ''] = path.split(/[*:]/);
  return fixed.startsWith('/assets/') || (fixed !== path && '/assets/'.startsWith(fixed));
};

/** Whether a browser keeps an answer for a time without asking again. `s-maxage` says so to shared caches alone. */
const KEEPS = /\bimmutable\b|\bmax-age\s*=\s*"?0*[1-9]/i;

/**
 * Refuses a rule that keeps every file under `/assets/`. Cloudflare answers `index.html` for a file a version does not have,
 * with the headers of the path that was asked for, and a deployment takes some seconds to reach every location:
 * https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/
 */
const refuseKeepingEveryAsset = (stated: readonly StatedRule[]): void => {
  const kept = stated.filter(
    ({ path, caches }) => /[*:]/.test(path) && matchesAssets(path) && KEEPS.test(caches ?? '')
  );
  if (kept.length) {
    throw new TypeError(
      `public/_headers: with the Cache-Control of ${kept.map(({ path }) => path).join(' and ')}, a browser also keeps index.html, which answers for a file this version does not have, so the app stays broken once that file is back. Delete that Cache-Control: the build writes a rule for each file.`
    );
  }
};

/** For a file whose name is its content's hash: a browser keeps it for a year and never asks about it. */
const KEPT = 'Cache-Control: public, max-age=31536000, immutable';
/** For the files past Cloudflare's limit, by one rule: a browser uses the copy it has at once, and asks about it after. */
const CHECKED_AFTER = 'Cache-Control: public, max-age=0, stale-while-revalidate=31536000';

/** One rule of `_headers`. */
const headerRule = (path: string, ...headers: readonly string[]): string =>
  [`/${path}`, ...headers.map((header) => `  ${header}`), ''].join('\n');

/**
 * The `_headers` rules of the hashed files of a build, in the order a browser asks for them. Each has its own while Cloudflare
 * reads that many. Past that, when `assets/` holds nothing else, one rule for the whole folder goes before them, and theirs drop
 * its value: Cloudflare joins the values of every rule that matches. For the same reason a project that states another caching of
 * its assets keeps it, and gets none of these.
 */
export const immutableRules = (own: string, files: readonly string[], nothingElse = false): string => {
  const stated = statedRules(own);
  refuseKeepingEveryAsset(stated);
  if (stated.some(({ path, caches }) => caches !== undefined && matchesAssets(path))) {
    return '';
  }
  const room = Math.max(0, MAX_HEADER_RULES - stated.length);
  const sharesOneRule = nothingElse && files.length > room;
  const ownRule = sharesOneRule ? ['! Cache-Control', KEPT] : [KEPT];
  const rules = [
    ...(sharesOneRule ? [headerRule('assets/*', CHECKED_AFTER)] : []),
    ...files.map((file) => headerRule(file, ...ownRule)),
  ].slice(0, room);
  return rules.length ? `\n${rules.join('')}` : '';
};

/** A script written in a page, such as the one that sets the color scheme before the page is painted. */
const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script\s*>/gi;
/** What says which scripts of a page may run: a browser follows the first of these that a policy states. */
const SCRIPT_DIRECTIVES = ['script-src-elem', 'script-src', 'default-src'];
/** What makes a browser ignore `'unsafe-inline'`: a directive that names a script admits the ones it names alone. */
const NAMES_A_SCRIPT = /'(?:nonce-|sha(?:256|384|512)-|strict-dynamic')/i;

/** The name of a directive: `script-src` of `script-src 'self'`. */
const directiveName = (directive: string): string => directive.replace(/\s[\s\S]*/, '').toLowerCase();

/**
 * A content security policy with these scripts admitted, by https://www.w3.org/TR/CSP3/ (6.7.3.2 and 6.8.3). One that says
 * nothing of scripts, or lets every inline one run, stays as it is.
 */
const admitScripts = (policy: string, scripts: readonly string[]): string => {
  const directives = policy.split(';').map((directive) => directive.trim());
  const [governing] = SCRIPT_DIRECTIVES.flatMap(
    (name) => directives.find((directive) => directiveName(directive) === name) ?? []
  );
  if (!governing || (/'unsafe-inline'/i.test(governing) && !NAMES_A_SCRIPT.test(governing))) {
    return policy;
  }
  const admitting = [governing, ...scripts].join(' ');
  // `default-src` governs styles and images too, so the scripts get a directive of their own beside it.
  const written =
    directiveName(governing) === 'default-src'
      ? `${governing}; ${admitting.replace(/^default-src/i, 'script-src')}`
      : admitting;
  return directives.with(directives.indexOf(governing), written).join('; ');
};

/** The hash of a script's text, which a browser takes with the line endings of HTML, whatever the file has. */
const hashOf = (code: string): string =>
  `'sha256-${createHash('sha256').update(code.replaceAll(/\r\n?/g, '\n')).digest('base64')}'`;

/**
 * The project's `_headers` with each script written in `index.html` admitted by its hash, in every policy that says which
 * scripts may run. Without it such a script needs `'unsafe-inline'`, which admits an attacker's.
 */
export const admitInlineScripts = (own: string, html: string): string => {
  const scripts = [...html.matchAll(INLINE_SCRIPT)].map(([, code = '']) => hashOf(code));
  // One header may carry several policies, with a comma between them, and a page obeys them all.
  return scripts.length
    ? own.replaceAll(
        /^(\s*content-security-policy(?:-report-only)?:\s*)(.+)$/gim,
        (_, header: string, policies: string) =>
          header +
          policies
            .split(',')
            .map((policy) => admitScripts(policy.trim(), scripts))
            .join(', ')
      )
    : own;
};

/** Whether a pattern of file names puts the content's hash in them. A function's names cannot be known here. */
const hashes = (pattern: unknown) => typeof pattern === 'string' && pattern.includes('[hash');

/** One file of a build. */
type OutputFile = Rollup.OutputBundle[string];

/** What a file brings at once: the code it imports, and the styles, fonts and images of that code. */
const importsOf = (file: OutputFile | undefined): string[] =>
  file?.type === 'chunk'
    ? [
        ...file.imports,
        ...(file.viteMetadata?.importedCss ?? []),
        ...(file.viteMetadata?.importedAssets ?? []),
      ]
    : [];

/** Everything a page asks for. A set also visits what is added while it is read, so this ends with the last import. */
const askedBy = (files: ReadonlyMap<string, OutputFile>, page: string): ReadonlySet<string> => {
  const asked = new Set([page]);
  for (const name of asked) {
    for (const imported of importsOf(files.get(name))) {
      asked.add(imported);
    }
  }
  return asked;
};

/** How many of the app's pages ask for each file. The first one counts more than all the others: every visit runs it. */
const pagesAskingFor = (bundle: Rollup.OutputBundle): ReadonlyMap<string, number> => {
  const files = new Map(Object.values(bundle).map((file) => [file.fileName, file]));
  const pages = new Map<string, number>();
  for (const page of files.values()) {
    const isPage = page.type === 'chunk' && (page.isEntry || page.isDynamicEntry);
    const weight = page.type === 'chunk' && page.isEntry ? files.size : 1;
    for (const name of isPage ? askedBy(files, page.fileName) : []) {
      pages.set(name, (pages.get(name) ?? 0) + weight);
    }
  }
  return pages;
};

/**
 * The files of a build whose name holds their content's hash, the ones most pages ask for first: past Cloudflare's
 * limit, a file is asked about again, never downloaded again. A source map is read by a developer, not by the app.
 */
export const hashedFiles = (names: FileNames, bundle: Rollup.OutputBundle): string[] => {
  const pages = pagesAskingFor(bundle);
  return Object.values(bundle)
    .filter((file) => {
      if (file.type === 'asset') {
        return hashes(names.assetFileNames) && !file.fileName.endsWith('.map');
      }
      return hashes(file.isEntry ? names.entryFileNames : names.chunkFileNames);
    })
    .filter(({ fileName }) => fileName.startsWith('assets/'))
    .map((file) => ({
      name: file.fileName,
      pages: pages.get(file.fileName) ?? 0,
      size: (file.type === 'chunk' ? file.code : file.source).length,
    }))
    .toSorted((a, b) => b.pages - a.pages || b.size - a.size)
    .map(({ name }) => name);
};

/**
 * What the first page runs, in a file for each time it changes: with React or TanStack, with another package, or with
 * the app. Otherwise the build makes one file per set of pages that share a module, and a large app starts by asking for
 * dozens. What a single page uses stays with that page.
 */
const firstPageFiles = (entries: ReadonlySet<string>): Rolldown.CodeSplittingGroup[] => [
  { name: 'framework', test: FRAMEWORK, tags: ['$initial'], priority: 2 },
  { name: 'packages', test: PACKAGE, tags: ['$initial'], priority: 1 },
  { name: (id) => (entries.has(id) ? null : 'app'), debugName: 'app', tags: ['$initial'] },
];

/** What the browser's build adds to Vite's defaults. */
const browserBuild = (): Plugin => {
  /** `index.html` and the module it runs. That one may await a page, whose own imports must not wait for it in turn. */
  const entries = new Set<string>();
  return {
    name: 'nube:web-app',
    apply: 'build',
    configEnvironment(name, { build }) {
      if (name !== 'client') {
        return undefined;
      }
      const outputs = [build?.rolldownOptions?.output, build?.rollupOptions?.output];
      const splits = outputs.some(
        (output) => Array.isArray(output) || SPLITTING.some((option) => Object.hasOwn(output ?? {}, option))
      );
      return {
        build: {
          // A small font, sound or module inlined as `data:` would be refused by the content security policy.
          ...(build?.assetsInlineLimit === undefined
            ? { assetsInlineLimit: (file: string) => (INLINE_IMAGE.test(file) ? undefined : false) }
            : {}),
          ...(splits
            ? {}
            : { rolldownOptions: { output: { codeSplitting: { groups: firstPageFiles(entries) } } } }),
        },
      };
    },
    buildEnd() {
      for (const id of this.environment.name === 'client' ? this.getModuleIds() : []) {
        const { isEntry = false, importedIds = [] } = this.getModuleInfo(id) ?? {};
        for (const entry of isEntry ? [id, ...importedIds] : []) {
          entries.add(entry);
        }
      }
    },
    writeBundle(names, bundle) {
      if (this.environment.name !== 'client' || !names.dir) {
        return;
      }
      const [path, page] = [join(names.dir, '_headers'), join(names.dir, 'index.html')];
      const own = existsSync(path) ? readFileSync(path, 'utf-8') : '';
      const admitted = existsSync(page) ? admitInlineScripts(own, readFileSync(page, 'utf-8')) : own;
      // A file of `public/assets/`, or one named without a hash, changes and keeps its name.
      const onlyHashed =
        [names.entryFileNames, names.chunkFileNames, names.assetFileNames].every(hashes) &&
        !existsSync(join(this.environment.config.publicDir, 'assets'));
      writeFileSync(path, `${admitted}${immutableRules(own, hashedFiles(names, bundle), onlyHashed)}`);
    },
  };
};

/** Where TanStack Router reads the pages and writes their tree. */
const ROUTER = {
  target: 'react',
  autoCodeSplitting: true,
  // No linter or formatter reads the file, and formatting it takes longer than writing it.
  enableRouteTreeFormatting: false,
  routesDirectory: 'app/routes',
  generatedRouteTree: 'app/routeTree.gen.ts',
} as const;

/**
 * Writes `app/routeTree.gen.ts` as `vp dev` and `vp build` do, so a page just added passes the type check that runs
 * before the build. It never edits a page.
 */
export const writeRouteTree = async (root: string): Promise<void> => {
  const { Generator, getConfig } = await import('@tanstack/router-generator');
  const config = getConfig({ ...ROUTER, disableLogging: true }, root);
  await new Generator({ config, root, writeRouteFiles: false }).run();
};

/**
 * A web app's plugins: TanStack Router's, which generates `app/routeTree.gen.ts` from `app/routes/` and
 * splits each route's code, before React's, unless the project brings that one itself.
 */
export const webAppPlugins = (own: readonly Plugin[]): PluginOption[] => {
  const router = tanstackRouter(ROUTER);
  const bringsReact = own.some(({ name }) => name.startsWith('vite:react'));
  return bringsReact ? [router, browserBuild()] : [router, react(), browserBuild()];
};
