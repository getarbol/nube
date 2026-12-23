/**
 * `@arbol-ai/nube/config`: `nube.config.ts` configures the whole project with `defineConfig`: the application,
 * the Cloudflare Worker that serves it and what the project adds to Vite+. `vite.config.ts` only re-exports it,
 * because Vite+ looks for its configuration under that name.
 */
import { defineConfig as defineViteConfig, lazyPlugins } from 'vite-plus';
import type { UserConfig, ViteUserConfigFnPromise } from 'vite-plus';

import type { NubeOptions } from './options';
import { OPTIONS } from './options-file';

export { accountSecret } from './options';
export type { EnvironmentOptions, NubeOptions, TokenOptions } from './options';

/** What `nube.config.ts` states: the application, the Worker's settings and what the project adds to Vite+. */
export interface NubeConfig extends NubeOptions {
  /**
   * What the project adds to Vite+: more `plugins`, `server`, `test`, `run` tasks. Its `fmt`, `lint` or `staged`
   * replaces Nube's, and a React plugin among its `plugins` replaces the one a web app gets.
   */
  vite?: UserConfig;
}

/** Nube's lint and format presets, or Vite+'s own defaults in a project without their optional packages. */
const presets = async (): Promise<Pick<UserConfig, 'fmt' | 'lint'>> => {
  try {
    const [{ default: fmt }, { default: lint }] = await Promise.all([
      import('@arbol-ai/nube/oxfmt'),
      import('@arbol-ai/nube/oxlint'),
    ]);
    return { fmt, lint: { ...lint, options: { typeAware: false } } };
  } catch (error) {
    // Only a missing optional peer leaves the defaults: a preset that fails otherwise would silently drop the
    // guardrails it enforces.
    if (error instanceof Error && 'code' in error && error.code === 'ERR_MODULE_NOT_FOUND') {
      return {};
    }
    throw error;
  }
};

/**
 * Configures a Nube project. `vp dev`, `vp build` and `vp test` get TanStack Router, React and Cloudflare's
 * Vite plugin, with the Worker these options describe; `vp check`, `vp lint` and `vp fmt` read their settings
 * without loading any of them.
 */
export const defineConfig = ({ vite = {}, ...options }: NubeConfig): ViteUserConfigFnPromise =>
  defineViteConfig(async () => ({
    ...(await presets()),
    staged: { '*': 'vp check --fix' },
    ...vite,
    plugins: lazyPlugins(async () => {
      const { nubePlugins } = await import('./plugins');
      return await nubePlugins(options, vite.plugins);
    }),
    [OPTIONS]: options,
  }));
