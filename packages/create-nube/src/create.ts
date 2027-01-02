/**
 * What `create-nube` asks and does: the project's directory, whether it serves MCP, whether it is a web app
 * and whether it starts a monorepo, from the arguments or, in a terminal, from the person running it; then
 * `nube init` of the Nube release this package depends on, for the package manager that runs it, and what to
 * run next.
 */
import { basename, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

/** What a new project is: where it goes, its name and what it serves. */
export interface ProjectChoice {
  directory: string;
  name: string;
  mcp: boolean;
  web: boolean;
  /** Whether it starts a workspace with the app in `apps/`. Inside a workspace, the app joins it either way. */
  monorepo: boolean;
  /** Whether it is an integration with a payer, which is an API and an MCP server. */
  payer: boolean;
  /** Whether that integration also lists what the payer authorized. */
  authorizations: boolean;
}

/** Asks one question and answers what the person typed, or nothing for an empty answer. */
export type Ask = (question: string) => Promise<string>;

/** The help `--help` prints. */
export const USAGE = [
  'Usage: create-nube [directory] [--name <name>] [--no-web] [--no-mcp] [--no-monorepo] [--yes]',
  '       create-nube [directory] --payer [--authorizations] [--name <name>] [--no-monorepo] [--yes]',
  '',
  'Creates a Nube project: an API on Cloudflare Workers whose greeting route is also an MCP tool,',
  'and a React app, in a Bun and Vite+ workspace that more apps can join. Inside a workspace it',
  'adds the app to it: create-nube apps/laboratory. In a terminal it asks for what the arguments',
  'leave out; --yes takes the defaults: nube-app, with MCP, a web app and a workspace.',
  '',
  '--payer makes an integration with a payer: whether it covers a person and, with --authorizations,',
  'what it authorized. Its checks say what is left to write.',
].join('\n');

/** A yes-or-no answer, or the default for an empty one. */
const yes = (answer: string, fallback: boolean): boolean => {
  const word = answer.trim().toLowerCase();
  if (!word) {
    return fallback;
  }
  if (['y', 'yes'].includes(word)) {
    return true;
  }
  if (['n', 'no'].includes(word)) {
    return false;
  }
  throw new TypeError(`Answer yes or no, not ${answer.trim()}.`);
};

/**
 * The project the arguments describe, completed by `ask` for what they leave out unless it is undefined (no
 * terminal) or `--yes` takes the defaults. Undefined for `--help`.
 */
export const chooseProject = async (
  args: readonly string[],
  ask?: Ask,
): Promise<ProjectChoice | undefined> => {
  const { values, positionals } = parseArgs({
    args: [...args],
    allowPositionals: true,
    allowNegative: true,
    options: {
      name: { type: 'string' },
      web: { type: 'boolean' },
      mcp: { type: 'boolean' },
      monorepo: { type: 'boolean' },
      payer: { type: 'boolean', default: false },
      authorizations: { type: 'boolean', default: false },
      yes: { type: 'boolean', short: 'y', default: false },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help) {
    return undefined;
  }
  if (positionals.length > 1) {
    throw new TypeError('Name one directory for the project.');
  }
  const interactive = ask && !values.yes ? ask : undefined;
  const typed = positionals[0] === undefined ? await interactive?.('Project directory (nube-app): ') : '';
  const directory = positionals[0] ?? (typed?.trim() || 'nube-app');
  /** What an option says, else what the person answers, else yes. */
  const chosen = async (option: boolean | undefined, question: string): Promise<boolean> =>
    option ?? (interactive ? yes(await interactive(question), true) : true);
  const { payer, authorizations } = values;
  const mcp = await chosen(
    payer ? (values.mcp ?? true) : values.mcp,
    'Serve its routes to agents over MCP? (Y/n) ',
  );
  const web = await chosen(payer ? false : values.web, 'Add a React web app? (Y/n) ');
  const monorepo = await chosen(values.monorepo, 'Start a workspace that more apps can join? (Y/n) ');
  const name = values.name ?? basename(resolve(directory));
  return { directory, name, mcp, web, monorepo, payer, authorizations };
};

/** A package manager a project is created for. */
export type PackageManager = 'npm' | 'pnpm' | 'bun';

/**
 * The package manager that runs the command, from the user agent npm, pnpm and Bun give the commands they run
 * (`pnpm/12.30.1 npm/? node/v26.15.1 linux x64`); Bun for any other or none.
 */
export const packageManager = (userAgent = ''): PackageManager => {
  const [name] = userAgent.split('/');
  return name === 'pnpm' || name === 'npm' ? name : 'bun';
};

/** The arguments of `nube init` for a project installed with `manager`. */
export const initArguments = (
  { directory, name, mcp, web, monorepo, payer, authorizations }: ProjectChoice,
  chosenManager: PackageManager,
): string[] => [
  'init',
  directory,
  '--name',
  name,
  ...(web ? ['--web'] : ['--no-web']),
  ...(mcp ? [] : ['--no-mcp']),
  ...(monorepo ? [] : ['--no-monorepo']),
  ...(payer ? ['--payer'] : []),
  ...(authorizations ? ['--authorizations'] : []),
  '--package-manager',
  chosenManager,
];

/** What creating a project needs from where it runs: the person, in a terminal, the Nube CLI and output. */
export interface CreateIo {
  /** Asks the person running it; absent outside a terminal. */
  ask?: Ask | undefined;
  /** The user agent of the package manager that runs the command, `npm_config_user_agent`. */
  userAgent?: string | undefined;
  /** Runs `nube` with these arguments, throwing when it fails. */
  nube: (args: readonly string[]) => void;
  /** Shows text to the person. */
  print: (text: string) => void;
}

/**
 * Creates the project the arguments describe with `nube init`, then says what to run next; for `--help`,
 * shows the usage instead. `directory` is where the command runs.
 */
export const create = async (
  args: readonly string[],
  io: CreateIo,
  directory = process.cwd(),
): Promise<void> => {
  const choice = await chooseProject(args, io.ask);
  if (!choice) {
    io.print(USAGE);
    return;
  }
  const chosenManager = packageManager(io.userAgent);
  io.nube(initArguments(choice, chosenManager));
  const api = choice.payer ? 'an integration with a payer' : 'an API';
  const serves = choice.mcp ? `${api} and its MCP server` : api;
  io.print(
    [
      `Created ${choice.name}, ${serves}${choice.web ? ' with a web app' : ''}.`,
      '',
      `  cd ${relative(directory, resolve(directory, choice.directory))}`,
      `  ${chosenManager} install`,
      `  ${chosenManager} run verify`,
      `  ${chosenManager} run dev`,
      '',
      ...(choice.payer ? ['verify says what is left to write, and AGENTS.md how to write it.'] : []),
      'Set origin and tokens.issuer in nube.config.ts before deploying.',
      'Deploy with Workers Builds: README.md lists its build and deploy commands.',
    ].join('\n'),
  );
};
