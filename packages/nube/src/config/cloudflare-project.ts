/** Cloudflare's project configuration, from the same source files and options that Vite builds. */
import { AsyncLocalStorage } from 'node:async_hooks';
import { existsSync, realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { CloudflareConfig, ConfigContext } from 'cf/config';
import type { Plugin } from 'vite';

import { refuse } from '../core/internal/checks';
import type { selectDeployment } from './options';
import { checkPreviewMode, defaultMode, loadOptions } from './options-file';

/** Identifies the bridge across module loaders. */
const PROJECT = Symbol.for('nube.cloudflare.project');

/** The project's Worker and Containers for one Vite invocation. */
export interface PreparedCloudflare {
  root: string;
  config: ReturnType<typeof selectDeployment>;
  native: boolean;
}

/** A config hook can run alongside another project's in the same Node process. */
const preparing = new AsyncLocalStorage<PreparedCloudflare | undefined>();

/** A separate Worker declaration would override Nube's settings when Cloudflare reads the file. */
export const hasCloudflareProject = async (root: string): Promise<boolean> => {
  const file = join(root, 'cloudflare.config.ts');
  if (!existsSync(file)) {
    return false;
  }
  const url = pathToFileURL(file);
  url.searchParams.set('mtime', String(statSync(file).mtimeMs));
  const bridge = (await import(url.href)) as { default?: { [PROJECT]?: string } };
  refuse(
    bridge.default?.[PROJECT] !== realpathSync(root),
    'nube.config.ts configures the Worker: use cloudflareConfig(import.meta.dirname) in cloudflare.config.ts.',
  );
  return true;
};

/**
 * Cloudflare loads its config inside its Vite hook. It gives that file the mode, but only Vite knows whether
 * it is serving.
 */
export const withPreparedWorker = (
  plugin: Plugin,
  prepared: () => PreparedCloudflare | undefined,
): Plugin => {
  const hook = plugin.config;
  if (!hook) {
    return plugin;
  }
  const { handler, ...options } = typeof hook === 'function' ? { handler: hook } : hook;
  return {
    ...plugin,
    config: {
      ...options,
      handler(...args) {
        return preparing.run(prepared(), () => handler.apply(this, args));
      },
    },
  };
};

/**
 * The default export of cloudflare.config.ts. Resolves the project relative to that file, including in a
 * workspace. Reading the configuration does not change the generated Worker or run its application code.
 *
 * @example
 *   // cloudflare.config.ts
 *   export default cloudflareConfig(import.meta.dirname);
 *
 * @see [docs/reference/configuration.md](https://github.com/getarbol/nube/blob/main/docs/reference/configuration.md)
 */
export const cloudflareConfig = (root: string): ((context: ConfigContext) => Promise<CloudflareConfig>) => {
  const directory = realpathSync(root);
  const describe = async ({ isPreview, mode }: ConfigContext): Promise<CloudflareConfig> => {
    const prepared = preparing.getStore();
    if (prepared?.root === directory) {
      return prepared.config;
    }
    const { prepareProject } = await import('../tooling/prepare');
    const { selectDeployment, projectOptions } = await import('./options');
    const options = await loadOptions(root, mode);
    const environment = mode ?? (isPreview ? 'preview' : defaultMode(options));
    checkPreviewMode(environment, isPreview);
    // The serving Vite plugin supplies its development-only token. Reading a configuration for a build or
    // another Cloudflare command, even with --mode development, describes a deployable Worker.
    const phase = 'production';
    const discovered = prepareProject(root, phase, projectOptions(root, options, phase, environment), {
      write: false,
    });
    return selectDeployment(root, options, discovered, { phase, environment });
  };
  return Object.assign(describe, { [PROJECT]: directory });
};
