/**
 * How a web app is built: TanStack Router splits each page's code, React compiles it, and Nube decides what a
 * browser downloads again after a deployment. There is no server-side rendering.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { normalizePath, parseSync } from 'vite';
import type { Plugin, PluginOption, Rolldown, Rollup } from 'vite';

/** The packages every page runs on: they change with an update of the project, not with the app. */
const FRAMEWORK = /node_modules[\\\/](?:react|react-dom|scheduler|use-sync-external-store|@tanstack)[\\\/]/v;
/** Any other package, which changes with an update too. */
const PACKAGE = /node_modules[\\\/]/v;
/** The images Vite may inline, which `img-src` of the starter's content security policy admits as `data:`. */
const INLINE_IMAGE = /\.(?:avif|gif|ico|jpe?g|png|svg|webp)$/iv;
/** The most rules Cloudflare reads from one `_headers` file. */
const MAX_HEADER_RULES = 100;

/** How a build names its files. */
type FileNames = Pick<Rollup.NormalizedOutputOptions, 'assetFileNames' | 'chunkFileNames' | 'entryFileNames'>;
/** The options of a build's output that say how its code is split: any of them replaces Nube's own grouping. */
const SPLITTING = ['codeSplitting', 'advancedChunks', 'manualChunks', 'inlineDynamicImports'];

/**
 * A rule of a project's `_headers`: the path it is for and the `Cache-Control` it sets, empty when it only
 * drops one.
 */
interface StatedRule {
  path: string;
  caches?: string;
}

/** The rules a project's `_headers` states, in its order. */
const statedRules = (own: string): StatedRule[] => {
  const rules: StatedRule[] = [];
  for (const line of own.split('\n').map((text) => text.trim())) {
    if (/^(?:\/|https:\/\/)/v.test(line)) {
      rules.push({ path: line.replace(/^https:\/\/[^\/]*/v, '') });
    }
    const rule = rules.at(-1);
    const [, value] = /^!?\s*cache-control\b\s*:?(.*)$/iv.exec(line) ?? [];
    if (rule && value !== undefined) {
      rule.caches = `${rule.caches ?? ''}${value}`;
    }
  }
  return rules;
};

/** Whether a rule's path, up to its first wildcard or placeholder, can match a file under `/assets/`. */
const matchesAssets = (path: string): boolean => {
  const [fixed = ''] = path.split(/[*:]/v);
  return fixed.startsWith('/assets/') || (fixed !== path && '/assets/'.startsWith(fixed));
};

/**
 * Whether a browser uses an answer for a time before it asks again. `s-maxage` says so to shared caches
 * alone.
 */
const KEEPS = /\bimmutable\b|\b(?:max-age|stale-while-revalidate)\s*=\s*"?0*[1-9]/iv;

/**
 * Refuses a rule that keeps every file under `/assets/`: Cloudflare answers `index.html` for a file a version
 * does not have, and the browser would keep it.
 * https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/
 */
const refuseKeepingEveryAsset = (stated: readonly StatedRule[]): void => {
  const kept = stated.filter(
    ({ path, caches }) => /[*:]/v.test(path) && matchesAssets(path) && KEEPS.test(caches ?? ''),
  );
  if (kept.length > 0) {
    throw new TypeError(
      `public/_headers: with the Cache-Control of ${kept.map(({ path }) => path).join(' and ')}, a browser also keeps index.html, which answers for a file this version does not have, so the app stays broken once that file is back. Delete that Cache-Control: the build writes a rule for each file.`,
    );
  }
};

/**
 * The `_headers` rules that keep each hashed file in a browser for a year. A project that states its own
 * caching for its assets gets none of these.
 */
export const immutableRules = (own: string, files: readonly string[]): string => {
  const stated = statedRules(own);
  refuseKeepingEveryAsset(stated);
  if (stated.some(({ path, caches }) => caches !== undefined && matchesAssets(path))) {
    return '';
  }
  const rules = files
    .slice(0, Math.max(0, MAX_HEADER_RULES - stated.length))
    .map((file) => `/${file}\n  Cache-Control: public, max-age=31536000, immutable\n`);
  return rules.length > 0 ? `\n${rules.join('')}` : '';
};

/** A script written in a page, such as the one that sets the color scheme before the page is painted. */
const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script\s*>/giv;
/** What says which scripts of a page may run: a browser follows the first of these that a policy states. */
const SCRIPT_DIRECTIVES = ['script-src-elem', 'script-src', 'default-src'];
/**
 * What makes a browser ignore `'unsafe-inline'`: a directive that names a script admits the ones it names
 * alone.
 */
const NAMES_A_SCRIPT = /'(?:nonce-|sha(?:256|384|512)-|strict-dynamic')/iv;

/** The name of a directive: `script-src` of `script-src 'self'`. */
const directiveName = (directive: string): string => directive.replace(/\s[\s\S]*/v, '').toLowerCase();

/**
 * A content security policy with these scripts admitted, by https://www.w3.org/TR/CSP3/ (6.7.3.2 and 6.8.3).
 * One that says nothing of scripts, or lets every inline one run, stays as it is.
 */
const admitScripts = (policy: string, scripts: readonly string[]): string => {
  const directives = policy.split(';').map((directive) => directive.trim());
  const [governing] = SCRIPT_DIRECTIVES.flatMap(
    (name) => directives.find((directive) => directiveName(directive) === name) ?? [],
  );
  if (!governing || (/'unsafe-inline'/iv.test(governing) && !NAMES_A_SCRIPT.test(governing))) {
    return policy;
  }
  const admitting = [governing, ...scripts].join(' ');
  // `default-src` governs styles and images too, so the scripts get a directive of their own beside it.
  const written =
    directiveName(governing) === 'default-src'
      ? `${governing}; ${admitting.replace(/^default-src/iv, 'script-src')}`
      : admitting;
  return directives.with(directives.indexOf(governing), written).join('; ');
};

/** The hash of a script's text, which a browser takes with the line endings of HTML, whatever the file has. */
const hashScript = (code: string): string =>
  `'sha256-${createHash('sha256').update(code.replaceAll(/\r\n?/gv, '\n')).digest('base64')}'`;

/**
 * The project's `_headers` with each script written in `index.html` admitted by its hash, in every policy
 * that says which scripts may run. Without it such a script needs `'unsafe-inline'`, which admits an
 * attacker's.
 */
export const admitInlineScripts = (own: string, html: string): string => {
  const scripts = [...html.matchAll(INLINE_SCRIPT)].map(([, code = '']) => hashScript(code));
  // One header may carry several policies, with a comma between them, and a page obeys them all.
  return scripts.length > 0
    ? own.replaceAll(
        /^(\s*content-security-policy(?:-report-only)?:\s*)(.+)$/gimv,
        (_, header: string, policies: string) =>
          header +
          policies
            .split(',')
            .map((policy) => admitScripts(policy.trim(), scripts))
            .join(', '),
      )
    : own;
};

/** Whether a pattern of file names puts the content's hash in them. A function's names cannot be known here. */
const hashes = (pattern: unknown) => typeof pattern === 'string' && pattern.includes('[hash');

/** One file of a build. */
type OutputFile = Rollup.OutputBundle[string];

/** What a file brings at once: the code it imports, and the styles, fonts and images of that code. */
const listImports = (file: OutputFile | undefined): string[] =>
  file?.type === 'chunk'
    ? [
        ...file.imports,
        ...(file.viteMetadata?.importedCss ?? []),
        ...(file.viteMetadata?.importedAssets ?? []),
      ]
    : [];

/**
 * Everything a page asks for. A set also visits what is added while it is read, so this ends with the last
 * import.
 */
const askedBy = (files: ReadonlyMap<string, OutputFile>, page: string): ReadonlySet<string> => {
  const asked = new Set([page]);
  for (const name of asked) {
    for (const imported of listImports(files.get(name))) {
      asked.add(imported);
    }
  }
  return asked;
};

/**
 * How many of the app's pages ask for each file. The first one counts more than all the others: every visit
 * runs it.
 */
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
 * The files whose name holds their content's hash, the most used first: past Cloudflare's limit, a file is
 * only asked about again.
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
 * What the first page runs, in one file for each time it changes: React and TanStack, the other packages, and
 * the app. Otherwise a large app starts by asking for dozens of files.
 */
const firstPageFiles = (entries: ReadonlySet<string>): Rolldown.CodeSplittingGroup[] => [
  { name: 'framework', test: FRAMEWORK, tags: ['$initial'], priority: 2 },
  { name: 'packages', test: PACKAGE, tags: ['$initial'], priority: 1 },
  { name: (id) => (entries.has(id) ? null : 'app'), debugName: 'app', tags: ['$initial'] },
];

/** What the browser's build adds to Vite's defaults. */
const browserBuild = (): Plugin => {
  /**
   * `index.html` and the module it runs. That one may await a page, whose own imports must not wait for it in
   * turn.
   */
  const entries = new Set<string>();
  return {
    name: 'nube:web-app',
    apply: 'build',
    configEnvironment(name, { build }) {
      if (name !== 'client') {
        return undefined;
      }
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- a project may still write `rollupOptions`.
      const outputs = [build?.rolldownOptions?.output, build?.rollupOptions?.output];
      const splits = outputs.some(
        (output) => Array.isArray(output) || SPLITTING.some((option) => Object.hasOwn(output ?? {}, option)),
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
      writeFileSync(path, `${admitted}${immutableRules(own, hashedFiles(names, bundle))}`);
    },
  };
};

/** The names a top-level import or `const` gives a module, or none for a statement that must stay. */
const localNames = (node: ReturnType<typeof parseSync>['program']['body'][number]): string[] => {
  if (node.type === 'ImportDeclaration') {
    return node.specifiers.map(({ local }) => local.name);
  }
  const names =
    node.type === 'VariableDeclaration'
      ? node.declarations.map(({ id }) => (id.type === 'Identifier' ? id.name : ''))
      : [];
  return names.includes('') ? [] : names;
};

/**
 * Every name the code of a part of a module mentions, at any depth. A word of a path, a text or a comment is
 * not one.
 */
const namesIn = (part: unknown): string[] => {
  if (typeof part !== 'object' || part === null) {
    return [];
  }
  const { type, name } = part as { type?: unknown; name?: unknown };
  const own = type === 'Identifier' && typeof name === 'string' ? [name] : [];
  return [...own, ...Object.values(part).flatMap(namesIn)];
};

/**
 * `auth.ts` as a page reads it: its scopes, without its default export and what only that used. Who enters is
 * decided in the Worker, and the identity provider's code would weigh more than the page.
 */
export const scopesOnly = (text: string): string => {
  const { body } = parseSync('auth.ts', text).program;
  let kept = text;
  const staying = new Set(body);
  /** Empties a statement and keeps its lines, so every other one stays where its source says. */
  const drop = (node: (typeof body)[number]) => {
    const { start, end } = node;
    staying.delete(node);
    kept = kept.slice(0, start) + kept.slice(start, end).replaceAll(/[^\n]/gv, ' ') + kept.slice(end);
  };
  for (const node of body) {
    const passesOn =
      node.type === 'ExportNamedDeclaration' &&
      node.specifiers.length === 1 &&
      node.specifiers.every(({ exported }) => exported.type === 'Identifier' && exported.name === 'default');
    if (passesOn || node.type === 'ExportDefaultDeclaration') {
      drop(node);
    }
  }
  // From the last one up, since what a statement uses is declared before it.
  for (const node of body.toReversed()) {
    const names = localNames(node);
    const used = new Set([...staying].filter((other) => other !== node).flatMap(namesIn));
    if (names.length > 0 && !names.some((name) => used.has(name))) {
      drop(node);
    }
  }
  return kept;
};

/** Gives the pages the scopes of `auth.ts` alone, in development and in a build. */
const browserScopes = (): Plugin => {
  let auth = '';
  return {
    name: 'nube:browser-scopes',
    enforce: 'pre',
    applyToEnvironment: ({ name }) => name === 'client',
    configResolved({ root }) {
      auth = normalizePath(join(root, 'auth.ts'));
    },
    transform: (code, id) => (id === auth ? { code: scopesOnly(code), map: null } : undefined),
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
 * Writes `app/routeTree.gen.ts` as `vp dev` and `vp build` do, so a page just added passes the type check
 * that runs before the build. It never edits a page.
 */
export const writeRouteTree = async (root: string): Promise<void> => {
  const { Generator, getConfig } = await import('@tanstack/router-generator');
  const config = getConfig({ ...ROUTER, disableLogging: true }, root);
  // TanStack resolves its default against process.cwd(), but renames from it onto the route tree's filesystem.
  const cache = '.tanstack/tmp';
  if (!process.env.TSR_TMP_DIR && config.tmpDir === resolve(cache)) {
    config.tmpDir = join(dirname(config.generatedRouteTree), cache);
  }
  await new Generator({ config, root, writeRouteFiles: false }).run();
};

/**
 * A web app's plugins: TanStack Router's, which generates `app/routeTree.gen.ts` from `app/routes/` and
 * splits each route's code, before React's, unless the project brings that one itself.
 */
export const webAppPlugins = (own: readonly Plugin[]): PluginOption[] => {
  const router = tanstackRouter(ROUTER);
  const bringsReact = own.some(({ name }) => name.startsWith('vite:react'));
  return [browserScopes(), router, ...(bringsReact ? [] : [react()]), browserBuild()];
};
