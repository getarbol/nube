/**
 * The Vite plugins of a project: TanStack Router and React for a web app, Nube's own, which prepares `.nube/`,
 * and Cloudflare's, which builds, runs and deploys the Worker `nube.config.ts` describes.
 */
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { cloudflare } from '@cloudflare/vite-plugin';
import type { ContainerConfig, WorkerConfig } from 'cf/config';
import type { Plugin, PluginOption } from 'vite';

import { workersStandIn } from '../tooling/create';
import { ensureDevelopmentToken } from '../tooling/development';
import type { PreparedProject } from '../tooling/prepare';
import { PROJECT_DIRECTORIES } from '../tooling/prepare/files';
import { environmentName, PREVIEWS } from './environments';
import { containerConfigs, developmentToken, servesWebApp, workerConfig } from './options';
import type { NubeOptions, Phase } from './options';
import { buildAsPreview, buildsPreview } from './options-file';
import { openProject } from './project';
import type { OpenProject } from './project';
import { webAppPlugins } from './web-app';
import { sizeNotice } from './worker-size';

/** Where Cloudflare's plugin serves the Local Explorer. */
const EXPLORER_PATH = '/cdn-cgi/local/explorer';

/** What Cloudflare's plugin deploys: the Worker and the Container applications its Durable Objects run. */
interface Deployment {
  worker: WorkerConfig;
  containers: ContainerConfig[];
}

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
  let project: OpenProject;
  /** The Worker that `deploy` was told of. */
  let shape: string;
  /** The files that got a development token as the server started. */
  let tokenFiles: string[] = [];
  /** The environments already built: `--watch` builds one again from what the files say then. */
  const built = new Set<string>();
  /** The last file change, which Vite reports once for each of its environments. */
  let change: { timestamp: number; result: Promise<string[]> } | undefined;

  return {
    name: 'nube',
    enforce: 'pre',
    async config(config, { command, isPreview, mode }) {
      const root = resolve(config.root ?? process.cwd());
      if (existsSync(join(root, 'cloudflare.config.ts'))) {
        throw new TypeError('nube.config.ts configures the Worker: move cloudflare.config.ts into it.');
      }
      // Development is `vp dev`: a build or a preview is production, whatever its Vite mode, which names the
      // environment it is for.
      const phase: Phase = command === 'serve' && !isPreview ? 'development' : 'production';
      const environment = environmentName(phase, mode);
      if (command === 'build' && environment === PREVIEWS) {
        buildAsPreview();
      } else if (command === 'build' && environment === 'production' && buildsPreview()) {
        throw new TypeError(
          'nube.config.ts: this Preview would be built with the bindings, the secrets and the issuer of production. Declare environments: { preview: {} }, which refuses what reaches production until you say what Previews use, and build with no --mode or with --mode preview.'
        );
      }
      const token = phase === 'development' && !process.env.VITEST && developmentToken(options);
      tokenFiles = token ? ensureDevelopmentToken(root, token.binding, servesWebApp(root)) : [];
      project = await openProject(root, options, phase, environment);
      const { prepared } = project.current();
      shape = workerShape(prepared);
      deploy({
        worker: workerConfig(root, options, prepared, { phase, environment }),
        containers: containerConfigs(root, options, environment),
      });
      // The browser and the Worker are built with this configuration. Vite would resolve it again for each, and prepare the
      // project again with it: three times in all. A plugin that cannot serve both asks for that with `false`.
      return {
        builder: { sharedConfigBuild: config.builder?.sharedConfigBuild ?? true },
        // Another Worker of this machine calls this one at its own address, over a Service Binding.
        server: { allowedHosts: [new URL(options.origin).hostname] },
      };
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
    // The Worker is minified unless the configuration says otherwise, and its source map still finds the sources. The
    // build has checked the application, so the Worker does not check it again.
    configEnvironment(name, config, { command }) {
      if (name === 'client') {
        return undefined;
      }
      return {
        ...(command === 'build' ? { define: { 'globalThis.NUBE_APPLICATION_CHECKED': 'true' } } : {}),
        build: { minify: config.build?.minify ?? true },
      };
    },
    writeBundle(_, bundle) {
      const notice = this.environment.name === 'client' ? undefined : sizeNotice(Object.values(bundle));
      if (notice) {
        this.environment.logger.info(notice);
      }
    },
    load: {
      filter: { id: /\/\.nube\// },
      handler: (id) => project.current().prepared.generated.get(id),
    },
    async buildStart() {
      const { name } = this.environment;
      if (built.has(name)) {
        await project.update();
      }
      built.add(name);
      const { directory: root, files } = project.current().prepared;
      // Watching the project root would also observe generated output and can loop in build --watch.
      const directories = PROJECT_DIRECTORIES.map((directory) => join(root, directory));
      for (const path of [...files, ...directories.filter((directory) => existsSync(directory))]) {
        this.addWatchFile(path);
      }
    },
    hotUpdate: {
      order: 'pre',
      async handler({ file, modules, server, timestamp }) {
        // Whoever wrote it, this server loads the one it has.
        if (project.current().prepared.generated.has(file)) {
          return [];
        }
        if (!project.isSource(file)) {
          return undefined;
        }
        // This hook receives create/update/delete before affected Worker modules are reloaded.
        // Throwing reports the discovery failure through Vite instead of loading a stale graph.
        const first = change?.timestamp !== timestamp;
        const current = change && !first ? change : { timestamp, result: project.update() };
        change = current;
        const changed = await current.result;
        if (workerShape(project.current().prepared) !== shape) {
          if (first) {
            await server.restart();
          }
          return [];
        }
        const { moduleGraph } = this.environment;
        return [...modules, ...changed.flatMap((id) => [...(moduleGraph.getModulesByFile(id) ?? [])])];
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
  // Under Vitest a project's tests run in Node, without Cloudflare's plugin and with a stand-in for
  // `cloudflare:workers`.
  if (process.env.VITEST) {
    const testing: Plugin = {
      name: 'nube:test',
      config: () => ({
        resolve: { alias: { 'cloudflare:workers': workersStandIn() } },
        test: { server: { deps: { inline: [/@arbol-ai\/nube/] } } },
      }),
    };
    // Tests that watch read what `vp dev` writes beside them.
    const { load: _, ...tested } = project;
    return [tested, testing, ...added];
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
