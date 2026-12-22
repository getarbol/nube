/**
 * How a web app is built: TanStack Router writes its route tree and splits each page's code, React compiles it,
 * and Nube decides what a browser downloads again after a deployment. The app is rendered in the browser alone:
 * Nube does no server-side rendering.
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import type { Plugin, PluginOption, Rollup } from 'vite';

/** The packages every page runs on: they change with an update of the project, not with the app. */
const FRAMEWORK = /node_modules[\\/](?:react|react-dom|scheduler|use-sync-external-store|@tanstack)[\\/]/;
/** The images Vite may inline, which `img-src` of the starter's content security policy admits as `data:`. */
const INLINE_IMAGE = /\.(?:avif|gif|ico|jpe?g|png|svg|webp)$/i;
/** The most rules Cloudflare reads from one `_headers` file. */
const MAX_HEADER_RULES = 100;

/** How a build names its files. */
type FileNames = Pick<Rollup.NormalizedOutputOptions, 'assetFileNames' | 'chunkFileNames' | 'entryFileNames'>;
/** The options of a build's output that say how its code is split: any of them replaces Nube's own grouping. */
const SPLITTING = ['codeSplitting', 'advancedChunks', 'manualChunks', 'inlineDynamicImports'];

/** The paths a project's `_headers` states a rule for, each with whether the rule sets `Cache-Control`. */
const statedRules = (own: string): { path: string; caches: boolean }[] => {
  const rules: { path: string; caches: boolean }[] = [];
  for (const line of own.split('\n').map((text) => text.trim())) {
    if (/^(?:\/|https:\/\/)/.test(line)) {
      rules.push({ path: line.replace(/^https:\/\/[^/]*/, ''), caches: false });
    }
    const rule = rules.at(-1);
    if (rule && /^!?\s*cache-control\b/i.test(line)) {
      rule.caches = true;
    }
  }
  return rules;
};

/** Whether a rule's path, up to its first wildcard or placeholder, can match a file under `/assets/`. */
const matchesAssets = (path: string): boolean => {
  const [fixed = ''] = path.split(/[*:]/);
  return fixed.startsWith('/assets/') || (fixed !== path && '/assets/'.startsWith(fixed));
};

/**
 * The `_headers` rules that keep each hashed file of a build in a browser for a year. Each file has its own rule,
 * never `/assets/*`: a file another version had answers `index.html`, which a wildcard would keep in its place
 * for that year, so the app would stay broken once that version is back. Cloudflare joins the values of every
 * rule that matches, so a project that states the caching of its assets keeps it, and gets none of these.
 */
export const immutableRules = (own: string, files: readonly string[]): string => {
  const stated = statedRules(own);
  if (stated.some(({ path, caches }) => caches && matchesAssets(path))) {
    return '';
  }
  const rules = files
    .slice(0, Math.max(0, MAX_HEADER_RULES - stated.length))
    .map((file) => `/${file}\n  Cache-Control: public, max-age=31536000, immutable\n`);
  return rules.length ? `\n${rules.join('')}` : '';
};

/** Whether a pattern of file names puts the content's hash in them. A function's names cannot be known here. */
const hashes = (pattern: unknown) => typeof pattern === 'string' && pattern.includes('[hash');

/**
 * The files of a build whose name holds their content's hash, the largest first: past Cloudflare's limit, a file
 * is asked about again, never downloaded again. A source map is read by a developer, not by the app.
 */
export const hashedFiles = (names: FileNames, bundle: Rollup.OutputBundle): string[] =>
  Object.values(bundle)
    .filter((file) => {
      if (file.type === 'asset') {
        return hashes(names.assetFileNames) && !file.fileName.endsWith('.map');
      }
      return hashes(file.isEntry ? names.entryFileNames : names.chunkFileNames);
    })
    .map((file) => ({ name: file.fileName, size: (file.type === 'chunk' ? file.code : file.source).length }))
    .filter(({ name }) => name.startsWith('assets/'))
    .toSorted((a, b) => b.size - a.size)
    .map(({ name }) => name);

/** What the browser's build adds to Vite's defaults. */
const browserBuild = (): Plugin => ({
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
        // One file for React and TanStack, so an edit of the app does not make anyone download them again.
        // It holds only what the first page runs: what a single page uses stays with that page.
        ...(splits
          ? {}
          : {
              rolldownOptions: {
                output: {
                  codeSplitting: {
                    groups: [{ name: 'framework', test: FRAMEWORK, tags: ['$initial'] }],
                  },
                },
              },
            }),
      },
    };
  },
  writeBundle(names, bundle) {
    if (this.environment.name !== 'client' || !names.dir) {
      return;
    }
    const path = join(names.dir, '_headers');
    const own = existsSync(path) ? readFileSync(path, 'utf-8') : '';
    appendFileSync(path, immutableRules(own, hashedFiles(names, bundle)));
  },
});

/** Where TanStack Router reads the pages and writes their tree. */
const ROUTER = {
  target: 'react',
  autoCodeSplitting: true,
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
