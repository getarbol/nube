#!/usr/bin/env node
/**
 * The `nube` command: creates projects, generates their routes and tools, links the Nube skill for coding
 * agents and writes `.nube/`. Vite+ owns development and builds; Cloudflare's `cf` deploys.
 */
import { basename, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { checkNode } from './node';
import { checkDirectory, runDev, WorkspaceError } from './workspace';

/** The help the command prints for `--help` or a usage mistake. */
const USAGE = [
  'Usage: nube init <new-directory> [--name <name>] [--no-web] [--no-mcp] [--no-monorepo]',
  '                                 [--payer [--authorizations]] [--package-manager bun|pnpm|npm]',
  '       nube gen route <method> <path> [--mcp | --tool <mcp_tool_name>] [--root <directory>]',
  '       nube gen tool <name> [--root <directory>]',
  "       nube gen cron <name> ['0 8 * * *'] [--root <directory>]",
  '       nube gen queue|workflow|durable-object <name> [--root <directory>]',
  '       nube gen email <address> [--root <directory>]',
  '       nube dev [app] [-- <vite options>]',
  '       nube skills [directory]',
  '       nube check [directory] [--mode <environment>] [--json]',
  '       nube prepare [directory] [--mode production|development|<environment>]',
  '       nube openapi [directory] [--mode <environment>] [--out <file>] [--check]',
  '       nube roles [directory] [--workos [--push]]',
  '       nube crons [directory] [--push]',
  '',
  'init      creates a workspace with its first app in apps/, or adds an app to the workspace it runs in: an API',
  '          whose greeting route is also an MCP tool, and a React app unless --no-web. --payer makes an integration',
  '          with a payer instead: who it covers and, with --authorizations, what it authorized.',
  'gen       writes one file: a route, whose handler you write, or an MCP tool, a cron, a queue consumer, a Workflow, a',
  '          Durable Object or an email handler that runs as it is, bound to env with its trigger declared.',
  "skills    links the installed Nube skill into the project's .agents and .claude skill folders.",
  'check     validates the full generated application. --json lists its routes and MCP tools, each with its file.',
  'prepare   writes .nube/ from nube.config.ts and the project files, as vp dev and vp build do.',
  'openapi   writes the OpenAPI document of the routes with openapi: true, openapi.json; --check fails if it changed.',
  'roles     says what each role of auth.ts may call. --workos says what the WorkOS environment of WORKOS_API_KEY lacks',
  '          of its scopes and roles, and fails if it lacks any; --push creates them there.',
  'crons     says which crons of the deployed Worker differ from those of its build, and fails if any does; --push',
  '          leaves it with those of the build. Run it after cf deploy, with the same credentials.',
  '',
  'Each command says what it did; with --json it prints that as JSON instead, for scripts.',
].join('\n');

/** How `prepare` names the modules of each convention it counts, one and many. */
const MODULES: Readonly<Record<string, readonly [string, string]>> = {
  routes: ['route', 'routes'],
  mcp: ['standalone MCP tool', 'standalone MCP tools'],
  plainRoutes: ['plain route', 'plain routes'],
  middleware: ['middleware module', 'middleware modules'],
  crons: ['cron', 'crons'],
  workflows: ['workflow', 'workflows'],
  queues: ['queue', 'queues'],
  email: ['email handler', 'email handlers'],
  'durable-objects': ['Durable Object', 'Durable Objects'],
  entrypoints: ['entrypoint', 'entrypoints'],
  app: ['app page', 'app pages'],
};

/** The modules `prepare` found, as a person reads them: `5 routes, 1 MCP tool`, or `no modules`. */
const modules = (counts: Readonly<Record<string, number>>): string => {
  const found = Object.entries(counts).flatMap(([kind, count]) => {
    const [one, many] = MODULES[kind] ?? [kind, kind];
    return count > 0 ? [`${count} ${count === 1 ? one : many}`] : [];
  });
  if (found.length === 0) {
    return 'no modules';
  }
  return found.join(', ');
};

/** A path as the person running the command reads it: relative to where they are. */
const shown = (path: string): string => relative(process.cwd(), path) || '.';

/** What every command takes; each reads those its usage names. */
const OPTIONS = {
  name: { type: 'string' },
  web: { type: 'boolean', default: true },
  mcp: { type: 'boolean' },
  monorepo: { type: 'boolean', default: true },
  payer: { type: 'boolean', default: false },
  authorizations: { type: 'boolean', default: false },
  'package-manager': { type: 'string', default: 'bun' },
  tool: { type: 'string' },
  root: { type: 'string', default: '.' },
  mode: { type: 'string' },
  out: { type: 'string' },
  check: { type: 'boolean', default: false },
  workos: { type: 'boolean', default: false },
  push: { type: 'boolean', default: false },
  json: { type: 'boolean', default: false },
  help: { type: 'boolean', default: false },
} as const;

/** The options as the arguments give them. */
type Flags = ReturnType<typeof parseArgs<{ options: typeof OPTIONS }>>['values'];

/** What a command did: a sentence for a person, and its details for `--json`. */
interface Report {
  details: object;
  sentence: string;
  /** Whether it found what it was asked to refuse, so the command exits with 1. */
  failed?: boolean;
}

/** A count and its noun: `1 operation`, `2 operations`. */
const counted = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`;

/** `nube check` */
const checkContract = async (
  [directory = '.']: readonly string[],
  { mode, json }: Flags,
): Promise<Report> => {
  checkDirectory(directory, [...(mode ? ['--mode', mode] : []), ...(json ? ['--json'] : [])]);
  const { checkProject } = await import('./project-check');
  const details = await checkProject(directory, mode);
  const { operations, routes, tools } = details;
  const published = routes.filter(({ openapi }) => openapi).length;
  return {
    details,
    sentence: `Checked ${counted(operations, 'operation')}, ${counted(tools.length, 'MCP tool')}, ${
      published || routes.length === 0
        ? `${counted(published, 'route')} in OpenAPI.`
        : 'no route in OpenAPI: one that says openapi: true is what an SDK or a gateway sees.'
    }`,
  };
};

/** `nube init` */
const init = async ([target]: readonly string[], flags: Flags): Promise<Report> => {
  if (!target) {
    throw new TypeError('Use nube init <new-directory> [--name <name>].');
  }
  const { scaffold, PACKAGE_MANAGERS } = await import('./create');
  const packageManager = PACKAGE_MANAGERS.find((supported) => supported === flags['package-manager']);
  if (!packageManager) {
    throw new TypeError('Use --package-manager bun, pnpm or npm.');
  }
  const name = flags.name ?? basename(resolve(target));
  const { mcp, web, monorepo, payer, authorizations } = flags;
  const details = scaffold(target, name, {
    mcp: mcp !== false,
    web,
    monorepo,
    payer,
    authorizations,
    packageManager,
  });
  const api = details.payer ? 'an integration with a payer' : 'an API';
  const serves = details.mcp ? `${api} and its MCP server` : api;
  const app = details.web ? ' with a web app' : '';
  return {
    details,
    sentence: `Created ${name} in ${shown(details.app)}/: ${serves}${app}.\n${details.next}`,
  };
};

/** `nube gen`: a route, a tool or a piece of the platform. */
const gen = async (
  [kind, ...args]: readonly string[],
  { root, mcp: isTool, tool }: Flags,
): Promise<Report> => {
  const { generatePiece, generateRoute, generateTool, isPieceKind } = await import('./generate');
  if (kind === 'route' && args.length === 2) {
    const [method = '', path = ''] = args;
    const details = generateRoute(root, method, path, tool ?? isTool);
    const { http, mcp, client } = details.serves;
    const sentence = [
      ...details.library.map(
        ({ file, names, isNew }) =>
          `${isNew ? 'Wrote' : 'Added to'} ${shown(file)}: ${new Intl.ListFormat('en').format(names)}.`,
      ),
      `Wrote ${shown(details.file)}. Its one contract serves:`,
      `  HTTP  ${http}`,
      mcp ? `  MCP   ${mcp}` : '  MCP   nothing yet: add mcp: true to publish it to agents',
      ...(client ? [`  App   ${client}, from #nube/client`] : []),
      `Write its description, input and output first, then ${details.calls ?? 'the handler'}.`,
    ].join('\n');
    return { details, sentence };
  }
  if (kind === 'tool' && args.length === 1) {
    const details = generateTool(root, args[0] ?? '');
    const sentence = [
      `Wrote ${shown(details.file)}: the MCP tool ${details.tool}, which only agents call.`,
      'When the app or another service needs it too, write a route with --mcp instead: one contract serves both.',
    ].join('\n');
    return { details, sentence };
  }
  if (
    kind !== undefined &&
    isPieceKind(kind) &&
    (args.length === 1 || (kind === 'cron' && args.length === 2))
  ) {
    const [name = '', schedule] = args;
    const details = generatePiece(root, kind, name, schedule);
    const next = details.next.map((line) => `  ${line}`);
    return { details, sentence: [`Wrote ${shown(details.file)}. It runs as it is:`, ...next].join('\n') };
  }
  throw new TypeError(
    'Use nube gen route <method> <path>, or nube gen tool, cron, queue, workflow, durable-object or email with a name.',
  );
};

/** `nube skills` */
const skills = async ([directory = '.']: readonly string[]): Promise<Report> => {
  const { linkAgentSkills } = await import('./skills');
  const linked = linkAgentSkills(directory);
  const sentence =
    linked.length > 0
      ? `Linked the Nube skill for coding agents: ${linked.join(', ')}.`
      : 'The Nube skill was already linked for coding agents.';
  return { details: { linked }, sentence };
};

/** `nube prepare` */
const prepare = async ([directory = '.']: readonly string[], { mode }: Flags): Promise<Report> => {
  const { prepareConfiguredProject } = await import('../config/project');
  const { project: details } = await prepareConfiguredProject(directory, mode);
  const state = details.changed ? 'Prepared' : 'Kept';
  return { details, sentence: `${state} .nube/ for ${details.mode}: ${modules(details.modules)}.` };
};

/** `nube openapi` */
const openapi = async ([directory = '.']: readonly string[], flags: Flags): Promise<Report> => {
  const { writeOpenApi } = await import('./openapi');
  const details = await writeOpenApi(directory, {
    ...(flags.out === undefined ? {} : { out: flags.out }),
    ...(flags.mode === undefined ? {} : { mode: flags.mode }),
    check: flags.check,
  });
  const file = shown(details.file);
  if (flags.check && details.changed) {
    const sentence = `${file} differs from what the routes declare; run nube openapi.`;
    return { details, sentence, failed: true };
  }
  const written = details.changed ? 'was written' : 'was current';
  const state = flags.check ? 'matches the routes' : written;
  return { details, sentence: `${file} ${state}: ${counted(details.operations, 'operation')}.` };
};

/** How much of an API key says which environment it belongs to, `sk_test_`, and nothing that is secret. */
const KEY_KIND = /^sk_[a-z]+_/v;

/** `nube roles` */
const roles = async ([directory = '.']: readonly string[], flags: Flags): Promise<Report> => {
  const { describeRoles, readAccess, rolesText } = await import('./roles');
  const { root, operations, declared } = await readAccess(directory, flags.mode);
  if (!flags.workos) {
    if (flags.push) {
      throw new TypeError('Use nube roles --workos --push.');
    }
    const details = describeRoles(operations, declared);
    return { details, sentence: rolesText(details) };
  }
  const { localVariable } = await import('./development');
  const key = localVariable(root, 'WORKOS_API_KEY');
  if (!key) {
    throw new TypeError(
      'Set WORKOS_API_KEY, in the environment or in .dev.vars, to an API key of the WorkOS environment.',
    );
  }
  const { changesText, compareWorkos, connectEnvironment, isCurrent, pushWorkos } =
    await import('./workos-roles');
  const environment = `the WorkOS environment of the key ${KEY_KIND.exec(key)?.[0] ?? ''}…`;
  const ask = connectEnvironment(key);
  const details = await compareWorkos(ask, declared);
  const listed = changesText(details);
  const said = listed ? `${listed}\n` : '';
  if (isCurrent(details)) {
    return { details, sentence: `${said}${environment} has every scope and role of auth.ts.` };
  }
  if (!flags.push) {
    const sentence = `${said}Not in ${environment}. Create it with nube roles --workos --push.`;
    return { details, sentence, failed: true };
  }
  await pushWorkos(ask, details);
  return { details, sentence: `${said}Created in ${environment}.` };
};

/** `nube crons` */
const crons = async ([directory = '.']: readonly string[], { push }: Flags): Promise<Report> => {
  const { compareCrons, cronChangesText, cronsClient, pushCrons, readBuiltCrons } = await import('./crons');
  const built = readBuiltCrons(directory);
  const ask = cronsClient(built, process.env);
  const changes = await compareCrons(ask, built);
  const details = { worker: built.worker, crons: built.crons, ...changes };
  const listed = cronChangesText(changes);
  if (!listed) {
    return { details, sentence: `${built.worker} has the crons of its build: ${built.crons.length}.` };
  }
  if (!push) {
    const sentence = `${listed}\n${built.worker} does not have the crons of its build. Run nube crons --push.`;
    return { details, sentence, failed: true };
  }
  await pushCrons(ask, built);
  return { details, sentence: `${listed}\nChanged in ${built.worker}.` };
};

/** Each command by its name. */
const COMMANDS = new Map(
  Object.entries({ check: checkContract, init, gen, skills, prepare, openapi, roles, crons }),
);

/** Runs the command the arguments name; an unknown or incomplete option is a refusal like any other. */
const main = async (): Promise<void> => {
  checkNode();
  if (process.argv[2] === 'dev' && !process.argv.slice(3).includes('--help')) {
    await runDev(process.argv.slice(3));
    return;
  }
  const { values: flags, positionals } = parseArgs({
    allowPositionals: true,
    allowNegative: true,
    options: OPTIONS,
  });
  const [name = '', ...rest] = positionals;
  if (flags.help) {
    console.info(USAGE);
    return;
  }
  const command = COMMANDS.get(name);
  if (!command) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const { details, sentence, failed } = await command(rest, flags);
  console.info(flags.json ? JSON.stringify(details) : sentence);
  if (failed) {
    process.exitCode = 1;
  }
};

try {
  await main();
} catch (error) {
  // A refusal or a usage mistake is a sentence for the developer, or JSON for a script that asked for it;
  // NUBE_DEBUG=1 shows the stack.
  const message = error instanceof Error ? error.message : String(error);
  if (process.argv.includes('--json')) {
    console.info(
      JSON.stringify({ error: message, ...(error instanceof WorkspaceError && error.diagnostic) }),
    );
  }
  console.error(process.env.NUBE_DEBUG ? error : `nube: ${message}`);
  process.exitCode = 1;
}
