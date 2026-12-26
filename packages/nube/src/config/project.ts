/**
 * A project as one process has it: prepared for a phase and an environment, and read again as its files change. The
 * plugin and the commands open it alike.
 */
import { relative, resolve } from 'node:path';

import { generateContract } from '../tooling/contract';
import { prepareProject, ROOT_MODULES } from '../tooling/prepare';
import { PROJECT_DIRECTORIES } from '../tooling/prepare/files';
import { projectOptions } from './options';
import type { NubeOptions, Phase } from './options';
import { defaultMode, loadOptions } from './options-file';

/** The root modules that complete the application, and `index.html`, which makes the project a web app. */
const ROOT_MODULE = new RegExp(`^(?:(?:${ROOT_MODULES.join('|')})\\.(?:ts|mts|js|mjs)|index\\.html)$`);

/** A project that is open: what its files said when they last passed, and how to read them again. */
export type OpenProject = Awaited<ReturnType<typeof openProject>>;

/**
 * Opens the project at `root` for a phase, `development` under `vp dev` alone, and the environment a build names. It
 * writes `.nube/`: the modules its Worker is built from, then the OpenAPI document, operation pages and typed client of the
 * application they compose.
 *
 * Whoever serves or builds the Worker and the web app reads their modules from here and never from `.nube/`, which holds what
 * the last command wrote: `nube check` beside `vp dev` writes the ones of production, and `vp dev` beside a build the ones that
 * admit the development token.
 */
export const openProject = async (
  root: string,
  options: NubeOptions,
  phase: Phase,
  environment: string = phase
) => {
  const readProject = async () => {
    const prepared = prepareProject(root, phase, projectOptions(root, options, phase, environment));
    const { app, files, generated } = await generateContract(prepared);
    return {
      prepared: { ...prepared, generated: new Map([...prepared.generated, ...generated]) },
      app,
      files: new Set(files),
    };
  };
  let current = await readProject();
  /** Whether `current` is what the files say: not while they are read again, nor while what they say is refused. */
  let settled = true;
  let last: Promise<unknown> = Promise.resolve();
  /** The reading that waits for the last one. It finds every change made until it starts, so they all share it. */
  let next: Promise<string[]> | undefined;

  const update = async () => {
    next = undefined;
    settled = false;
    const before = current.prepared.generated;
    current = await readProject();
    settled = true;
    return [...current.prepared.generated].flatMap(([module, text]) =>
      before.get(module) === text ? [] : [module]
    );
  };

  return {
    /** The project as it was last read. One that is refused stays as it was. */
    current: () => current,
    /** Reads it again, one reading at a time, and answers the generated modules that changed. */
    update: () => {
      next ??= last.then(update);
      last = next.catch(() => undefined);
      return next;
    },
    /**
     * Whether a file is one the application is made of, or may be: one of a directory or a root module Nube looks for, one
     * it imports, such as a schema of `lib/`, and any but a page while it is refused, since the file that corrects it may be new.
     */
    isSource: (file: string): boolean => {
      const [first = '', ...rest] = relative(root, file).split(/[\\/]/);
      return (
        (PROJECT_DIRECTORIES as readonly string[]).includes(first) ||
        (rest.length === 0 && ROOT_MODULE.test(first)) ||
        (settled ? current.files.has(file) : first !== 'app' && first !== '.nube')
      );
    },
  };
};

/**
 * Prepares the project at `directory` for the mode `stated`, `development` or the environment a build names, as the CLI
 * does: with the pages' route tree, which Vite's plugin writes in `vp dev` and `vp build`. None is the one a build takes.
 */
export const prepareConfiguredProject = async (directory: string, stated?: string) => {
  const root = resolve(directory);
  const options = await loadOptions(root, stated);
  const mode = stated ?? defaultMode(options);
  const phase = mode === 'development' ? 'development' : 'production';
  const project = await openProject(root, options, phase, mode);
  const { prepared, app } = project.current();
  if (prepared.webApp) {
    const { writeRouteTree } = await import('./web-app');
    await writeRouteTree(root);
  }
  const { generated: _, ...found } = prepared;
  // The build phase selects .prod files. Report the requested environment to people and JSON clients.
  return { project: { ...found, mode, forbiddenWords: options.forbiddenWords ?? [] }, app };
};
