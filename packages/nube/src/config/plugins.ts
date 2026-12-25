/**
 * The Vite plugins of a project: TanStack Router and React for a web app, Nube's own, which prepares `.nube/`,
 * and Cloudflare's, which builds, runs and deploys the Worker `nube.config.ts` describes.
 */
import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { cloudflare } from '@cloudflare/vite-plugin';
import type { ContainerConfig, WorkerConfig } from 'cf/config';
import type { Plugin, PluginOption } from 'vite';

import { workersStandIn } from '../tooling/create';
import { ensureDevelopmentToken } from '../tooling/development';
import { ROOT_MODULES } from '../tooling/prepare';
import type { PreparedProject } from '../tooling/prepare';
import { PROJECT_DIRECTORIES } from '../tooling/prepare/files';
import { environmentName } from './environments';
import { containerConfigs, developmentToken, servesWebApp, workerConfig } from './options';
import type { NubeOptions, Phase } from './options';
import { generateProject } from './project';
import { webAppPlugins } from './web-app';

/** Where Cloudflare's plugin serves the Local Explorer. */
const EXPLORER_PATH = '/cdn-cgi/local/explorer';

/** What Cloudflare's plugin deploys: the Worker and the Container applications its Durable Objects run. */
interface Deployment {
  worker: WorkerConfig;
  containers: ContainerConfig[];
}

/** The root modules that complete the application, and `index.html`, which makes the project a web app. */
const ROOT_MODULE = new RegExp(`^(?:(?:${ROOT_MODULES.join('|')})\\.(?:ts|mts|js|mjs)|index\\.html)$`);

/** Whether a changed file is one the project is prepared from. */
const isProjectFile = (root: string, file: string): boolean => {
  const [first = '', ...rest] = relative(root, file).split(/[\\/]/);
  const inProject =
    (PROJECT_DIRECTORIES as readonly string[]).includes(first) ||
    (rest.length === 0 && ROOT_MODULE.test(first));
  return inProject;
};

/**
 * What the Worker's configuration and exports follow from a prepared project: Cloudflare's plugin reads them as
 * the server starts, so only a restart applies a change to them.
 */
const workerShape = (prepared: PreparedProject): string => {
  const { webApp, mcp, plainRoutes, workflows, durableObjects, entrypoints, crons, queues, email, meter } =
    prepared;
  const classes = { workflows, durableObjects, entrypoints };
  return JSON.stringify({ webApp, mcp, plainRoutes, classes, crons, queues, email, meter });
};

/**
 * Nube's own plugin: prepares the project once before a command starts and again when one of its files
 * changes, and tells `deploy` the Worker that follows from it.
 */
const projectPlugin = (options: NubeOptions, deploy: (deployment: Deployment) => void): Plugin => {
  let root = process.cwd();
  let phase: Phase = 'production';
  let environment = 'production';
  let prepared: PreparedProject;
  /** The files that got a development token as the server started. */
  let tokenFiles: string[] = [];
  /** The environments already built: `--watch` builds one again from what the files say then. */
  const built = new Set<string>();
  /** The last file change, which Vite reports once for each of its environments. */
  let change: { timestamp: number; result: Promise<{ restart: boolean; changed: boolean }> } | undefined;

  const prepare = async () => {
    const previous = prepared;
    ({ prepared } = await generateProject(root, options, phase, environment));
    const restart = workerShape(previous) !== workerShape(prepared);
    return { restart, changed: prepared.changed };
  };

  return {
    name: 'nube',
    enforce: 'pre',
    async config(config, { command, isPreview, mode }) {
      root = resolve(config.root ?? root);
      if (existsSync(join(root, 'cloudflare.config.ts'))) {
        throw new TypeError('nube.config.ts configures the Worker: move cloudflare.config.ts into it.');
      }
      // Development is `vp dev`: a build or a preview is production, whatever its Vite mode, which names the
      // environment it is for.
      phase = command === 'serve' && !isPreview ? 'development' : 'production';
      environment = environmentName(phase, mode);
      const token = phase === 'development' && !process.env.VITEST && developmentToken(options);
      tokenFiles = token ? ensureDevelopmentToken(root, token.binding, servesWebApp(root)) : [];
      ({ prepared } = await generateProject(root, options, phase, environment));
      deploy({
        worker: workerConfig(root, options, prepared, { phase, environment }),
        containers: containerConfigs(root, options, environment),
      });
      // The browser and the Worker are built with this configuration. Vite would resolve it again for each, and prepare the
      // project again with it: three times in all.
      return { builder: { sharedConfigBuild: true } };
    },
    /** Points a person at Cloudflare's Local Explorer, whose own hint only a coding agent is shown. */
    configureServer(server) {
      const printUrls = server.printUrls.bind(server);
      server.printUrls = () => {
        printUrls();
        const [local] = server.resolvedUrls?.local ?? [];
        if (local) {
          server.config.logger.info(`  ➜  Traces, logs, crons and data: ${new URL(EXPLORER_PATH, local)}`);
        }
        if (tokenFiles.length) {
          server.config.logger.info(`  ➜  Wrote a development token to ${tokenFiles.join(' and ')}`);
        }
      };
    },
    // The Worker's build is minified unless the configuration says otherwise: a smaller upload, and less code
    // for each isolate to parse. Its source map still maps stack traces back to the sources.
    // A build has checked the application before it bundles it, in `generateProject`, so the Worker does not check it
    // again each time it starts.
    configEnvironment(name, config, { command }) {
      if (name === 'client') {
        return undefined;
      }
      return {
        ...(command === 'build' ? { define: { 'globalThis.NUBE_APPLICATION_CHECKED': 'true' } } : {}),
        build: { minify: config.build?.minify ?? true },
      };
    },
    async buildStart() {
      const { name } = this.environment;
      if (built.has(name)) {
        await prepare();
      }
      built.add(name);
      // Watching the project root would also observe generated output and can loop in build --watch.
      const directories = PROJECT_DIRECTORIES.map((directory) => join(root, directory));
      for (const path of [...prepared.files, ...directories.filter((directory) => existsSync(directory))]) {
        this.addWatchFile(path);
      }
    },
    hotUpdate: {
      order: 'pre',
      async handler({ file, server, timestamp }) {
        if (!isProjectFile(root, file)) {
          return;
        }
        // This hook receives create/update/delete before affected Worker modules are reloaded.
        // Throwing reports the discovery failure through Vite instead of loading a stale graph.
        const first = change?.timestamp !== timestamp;
        const current = change && !first ? change : { timestamp, result: prepare() };
        change = current;
        const { restart, changed } = await current.result;
        if (restart) {
          if (first) {
            await server.restart();
          }
          return [];
        }
        if (changed) {
          this.environment.hot.send({ type: 'full-reload' });
        }
      },
    },
  };
};

/**
 * A Worker as Cloudflare's plugin reads it once parsed, where an export names its container: `config` answers the
 * parsed form, and `cf/config` exports no parser.
 */
const containerNames = (worker: WorkerConfig): WorkerConfig => {
  const { exports } = worker as { exports?: Record<string, { container?: unknown }> };
  if (!exports) {
    return worker;
  }
  const entries = Object.entries(exports).map(([name, value]) => {
    const { container } = value;
    if (
      container &&
      typeof container === 'object' &&
      'name' in container &&
      typeof container.name === 'string'
    ) {
      return [name, { ...value, container: container.name }];
    }
    return [name, value];
  });
  const workerExports = Object.fromEntries(entries);
  return { ...worker, exports: workerExports } as WorkerConfig;
};

/** The plugins of a `plugins` option, which Vite takes nested, empty or still loading. */
const flattened = async (option: PluginOption): Promise<Plugin[]> => {
  const loaded = await option;
  if (!loaded) {
    return [];
  }
  if (!Array.isArray(loaded)) {
    return [loaded];
  }
  const nested = await Promise.all(loaded.map(flattened));
  return nested.flat();
};

/** Every plugin of the project `options` configure, and the project's `own`, which come last. */
export const nubePlugins = async (options: NubeOptions, own: PluginOption = []): Promise<PluginOption[]> => {
  let deployment: Deployment | undefined;
  const project = projectPlugin(options, (described) => {
    deployment = described;
  });
  const added = await flattened(own);
  // Under Vitest a project's tests import the generated application in Node: Cloudflare's plugin, which would
  // run them in workerd's dev environment, stays out, and `cloudflare:workers` is a stand-in whose classes
  // keep the context and bindings a test constructs them with.
  if (process.env.VITEST) {
    const testing: Plugin = {
      name: 'nube:test',
      config: () => ({
        resolve: { alias: { 'cloudflare:workers': workersStandIn() } },
        test: { server: { deps: { inline: [/@arbol-ai\/nube/] } } },
      }),
    };
    return [project, testing, ...added];
  }
  const web = servesWebApp(process.cwd()) ? webAppPlugins(added) : [];
  const worker = cloudflare({
    remoteBindings: options.remoteBindings ?? true,
    // Cloudflare's default looks for a free port and takes it later, so two apps started together claim the same one.
    inspectorPort: options.inspectorPort ?? 0,
    config(loaded) {
      if (!deployment) {
        throw new TypeError('Nube has not prepared its Worker configuration.');
      }
      const { containers } = deployment;
      const customized = { ...loaded, worker: containerNames(deployment.worker), containers };
      return customized as typeof loaded;
    },
  });
  return [...web, project, worker, ...added];
};
