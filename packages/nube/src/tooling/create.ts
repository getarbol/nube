/**
 * `nube init`: a new app from the starter template, with the MCP server and the web app unless asked not to.
 * It starts a monorepo, joins the workspace it is created in or stands alone.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import { isKebabCase } from '../core/internal/checks';
import { ensureDevelopmentToken } from './development';
import { linkAgentSkills } from './skills';
import { formatJson, layTemplate } from './templates';

/** The package managers a project can be created for. */
export const PACKAGE_MANAGERS = ['bun', 'pnpm', 'npm'] as const;

/** A package manager a project can be created for. */
type PackageManager = (typeof PACKAGE_MANAGERS)[number];

/** What a new project holds besides the API: the MCP server, on by default, and a web app. */
export interface ScaffoldOptions {
  /**
   * Whether it is an integration with a payer, with what is left to write marked in it. It is an API and an
   * MCP server, with no web app.
   */
  payer?: boolean;
  /** Whether that integration also lists what the payer authorized. */
  authorizations?: boolean;
  /** Whether a route is also an MCP tool and `mcp/instructions.md` describes the server; true by default. */
  mcp?: boolean;
  /** Whether the project is a web app, with `index.html` and React pages in `app/`; true by default. */
  web?: boolean;
  /**
   * Whether it starts a Bun workspace with the app in `apps/<name>`; true by default. An app created inside a
   * workspace joins that one instead.
   */
  monorepo?: boolean;
  /**
   * The package manager that installs the project; Bun by default. pnpm gets a `pnpm-workspace.yaml` that
   * decides the dependencies' build scripts, without which pnpm 11 and later stop the install.
   */
  packageManager?: PackageManager;
}

/** A starter layer: its template directory and the files of the layers below that it removes, by their path. */
interface Layer {
  template: string;
  removes?: RegExp;
}

/** The Nube package's own directory: the nearest one above this module with a package.json. */
export const packageDirectory = (): string => {
  let directory = import.meta.dirname;
  while (!existsSync(join(directory, 'package.json'))) {
    const parent = dirname(directory);
    if (parent === directory) {
      throw new Error('Found no package.json above the Nube CLI.');
    }
    directory = parent;
  }
  return directory;
};

/** The path of this package's stand-in for `cloudflare:workers`: built, or its source in this repository. */
export const workersStandInFile = (): string => {
  const own = packageDirectory();
  const built = join(own, 'dist/config/cloudflare-workers.js');
  if (existsSync(built)) {
    return built;
  }
  return join(own, 'src/config/cloudflare-workers.ts');
};

/** A package.json, as far as a new project reads and writes it. */
interface Manifest {
  packageManager?: string;
  workspaces?: readonly string[] | { packages?: readonly string[] };
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  overrides?: Record<string, string>;
  engines?: Record<string, string>;
}

/** A directory's package.json, or undefined. */
const readManifest = (directory: string): Manifest | undefined => {
  const file = join(directory, 'package.json');
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf-8')) as Manifest) : undefined;
};

/**
 * The globs of a workspace's packages, as its package.json or `pnpm-workspace.yaml` lists them; none for no
 * workspace.
 */
export const workspaceGlobs = (directory: string): readonly string[] => {
  const workspaces = readManifest(directory)?.workspaces;
  const pnpm = join(directory, 'pnpm-workspace.yaml');
  if (existsSync(pnpm)) {
    const [, listed = ''] = /^packages:\n((?:[ \t]*-.*\n?)+)/mv.exec(readFileSync(pnpm, 'utf-8')) ?? [];
    return [...listed.matchAll(/-\s*['"]?([^'"\s#]+)/gv)].map(([, glob = '']) => glob);
  }
  return workspaces && 'packages' in workspaces
    ? (workspaces.packages ?? [])
    : ((workspaces as readonly string[] | undefined) ?? []);
};

/** The nearest workspace above a directory, or undefined. */
const workspaceAbove = (directory: string): string | undefined => {
  const parent = dirname(directory);
  if (parent === directory) {
    return undefined;
  }
  return workspaceGlobs(parent).length > 0 ? parent : workspaceAbove(parent);
};

/** What each wildcard of a glob stands for: a folder, or any below it. */
const WILDCARDS: Readonly<Record<string, string>> = { '*': String.raw`[^\/]+`, '**': '.+' };

/** Refuses an app its workspace would not install: one no glob of the workspace names. */
const checkMembership = (workspace: string, directory: string): void => {
  const path = relative(workspace, directory);
  const globs = workspaceGlobs(workspace);
  const named = globs.some((glob) => {
    const parts = glob.replaceAll(/^\.\/|\/$/gv, '').split(/(\*+)/v);
    const pattern = parts.map((part) => WILDCARDS[part] ?? RegExp.escape(part));
    return new RegExp(`^${pattern.join('')}$`, 'v').test(path);
  });
  if (!named) {
    throw new TypeError(
      `${path} is in none of the workspace's folders, ${globs.join(', ')}: create it in one of them.`,
    );
  }
};

/** What belongs to the repository rather than to one of its apps. */
const isRepositoryFile = (path: string): boolean =>
  /^(?:\.github|\.vite-hooks)\/|^(?:\.gitignore|AGENTS\.md|CLAUDE\.md|pnpm-workspace\.yaml)$/v.test(path);

/** The entries of `fields` whose names `kept` does not have. */
const without = (fields: Record<string, string> = {}, kept: Record<string, string> = {}) =>
  Object.fromEntries(Object.entries(fields).filter(([name]) => !Object.hasOwn(kept, name)));

/** An app's package.json in a workspace, whose root holds the tools, the overrides, the hooks and the lint. */
const memberManifest = (
  app: Manifest,
  tools: Record<string, string>,
  workspaceManager?: string,
): Manifest => {
  const own = without(app.devDependencies, tools);
  const member: Manifest = {
    ...app,
    ...(workspaceManager && { packageManager: workspaceManager }),
    scripts: {
      ...without(app.scripts, { check: '', fix: '', typecheck: '' }),
      prepare: 'nube prepare',
    },
    devDependencies: own,
  };
  const rootOnly = new Set([
    'overrides',
    'engines',
    ...(workspaceManager?.startsWith('bun@') ? [] : ['packageManager']),
    ...(Object.keys(own).length > 0 ? [] : ['devDependencies']),
  ]);
  return Object.fromEntries(Object.entries(member).filter(([field]) => !rootOnly.has(field)));
};

/** Writes a new project's files, the pre-commit hook as a program. */
const writeFiles = (root: string, files: ReadonlyMap<string, string>): void => {
  for (const [path, text] of files) {
    const target = resolve(root, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text, { flag: 'wx', mode: path.startsWith('.vite-hooks/') ? 0o755 : 0o666 });
  }
};

/** What `bun install` is in each package manager's words, for the files a person reads. */
const COMMANDS: Record<PackageManager, { run: string; exec: string; create: string }> = {
  bun: { run: 'bun run', exec: 'bunx', create: 'bun create nube' },
  pnpm: { run: 'pnpm run', exec: 'pnpm exec', create: 'pnpm create nube' },
  npm: { run: 'npm run', exec: 'npx', create: 'npm create nube@latest' },
};

/** How to run an installed tool with the package manager the workspace declares. */
export const projectExecutor = (root: string): string[] => {
  const packageManager = readManifest(root)?.packageManager?.split('@')[0];
  const declared = PACKAGE_MANAGERS.find((candidate) => candidate === packageManager);
  if (declared) {
    return COMMANDS[declared].exec.split(' ');
  }
  if (existsSync(join(root, 'pnpm-workspace.yaml')) || existsSync(join(root, 'pnpm-lock.yaml'))) {
    return ['pnpm', 'exec'];
  }
  return existsSync(join(root, 'bun.lock')) ? ['bunx'] : ['npx'];
};

/** What AGENTS.md says the repository is: a workspace, or one app. */
const ABOUT = {
  workspace: [
    'A Bun and Vite+ workspace: each folder of `apps/` is one Cloudflare Worker on Nube with a `nube.config.ts` of its',
    'own, and `packages/` holds the code apps share. Tools, lint, format, hooks and CI are declared once, at the root.',
    "The paths below are an app's: run commands from its folder. An app never imports another app: it calls it over a",
    'Service Binding, and shares types through `packages/`.',
  ].join('\n'),
  app: 'One Cloudflare Worker on Nube: its API, its MCP tools and, in `app/`, its web app.',
};

/** The rules of an integration, which its layer names apart from those of the repository. */
const PAYER_RULES = 'AGENTS.payer.md';

/** Puts them in `AGENTS.md`: the app's own in a workspace, and after the repository's when it is one app. */
const placePayerRules = (app: Map<string, string>, repository: Map<string, string>, isAlone: boolean) => {
  const rules = app.get(PAYER_RULES) ?? '';
  app.delete(PAYER_RULES);
  if (isAlone) {
    repository.set('AGENTS.md', `${repository.get('AGENTS.md') ?? ''}\n${rules}`);
    return;
  }
  app.set('AGENTS.md', rules);
  app.set('CLAUDE.md', repository.get('CLAUDE.md') ?? '');
};

/** The layers of a project, from the one that every project has to those its options add. */
const chooseLayers = ({
  mcp,
  web,
  payer,
  authorizations,
  packageManager = 'bun',
}: ScaffoldOptions): Layer[] => {
  const layers: (Layer & { isLaid: boolean })[] = [
    { template: 'project', isLaid: true },
    { template: 'mcp', isLaid: mcp !== false },
    // index.html's app answers `/`, which the API starter's plain route answered.
    { template: 'web', isLaid: web !== false, removes: /^routes\/index\.get\.ts$/v },
    // A payer's integration has an operation of its own in the place of the greeting.
    { template: 'payer', isLaid: payer === true, removes: /greeting/v },
    { template: 'authorizations', isLaid: authorizations === true },
    { template: 'bun', isLaid: packageManager === 'bun' },
    // Only for pnpm: Vite Plus takes a pnpm-workspace.yaml for a pnpm project, even beside another lockfile.
    { template: 'pnpm', isLaid: packageManager === 'pnpm' },
  ];
  return layers.filter(({ isLaid }) => isLaid);
};

/** The app's files and the repository's, from the starter's layers. */
const starterFiles = (
  name: string,
  options: ScaffoldOptions,
  { monorepo, root }: { monorepo: boolean; root: string },
) => {
  const own = packageDirectory();
  const packageManager = options.packageManager ?? 'bun';
  // A new project starts on the release that scaffolds it.
  const { version } = JSON.parse(readFileSync(join(own, 'package.json'), 'utf-8')) as { version: string };
  const placeholders: Record<string, string> = {
    __PROJECT_NAME__: name,
    __ABOUT__: monorepo ? ABOUT.workspace : ABOUT.app,
    __NUBE_VERSION__: version,
    __RUN__: COMMANDS[packageManager].run,
    __EXEC__: COMMANDS[packageManager].exec,
    __CREATE__: COMMANDS[packageManager].create,
    __PACKAGE_MANAGER__: packageManager,
    __CI_INSTALL__: packageManager === 'bun' ? 'bun' : 'vp',
    // Where the repository's own files are, from the app's.
    __ROOT__: root ? `${root}/` : '',
    // The greeting route is a tool too when the project serves MCP: one contract, both surfaces.
    __MCP_EXPECTATION__:
      options.mcp === false
        ? 'expect(list.mcp).toBeUndefined();'
        : "expect(list.mcp?.name).toBe('list_greetings');",
    __MCP_TOOL__: options.mcp === false ? '' : '  mcp: true,\n',
  };
  const hook = readFileSync(join(own, 'skills/nube/hooks/pre-commit'), 'utf-8');
  const files = new Map([['.vite-hooks/pre-commit', hook]]);
  for (const { template, removes } of chooseLayers(options)) {
    for (const path of [...files.keys()].filter((written) => removes?.test(written))) {
      files.delete(path);
    }
    layTemplate(files, join(own, 'templates', template), placeholders);
  }
  const repository = new Map([...files].filter(([path]) => isRepositoryFile(path)));
  const app = new Map([...files].filter(([path]) => !isRepositoryFile(path)));
  if (options.payer) {
    placePayerRules(app, repository, root === '');
  }
  if (monorepo) {
    layTemplate(repository, join(own, 'templates/workspace'), placeholders);
  }
  return { app, repository, version };
};

/**
 * Moves what every app shares from the app's package.json to the workspace's, which the workspace then
 * installs once.
 */
const shareTools = (app: Map<string, string>, repository: Map<string, string>, version: string): void => {
  const manifest = JSON.parse(app.get('package.json') ?? '{}') as Manifest;
  const root = JSON.parse(repository.get('package.json') ?? '{}') as Manifest;
  const webApp = Object.keys(manifest.devDependencies ?? {}).filter((tool) =>
    tool.startsWith('@types/react'),
  );
  const tools = without(manifest.devDependencies, Object.fromEntries(webApp.map((tool) => [tool, ''])));
  const workspace = {
    ...root,
    // The root loads Nube's lint plugin, and links its skill.
    devDependencies: { ...tools, '@arbol-ai/nube': version },
    overrides: manifest.overrides,
    engines: manifest.engines,
    ...(manifest.packageManager && { packageManager: manifest.packageManager }),
  };
  repository.set('package.json', `${formatJson(workspace)}\n`);
  app.set('package.json', `${formatJson(memberManifest(manifest, tools, manifest.packageManager))}\n`);
  const pnpm = repository.get('pnpm-workspace.yaml');
  if (pnpm !== undefined) {
    repository.set('pnpm-workspace.yaml', `packages:\n  - 'apps/*'\n  - 'packages/*'\n\n${pnpm}`);
  }
};

/** What to run once the files are there. */
const nextSteps = (packageManager: PackageManager, app: string, isPayer: boolean): string => {
  const verify = isPayer ? `verify, which says what is left to write in ${app || 'it'},` : `verify`;
  return `Run ${packageManager} install, then ${packageManager} run ${verify} and ${packageManager} run dev. Set origin and tokens.issuer in ${join(app, 'nube.config.ts')} before deploying.`;
};

/** The options as the starter's layers take them: an integration with a payer is an API and an MCP server. */
const readOptions = (options: ScaffoldOptions): ScaffoldOptions => {
  if (options.authorizations && !options.payer) {
    throw new TypeError('The authorizations are those of a payer: use --payer with --authorizations.');
  }
  if (options.payer && options.mcp === false) {
    throw new TypeError('Agents ask a payer too: an integration made with --payer serves MCP.');
  }
  return options.payer ? { ...options, web: false } : options;
};

/**
 * Writes a new app into a directory that does not exist yet. `mcp`, `web` and `monorepo` leave out a part
 * when they are false, and `payer` makes an integration with one. Inside a workspace it writes the app
 * alone.
 */
export const scaffold = (directory: string, name: string, given: ScaffoldOptions = {}) => {
  const options = readOptions(given);
  // One kebab-case name serves as the package, the Worker and the scope namespace.
  if (!isKebabCase(name, { min: 2, max: 41 })) {
    throw new TypeError('Use a lowercase kebab-case project name of 2 to 41 characters.');
  }
  const target = resolve(directory);
  if (existsSync(target)) {
    throw new Error('Choose a new directory; existing projects are never overwritten.');
  }
  const joined = workspaceAbove(target);
  const monorepo = joined === undefined && options.monorepo !== false;
  const root = joined ?? target;
  const app = monorepo ? join(root, 'apps', name) : target;
  const {
    app: appFiles,
    repository,
    version,
  } = starterFiles(name, options, {
    monorepo,
    root: relative(app, root),
  });
  if (joined !== undefined) {
    checkMembership(joined, target);
    const { dependencies, devDependencies, packageManager } = readManifest(joined) ?? {};
    const manifest = JSON.parse(appFiles.get('package.json') ?? '{}') as Manifest;
    const member = memberManifest(manifest, { ...dependencies, ...devDependencies }, packageManager);
    appFiles.set('package.json', `${formatJson(member)}\n`);
  }
  if (monorepo) {
    shareTools(appFiles, repository, version);
    const tools = appFiles.get('bunfig.toml');
    if (tools !== undefined) {
      repository.set('bunfig.toml', tools);
    }
  }
  if (joined === undefined) {
    writeFiles(root, repository);
  }
  writeFiles(app, appFiles);
  // Git ignores both files, and only `vp dev` declares the binding.
  ensureDevelopmentToken(app, 'DEVELOPMENT_TOKEN', options.web !== false);
  return {
    directory: root,
    app,
    monorepo,
    workspace: joined,
    mcp: options.mcp !== false,
    web: options.web !== false,
    payer: options.payer === true,
    skills: joined === undefined ? linkAgentSkills(root) : [],
    next: nextSteps(options.packageManager ?? 'bun', relative(root, app), options.payer === true),
  };
};
