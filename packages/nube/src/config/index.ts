/**
 * `@arbol-ai/nube/config`: `defineConfig`, for the application, its Worker and its build. `vite.config.ts`
 * only exports it again, because Vite+ looks for that name.
 */
import { defineConfig as defineViteConfig, lazyPlugins } from 'vite-plus';
import type { UserConfig, ViteUserConfigFnPromise } from 'vite-plus';

import { checkNode } from '../tooling/node';
import type { NubeOptions } from './options';
import { defaultMode, OPTIONS } from './options-file';

export { cloudflareConfig } from './cloudflare-project';
export type { EnvironmentOptions, NubeOptions, TokenOptions } from './options';

/** What `nube.config.ts` states: the application, the Worker's settings and what the project adds to Vite+. */
export interface NubeConfig extends NubeOptions {
  /**
   * What the project adds to Vite+: more `plugins`, `server`, `test`, `run` tasks. Its `fmt`, `lint` or
   * `staged` replaces Nube's, and a React plugin among its `plugins` replaces the one a web app gets.
   */
  vite?: UserConfig;
}

/**
 * Says that a project's own `vite.lint` drops Nube's guardrails, when neither it nor what it extends has the
 * plugin of the preset. A format of its own drops none, so nothing is said of it.
 */
const warnUnguarded = (lint: UserConfig['lint']): void => {
  if (lint && !JSON.stringify(lint).includes('oxlint-plugin.js')) {
    console.warn(
      'nube.config.ts: vite.lint has none of the rules of Nube. Write them in bunfig.toml, for bun lint: https://github.com/getarbol/nube/blob/main/docs/guides/lint-and-format.md#move-from-the-presets',
    );
  }
};

/**
 * Selects the deprecated Vite+ presets for projects with the optional peers, and Bun's staged checks
 * otherwise. The next major version keeps Bun's alone.
 */
const presets = async (): Promise<Pick<UserConfig, 'fmt' | 'lint' | 'staged'>> => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- a project keeps its presets until the next major version.
    const [{ default: fmt }, { default: lint }] = await Promise.all([
      import('@arbol-ai/nube/oxfmt'),
      import('@arbol-ai/nube/oxlint'),
    ]);
    return { fmt, lint, staged: { '*': 'vp check --fix' } };
  } catch (error) {
    // Only a missing optional peer leaves the defaults: a preset that fails otherwise would silently drop the
    // guardrails it enforces.
    if (error instanceof Error && 'code' in error && error.code === 'ERR_MODULE_NOT_FOUND') {
      return { staged: { '*': ['bun lint --fix', 'bun fmt'] } };
    }
    throw error;
  }
};

/**
 * Configures a Nube project. `vp dev`, `vp build` and `vp test` get TanStack Router, React and the Worker
 * these options describe; `vp check`, `vp lint` and `vp fmt` load none of them.
 *
 * @example
 *   // nube.config.ts
 *   export default defineConfig({
 *     name: 'notebook',
 *     compatibilityDate: '2026-12-01',
 *     origin: 'https://notebook.example.com',
 *     tokens: { issuer: 'https://auth.example.com' },
 *     env: { DATABASE: bindings.hyperdrive({ id: 'YOUR_HYPERDRIVE_ID' }) },
 *   });
 *
 * @see [docs/reference/configuration.md](https://github.com/getarbol/nube/blob/main/docs/reference/configuration.md)
 */
export const defineConfig = ({ vite = {}, ...options }: NubeConfig): ViteUserConfigFnPromise =>
  defineViteConfig(async ({ command }) => {
    checkNode();
    warnUnguarded(vite.lint);
    return {
      // Vite takes it when the command names no mode.
      ...(command === 'build' ? { mode: defaultMode(options) } : {}),
      ...(await presets()),
      ...vite,
      plugins: lazyPlugins(async () => {
        const { nubePlugins } = await import('./plugins');
        return await nubePlugins(options, vite.plugins);
      }),
      [OPTIONS]: options,
    };
  });
