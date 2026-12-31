/**
 * How the `nube` command reads a project's configuration: through `vite.config.ts`, as every `vp` command
 * does, so both always follow the same options, and without loading a plugin.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { NubeOptions } from './options';

/** Where `defineConfig` leaves the project's options in the configuration it returns. */
export const OPTIONS = Symbol.for('nube.options');

/** The file a project configures itself in. */
const NUBE_CONFIG = 'nube.config.ts';

/** What `vite.config.ts` holds in every project. */
const BRIDGE = "export { default } from './nube.config';";

/** The variable that tells Cloudflare's Vite plugin to build a Worker Preview, which `cf deploy` then refuses. */
const PREVIEW_BUILD = 'CLOUDFLARE_PREVIEW_BUILD';

/** Whether this command builds a Worker Preview. */
export const buildsPreview = (): boolean => process.env[PREVIEW_BUILD] === 'true';

/** Refuses production's settings when Cloudflare asks for a Preview. */
export const checkPreviewMode = (mode: string, preview: boolean): void => {
  if (preview && mode === 'production') {
    throw new TypeError(
      'nube.config.ts: this Preview would be built with the bindings, the secrets and the issuer of production. Declare environments: { preview: {} }, which refuses what reaches production until you say what Previews use, and build with no --mode or with --mode preview.',
    );
  }
};

/** Makes what this command builds a Worker Preview. Cloudflare's plugin has no option for it. */
export const buildAsPreview = (): void => {
  process.env[PREVIEW_BUILD] = 'true';
};

/**
 * The mode of a command that names none: `preview` when it builds a Worker Preview of a project that declares
 * that environment, and `production` otherwise.
 */
export const defaultMode = ({ environments }: NubeOptions): string =>
  buildsPreview() && environments?.preview ? 'preview' : 'production';

/** The options `nube.config.ts` states for the project at `root`. */
export const loadOptions = async (root: string, mode = 'production'): Promise<NubeOptions> => {
  if (!existsSync(join(root, NUBE_CONFIG))) {
    throw new TypeError(
      `Found no ${NUBE_CONFIG} in ${root}. Configure the project there: export default defineConfig({ origin, compatibilityDate }), with defineConfig from @arbol-ai/nube/config.`,
    );
  }
  const { loadUserConfig } = await import('vite-plus/config');
  const configEnv = { command: 'build', mode, isSsrBuild: false, isPreview: false } as const;
  const loaded = await loadUserConfig({ cwd: root, configEnv });
  const options = (loaded?.config as { [OPTIONS]?: NubeOptions } | undefined)?.[OPTIONS];
  if (!options) {
    throw new TypeError(`vite.config.ts must hold exactly this line, so vp reads ${NUBE_CONFIG}: ${BRIDGE}`);
  }
  return options;
};
