/**
 * Keeps a project's generated `.nube/` modules in step with its files and with `nube.config.ts`, for the plugin and
 * for `nube prepare` alike.
 */
import { resolve } from 'node:path';

import { generateContract } from '../tooling/contract';
import { prepareProject } from '../tooling/prepare';
import { projectOptions } from './options';
import type { NubeOptions, Phase } from './options';
import { loadOptions } from './options-file';

/**
 * Writes the project's `.nube/` for a phase, `development` under `vp dev` alone, and the environment a build
 * names: the modules its Worker is built from, then the OpenAPI document, operation pages and typed client of
 * the application they compose. Answers what it found, and that application.
 */
export const generateProject = async (
  root: string,
  options: NubeOptions,
  phase: Phase,
  environment: string = phase
) => {
  const prepared = prepareProject(root, phase, projectOptions(root, options, phase, environment));
  const app = await generateContract(prepared);
  return { prepared, app };
};

/**
 * Prepares the project at `directory` for a mode, `development` or the environment a build names, as the CLI does: with
 * the pages' route tree, which Vite's plugin writes in `vp dev` and `vp build`.
 */
export const prepareConfiguredProject = async (directory: string, mode = 'production') => {
  const root = resolve(directory);
  const options = await loadOptions(root, mode);
  const phase = mode === 'development' ? 'development' : 'production';
  const { prepared, app } = await generateProject(root, options, phase, mode);
  if (prepared.webApp) {
    const { writeRouteTree } = await import('./web-app');
    await writeRouteTree(root);
  }
  // The build phase selects .prod files. Report the requested environment to people and JSON clients.
  return { project: { ...prepared, mode, forbiddenWords: options.forbiddenWords ?? [] }, app };
};
