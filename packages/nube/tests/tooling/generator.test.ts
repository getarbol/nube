import { afterEach, describe, expect, it } from 'bun:test';
/**
 * The project generator: `prepareProject` turns a project's files into the modules of `.nube/` by parsing
 * them, never running them, and refuses a project whose generated or web directories are symlinks, which
 * would write or serve wherever the link leads. `scaffold` lays out a new project that prepares as it is.
 * Each test works in a directory of its own under the system's temporary directory and removes it.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { packageDirectory, projectExecutor, scaffold } from '../../src/tooling/create';
import { ensureDevelopmentToken } from '../../src/tooling/development';
import { generatePiece, generateRoute } from '../../src/tooling/generate';
import { prepareProject } from '../../src/tooling/prepare';
import type { ProjectOptions } from '../../src/tooling/prepare';

const ORIGIN = 'https://notes.example.com';
/** The modules every prepared project has, which the Worker, its entry and its tests load. */
const GENERATED = [
  'app.ts',
  'base.ts',
  'config.ts',
  'entry.ts',
  'env.d.ts',
  'http.ts',
  'register.d.ts',
  'worker.ts',
];

/** The temporary directories the tests made, removed after each test. */
const made: string[] = [];
afterEach(() => {
  for (const directory of made.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

/** A new empty directory under the system's temporary directory. */
const temporaryDirectory = (): string => {
  const directory = mkdtempSync(join(tmpdir(), 'nube-generator-'));
  made.push(directory);
  return directory;
};

/** Writes `text` at `path` below `root`, with the folders it needs. */
const write = (root: string, path: string, text: string): void => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};

/** A route module as a project writes it; discovery only parses it. */
const route = (description: string, extra = ''): string =>
  [
    "import { defineHandler, t } from '@arbol-ai/nube';",
    '',
    'export default defineHandler({',
    `  description: ${JSON.stringify(description)},`,
    "  permissions: ['notes:notes:read'],",
    extra,
    '  input: { noteId: t.String() },',
    '  output: t.Object({ noteId: t.String() }, { additionalProperties: false }),',
    '  handler: ({ input }) => ({ noteId: input.noteId }),',
    '});',
    '',
  ].join('\n');

/** What `nube.config.ts` would configure for the notes project. */
const options = (
  overrides: { webApp?: boolean; production?: Record<string, unknown> } = {},
): ProjectOptions => ({
  application: {
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1.0.0',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
  },
  worker: { http: { basePath: '/api', healthPath: '/health' }, webApp: overrides.webApp ?? false },
  env: { production: overrides.production ?? {}, development: {} },
});

/** A project with one route, `GET /v1/notes/{noteId}`. */
const notesProject = (): string => {
  const root = temporaryDirectory();
  write(root, 'routes/v1/notes/[noteId].get.ts', route('Read one note.'));
  return root;
};

/** A generated module's text. */
const generated = (root: string, name: string) => readFileSync(join(root, '.nube', name), 'utf-8');

describe('prepareProject', () => {
  it('writes the modules of .nube/', () => {
    const root = notesProject();
    const prepared = prepareProject(root, 'production', options());
    expect(prepared.changed).toBe(true);
    expect(prepared.modules.routes).toBe(1);
    for (const name of GENERATED) {
      expect(existsSync(join(root, '.nube', name)), name).toBe(true);
    }
    expect(generated(root, 'entry.ts')).toContain("export { default } from './worker';");
    expect(generated(root, 'config.ts')).toContain(JSON.stringify(ORIGIN));
  });

  it("names a route file's operation and path from the file's name", () => {
    const root = notesProject();
    write(root, 'routes/v1/notes/index.get.ts', route('List notes.'));
    prepareProject(root, 'production', options());
    const app = generated(root, 'app.ts');
    expect(app).toMatch(
      /bindRoute\(base, route_\d+, \{ method: "GET", path: "\/v1\/notes\/\{noteId\}", name: "getNote" \}\)/v,
    );
    expect(app).toMatch(
      /bindRoute\(base, route_\d+, \{ method: "GET", path: "\/v1\/notes", name: "listNotes" \}\)/v,
    );
    expect(app).toContain('import route_0 from "../routes/v1/notes/[noteId].get";');
  });

  it('answers a route outside a version at the path of its file, beside the API', () => {
    const root = notesProject();
    const receive = 'export default () => new Response(null, { status: 204 });\n';
    write(root, 'routes/hooks/lab-results.post.ts', receive);
    write(root, 'routes/hooks/(providers)/lab-results.get.ts', receive);
    write(root, 'routes/index.get.ts', receive);
    write(root, 'routes/webhooks/$provider/$account.post.ts', receive);
    const prepared = prepareProject(root, 'production', options());
    expect(prepared.plainRoutes).toEqual(['/', '/hooks/lab-results', '/webhooks/{provider}/{account}']);
    expect(prepared.modules).toMatchObject({ routes: 1, plainRoutes: 4 });
    expect(generated(root, 'worker.ts')).toMatch(
      /"\/hooks\/lab-results": \{ GET: plain_route_\d, POST: plain_route_\d \}/v,
    );
    // It is no operation: no token, no contract, no client.
    expect(generated(root, 'app.ts')).not.toContain('lab-results');
    // nube gen reads the API's files alone.
    expect(generateRoute(root, 'post', '/v1/notes').path).toBe('/v1/notes');
  });

  it.each<[string, string, string, RegExp]>([
    [
      'an API route left out of its version, which would answer without a token',
      'routes/notes/index.get.ts',
      route('List notes.'),
      /routes\/notes\/index\.get\.ts declares an API route outside a version: move it below routes\/v1\//v,
    ],
    [
      'a path of its own the Worker answers',
      'routes/health.get.ts',
      'export default () => {};\n',
      /answers \/health itself/v,
    ],
    ["the API's own path", 'routes/api/index.get.ts', 'export default () => {};\n', /answers \/api itself/v],
    [
      'a parameter in the first segment',
      'routes/$page.get.ts',
      'export default () => {};\n',
      /starts with a fixed segment, such as/v,
    ],
    [
      'a parameter that could take a version of the API',
      'routes/api/$page.get.ts',
      'export default () => {};\n',
      /answers \/api\/\{page\} itself/v,
    ],
    [
      'a file without a method',
      'routes/status.ts',
      'export default () => {};\n',
      /Name a route file by its method/v,
    ],
    [
      'middleware that would wrap nothing',
      'routes/hooks/_middleware.ts',
      'export default {};\n',
      /wraps no API route/v,
    ],
    [
      'the pages/ folder of an earlier version',
      'pages/hooks/lab-results.post.ts',
      'export default () => {};\n',
      /move pages\/hooks\/lab-results\.post\.ts to routes\/hooks\/lab-results\.post\.ts/v,
    ],
  ])('refuses %s', (_, file, text, message) => {
    const root = notesProject();
    write(root, file, text);
    expect(() => prepareProject(root, 'production', options())).toThrow(message);
  });

  it('reports nothing changed when the project is prepared again unchanged', () => {
    const root = notesProject();
    expect(prepareProject(root, 'production', options()).changed).toBe(true);
    const before = Object.fromEntries(GENERATED.map((name) => [name, generated(root, name)]));
    expect(prepareProject(root, 'production', options()).changed).toBe(false);
    for (const name of GENERATED) {
      expect(generated(root, name), name).toBe<unknown>(before[name]);
    }
    // A new route is a change.
    write(root, 'routes/v1/notes/index.get.ts', route('List notes.'));
    expect(prepareProject(root, 'production', options()).changed).toBe(true);
  });

  it('generates a Worker that exports no service entrypoint', () => {
    const root = notesProject();
    prepareProject(root, 'production', options());
    const worker = generated(root, 'worker.ts');
    expect(worker).toContain('export default worker.handler;');
    expect(worker).not.toMatch(/\bGatewayService\b/v);
    expect(worker).not.toMatch(/\bexport\b[^\n]*\bService\b/v);
    expect(worker).not.toContain('NubeTasks');
  });

  it('exports the task store when the project binds NUBE_TASKS', () => {
    const root = notesProject();
    const tasks = { type: 'durable-object', worker: 'notes', exportName: 'NubeTasks' };
    prepareProject(root, 'production', options({ production: { NUBE_TASKS: tasks } }));
    expect(generated(root, 'worker.ts')).toContain('export const NubeTasks = worker.tasks;');
  });

  it('mounts the MCP transport when a route is also a tool', () => {
    const root = temporaryDirectory();
    write(root, 'routes/v1/notes/[noteId].get.ts', route('Read one note.', "  mcp: 'get_note',"));
    expect(prepareProject(root, 'production', options()).mcp).toBe(true);
    expect(generated(root, 'worker.ts')).toContain("import { mcp } from '@arbol-ai/nube/mcp';");
    expect(generated(root, 'http.ts')).toContain('transports: [mcp(');
    const plain = notesProject();
    expect(prepareProject(plain, 'production', options()).mcp).toBe(false);
    expect(generated(plain, 'http.ts')).not.toContain('mcp');
  });

  it('serves the skills of a bucket, alone or beside what mcp/ holds', () => {
    const root = notesProject();
    const project = options();
    const withBucket = {
      ...project,
      application: { ...project.application, mcp: { skillsBucket: 'SKILLS' } },
    };
    expect(prepareProject(root, 'production', withBucket).mcp).toBe(true);
    expect(generated(root, 'config.ts')).toContain('"skillsBucket"');
    write(root, 'mcp/instructions.md', 'Use the notes tools.\n');
    prepareProject(root, 'production', withBucket);
    expect(generated(root, 'base.ts')).toContain('mcp: { ...mcp, ...application.mcp }');
  });

  it('joins meter.ts to the application and types the features it lists', () => {
    const root = notesProject();
    write(
      root,
      'meter.ts',
      [
        "import { defineMeter } from '@arbol-ai/nube/meter';",
        "export default defineMeter({ features: ['lookups', 'ai_tokens'], send: async () => {} });",
        '',
      ].join('\n'),
    );
    expect(prepareProject(root, 'production', options()).meter).toBe(true);
    const base = generated(root, 'base.ts');
    expect(base).toContain("import { defineMeter } from '@arbol-ai/nube/meter';");
    expect(base).toContain('meter: defineMeter(meter)');
    expect(base).not.toContain('application.meter');
    const register = generated(root, 'register.d.ts');
    expect(register).toContain('import type { MeterFeatures }');
    expect(register).toContain('meter: MeterFeatures<typeof meter>;');
    // A project without meter.ts loads nothing of the meter entry.
    const plain = notesProject();
    expect(prepareProject(plain, 'production', options()).meter).toBe(false);
    expect(generated(plain, 'base.ts')).not.toContain('@arbol-ai/nube/meter');
    expect(generated(plain, 'register.d.ts')).not.toContain('MeterFeatures');
  });

  it('types permissions by the Scope auth.ts exports, and by nothing without one', () => {
    const root = notesProject();
    write(
      root,
      'auth.ts',
      "import { defineScopes } from '@arbol-ai/nube';\nexport const Scope = defineScopes('notes', { notes: ['read'] });\n",
    );
    prepareProject(root, 'production', options());
    const register = generated(root, 'register.d.ts');
    expect(register).toContain('import type { Scope } from "../auth";');
    expect(register).toContain('scopes: typeof Scope;');
    // An auth.ts that names no Scope, and a project without one, register no scopes.
    write(root, 'auth.ts', 'export const policy = 1;\n');
    prepareProject(root, 'production', options());
    expect(generated(root, 'register.d.ts')).not.toContain('scopes:');
    const plain = notesProject();
    prepareProject(plain, 'production', options());
    expect(generated(plain, 'register.d.ts')).not.toContain('scopes:');
  });

  it('admits callers by the default export of auth.ts, its own or one it passes on', () => {
    const scope = "export const Scope = { NOTES_READ: 'notes:notes:read' };\n";
    const root = notesProject();
    const base = (text: string) => {
      write(root, 'auth.ts', text);
      prepareProject(root, 'production', options());
      return generated(root, 'base.ts');
    };
    expect(base(scope)).not.toContain('defineAuth');
    for (const entry of ['export default {};\n', "export { default } from '@acme/identity';\n"]) {
      expect(base(scope + entry)).toContain('import auth from "../auth";');
      expect(generated(root, 'base.ts')).toContain('...defineAuth(auth)');
      expect(generated(root, 'register.d.ts')).toContain('scopes: typeof Scope;');
    }
    // It is part of the application, so it cannot import what is generated from it.
    expect(() => base("import '#nube/app';\nexport default {};\n")).toThrow(
      'generated-module cycle in auth.ts',
    );
  });

  it('refuses the file that said who enters before, since a service would admit nobody by it', () => {
    const root = notesProject();
    write(root, 'verifier.ts', 'export default {};\n');
    expect(() => prepareProject(root, 'production', options())).toThrow(
      'verifier.ts is not read: its default export goes in auth.ts, beside Scope.',
    );
  });

  it('joins the Feature features.ts exports to the application and types requires by it', () => {
    const root = notesProject();
    write(
      root,
      'features.ts',
      [
        "import { defineFeatures, fromClaims } from '@arbol-ai/nube';",
        "export const Feature = defineFeatures({ features: { ANALYTICS: 'analytics' }, resolve: fromClaims });",
        '',
      ].join('\n'),
    );
    prepareProject(root, 'production', options());
    const base = generated(root, 'base.ts');
    expect(base).toContain('import { Feature } from "../features";');
    expect(base).toContain('features: Feature');
    const register = generated(root, 'register.d.ts');
    expect(register).toContain('import type { Feature } from "../features";');
    expect(register).toContain('features: typeof Feature;');
    // A project without features.ts registers none.
    const plain = notesProject();
    prepareProject(plain, 'production', options());
    expect(generated(plain, 'base.ts')).not.toContain('Feature');
    expect(generated(plain, 'register.d.ts')).not.toContain('features:');
  });

  it('joins policy.ts to the application and types access by the resources it names', () => {
    const root = notesProject();
    write(
      root,
      'policy.ts',
      [
        "import { definePolicy } from '@arbol-ai/nube';",
        "export default definePolicy({ resources: { note: ['read'] }, provider: { evaluate: () => true } });",
        '',
      ].join('\n'),
    );
    prepareProject(root, 'production', options());
    const base = generated(root, 'base.ts');
    expect(base).toContain('import policy from "../policy";');
    expect(base).toContain('policy: definePolicy(policy)');
    const register = generated(root, 'register.d.ts');
    expect(register).toContain('import type policy from "../policy";');
    expect(register).toContain('policy: typeof policy;');
    const plain = notesProject();
    prepareProject(plain, 'production', options());
    expect(generated(plain, 'base.ts')).not.toContain('definePolicy');
  });

  it('refuses a features.ts that exports no Feature', () => {
    const root = notesProject();
    write(root, 'features.ts', 'export const features = { ANALYTICS: "analytics" };\n');
    expect(() => prepareProject(root, 'production', options())).toThrow(
      'features.ts names the features an organization can have enabled: export const Feature = defineFeatures({ features, resolve }).',
    );
  });

  it('preserves the configured queue when joining meter.ts', () => {
    const root = notesProject();
    write(root, 'meter.ts', "export default { features: ['lookups'], send: async () => {} };\n");
    const queued = options();
    queued.application.meter = { queue: { binding: 'NUBE_USAGE', name: 'notes-usage' } };
    prepareProject(root, 'production', queued);
    expect(generated(root, 'base.ts')).toContain('meter: { ...application.meter, ...defineMeter(meter) }');
  });

  it('refuses a meter queue without meter.ts', () => {
    const queued = options();
    queued.application.meter = { queue: { binding: 'NUBE_USAGE', name: 'notes-usage' } };
    expect(() => prepareProject(notesProject(), 'production', queued)).toThrow(
      /add meter\.ts with defineMeter/v,
    );
  });

  it('joins capture.ts, and removes mcp.ts once mcp/ is gone', () => {
    const root = notesProject();
    write(
      root,
      'capture.ts',
      "import { defineCapture } from '@arbol-ai/nube/capture';\nexport default defineCapture({ send: async () => undefined });\n",
    );
    write(root, '.nube/mcp.ts', 'export const mcp = {};\n');
    prepareProject(root, 'production', options());
    const base = generated(root, 'base.ts');
    expect(base).toContain('capture: defineCapture(capture)');
    expect(existsSync(join(root, '.nube/mcp.ts'))).toBe(false);
  });

  it('refuses a .nube directory that is a symlink, and writes nothing through it', () => {
    const root = notesProject();
    const elsewhere = temporaryDirectory();
    symlinkSync(elsewhere, join(root, '.nube'), 'dir');
    expect(() => prepareProject(root, 'production', options())).toThrow(/symlink/v);
    expect(readdirSync(elsewhere)).toStrictEqual([]);
  });

  it('refuses a web app without TanStack Router routes', () => {
    const root = notesProject();
    write(root, 'index.html', '<!doctype html>');
    expect(() => prepareProject(root, 'production', options({ webApp: true }))).toThrow(
      /TanStack Router.*app\/routes\/__root\.tsx/v,
    );
    expect(existsSync(join(root, '.nube'))).toBe(false);
    write(root, 'app/routes/__root.tsx', 'export const Route = {};\n');
    expect(prepareProject(root, 'production', options({ webApp: true })).webApp).toBe(true);
  });

  it('refuses a web app whose app or public directory is a symlink', () => {
    for (const directory of ['app', 'public']) {
      const root = notesProject();
      const elsewhere = temporaryDirectory();
      symlinkSync(elsewhere, join(root, directory), 'dir');
      expect(() => prepareProject(root, 'production', options({ webApp: true })), directory).toThrow(
        /symlink/v,
      );
      expect(existsSync(join(root, '.nube')), directory).toBe(false);
    }
  });

  it('refuses a routes directory or a route module that is a symlink', () => {
    const linkedFolder = temporaryDirectory();
    const routes = temporaryDirectory();
    write(routes, 'v1/notes/[noteId].get.ts', route('Read one note.'));
    symlinkSync(routes, join(linkedFolder, 'routes'), 'dir');
    expect(() => prepareProject(linkedFolder, 'production', options())).toThrow(/symlink/v);

    const linkedFile = notesProject();
    const source = join(temporaryDirectory(), 'list.get.ts');
    writeFileSync(source, route('List notes.'));
    symlinkSync(source, join(linkedFile, 'routes/v1/notes/index.get.ts'));
    expect(() => prepareProject(linkedFile, 'production', options())).toThrow(/symlink/v);
  });

  it('names the files of two routes that match one path, and says what to rename', () => {
    const root = notesProject();
    write(root, 'routes/v1/$collection/archive.get.ts', route('Read what is archived.'));
    expect(() => prepareProject(root, 'production', options())).toThrow(
      'routes/v1/$collection/archive.get.ts (GET /v1/{collection}/archive) and routes/v1/notes/[noteId].get.ts (GET /v1/notes/{noteId}) both match /v1/notes/archive, so nothing says which one answers. Rename one: two routes differ in their length, or in a segment that both write.',
    );
  });

  it('keeps the previous output when a later prepare is refused', () => {
    const root = notesProject();
    prepareProject(root, 'production', options());
    const app = generated(root, 'app.ts');
    // A route file must name its method.
    write(root, 'routes/v1/notes/archive.ts', route('Archive a note.'));
    expect(() => prepareProject(root, 'production', options())).toThrow(/method/v);
    expect(generated(root, 'app.ts')).toBe(app);
  });
});

/**
 * The starter's pre-commit hook comes from the package's copy of the skill, which `bun run build` writes and
 * Git ignores: without a build there is nothing to scaffold from.
 */
const built = existsSync(join(packageDirectory(), 'skills/nube/hooks/pre-commit'));

describe('nube gen route', () => {
  it('writes one contract and says every surface it serves', () => {
    const root = notesProject();
    const api = generateRoute(root, 'get', '/v1/reports/{reportId}', 'get_report');
    expect(api.serves).toEqual({ http: 'GET /api/v1/reports/{reportId}', mcp: 'get_report' });
    expect(readFileSync(api.file, 'utf-8')).toContain("mcp: 'get_report'");
    const listed = generateRoute(root, 'get', '/v1/reports', true);
    expect(listed.serves.mcp).toBe('list_reports');
    expect(readFileSync(listed.file, 'utf-8')).toContain('  mcp: true,\n');
    // A project with a web app calls it through the generated client.
    write(root, 'index.html', '<div id="root"></div>');
    const calls = [
      ['patch', '/v1/reports/{reportId}'],
      ['get', '/v1/task-lists'],
      ['get', '/v1/{tenant}/reports'],
    ].map(([method = '', path = '']) => generateRoute(root, method, path).serves.client);
    expect(calls).toEqual([
      'api.reports.update({ reportId })',
      'api.taskLists.list({})',
      "api['{tenant}'].listReports({ tenant })",
    ]);
  });

  it('writes the routes of a resource as the conventions have them, on one id and one schema', () => {
    const root = temporaryDirectory();
    write(root, 'package.json', '{ "imports": { "#lib/*": "./lib/*.ts" } }');
    const files = [
      ['get', '/v1/task-lists'],
      ['post', '/v1/task-lists'],
      ['get', '/v1/task-lists/{listId}'],
      ['delete', '/v1/task-lists/{listId}'],
      ['post', '/v1/task-lists/{listId}/archive'],
      ['get', '/v1/projects/{projectId}/task-lists'],
    ].map(([method = '', path = '']) => generateRoute(root, method, path));
    expect(files.map(({ file }) => file.slice(root.length + 1))).toEqual([
      'routes/v1/task-lists/index.get.ts',
      'routes/v1/task-lists/index.post.ts',
      'routes/v1/task-lists/$listId.get.ts',
      'routes/v1/task-lists/$listId.delete.ts',
      'routes/v1/task-lists/$listId/archive.post.ts',
      'routes/v1/projects/$projectId/task-lists/index.get.ts',
    ]);
    // The first one writes the folder of the resource, and each adds what it needs at the end.
    expect(files.map(({ library }) => library.flatMap(({ names }) => names))).toEqual([
      ['TaskListId', 'TaskList', 'ListTaskLists', 'listTaskLists'],
      ['CreateTaskList', 'createTaskList'],
      ['getTaskList'],
      ['DeletedTaskList', 'deleteTaskList'],
      ['archiveTaskList'],
      ['ListProjectTaskLists', 'listProjectTaskLists'],
    ]);
    const written = ['lib/task-lists/schemas.ts', 'lib/task-lists/task-lists.ts'].map((file) =>
      join(root, file),
    );
    const texts = [...written, ...files.map(({ file }) => file)].map((file) => readFileSync(file, 'utf-8'));
    expect(texts.join('\n')).toMatchSnapshot();
  });

  it('adds to a resource and leaves what its author wrote as it is', () => {
    const root = temporaryDirectory();
    write(root, 'package.json', '{ "imports": { "#lib/*": "./lib/*.ts" } }');
    generateRoute(root, 'get', '/v1/notes');
    const file = join(root, 'lib/notes/notes.ts');
    const own = `import type { Context, Static as Known } from '@arbol-ai/nube';

import type { Note } from './schemas';

/** Mine. */
export const createNote = async ({ auth }: Context, title: string): Promise<Note> => save(auth, title);
`;
    writeFileSync(file, own);
    // A function that is there is called, and not written again.
    expect(generateRoute(root, 'post', '/v1/notes').library.flatMap(({ names }) => names)).toEqual([
      'CreateNote',
    ]);
    expect(readFileSync(file, 'utf-8')).toBe(own);
    generateRoute(root, 'get', '/v1/notes/{noteId}/versions');
    generateRoute(root, 'get', '/v1/notes/{noteId}');
    const extended = readFileSync(file, 'utf-8');
    // One name more in an import of its author, and one function more below theirs.
    expect(extended.startsWith(own.replace('{ Note }', '{ Note, NoteId }'))).toBe(true);
    expect(extended).toContain(
      'export const getNote = (_context: Context, _noteId: NoteId): Promise<Note> => {',
    );
  });

  it('imports no name twice, whatever way its author imports it', () => {
    const root = temporaryDirectory();
    write(root, 'package.json', '{ "imports": { "#lib/*": "./lib/*.ts" } }');
    generateRoute(root, 'get', '/v1/notes');
    const file = join(root, 'lib/notes/notes.ts');
    writeFileSync(
      file,
      "import { type Context, sliceList } from '@arbol-ai/nube';\nimport { NoteId, type Note } from './schemas';\n",
    );
    generateRoute(root, 'get', '/v1/notes/{noteId}');
    const extended = readFileSync(file, 'utf-8');
    expect(extended.match(/^import .*$/gmv)).toEqual([
      "import { type Context, sliceList } from '@arbol-ai/nube';",
      "import { NoteId, type Note } from './schemas';",
    ]);
    expect(extended).toContain('export const getNote');
  });

  it('writes nothing when a module of the resource does not parse or is a symlink', () => {
    const root = temporaryDirectory();
    write(root, 'package.json', '{ "imports": { "#lib/*": "./lib/*.ts" } }');
    generateRoute(root, 'get', '/v1/notes');
    const file = join(root, 'lib/notes/notes.ts');
    writeFileSync(file, 'export const listNotes = (;\n');
    expect(() => generateRoute(root, 'post', '/v1/notes')).toThrow(/^lib\/notes\/notes\.ts:1:/v);
    const elsewhere = join(temporaryDirectory(), 'notes.ts');
    writeFileSync(elsewhere, '');
    rmSync(file);
    symlinkSync(elsewhere, file);
    expect(() => generateRoute(root, 'post', '/v1/notes')).toThrow(/symlink: lib\/notes\/notes\.ts/v);
    expect(existsSync(join(root, 'routes/v1/notes/index.post.ts'))).toBe(false);
    expect(readFileSync(join(root, 'lib/notes/schemas.ts'), 'utf-8')).not.toContain('CreateNote');
    expect(readFileSync(elsewhere, 'utf-8')).toBe('');
  });

  it('keeps a resource of one file in it, until somebody divides it', () => {
    const root = temporaryDirectory();
    write(root, 'package.json', '{ "imports": { "#lib/*": "./lib/*.ts" } }');
    const own =
      "import { defineId, t } from '@arbol-ai/nube';\n\nexport const NoteId = defineId('note');\nexport const Note = t.Object({});\n";
    write(root, 'lib/notes.ts', own);
    const { file } = generateRoute(root, 'post', '/v1/notes');
    expect(readFileSync(file, 'utf-8')).toContain(
      "import { createNote, CreateNote, Note } from '#lib/notes';",
    );
    expect(readFileSync(join(root, 'lib/notes.ts'), 'utf-8')).toContain(
      'export const createNote = (_context: Context',
    );
    expect(existsSync(join(root, 'lib/notes'))).toBe(false);
  });

  it('takes the id of what a resource is under from the module that has it', () => {
    const root = temporaryDirectory();
    write(root, 'package.json', '{ "imports": { "#lib/*": "./lib/*.ts" } }');
    generateRoute(root, 'get', '/v1/projects');
    generateRoute(root, 'get', '/v1/projects/{projectId}/tasks');
    const under = readFileSync(join(root, 'lib/tasks/schemas.ts'), 'utf-8');
    expect(under).toContain("import { ProjectId } from '#lib/projects/schemas';");
    expect(under).toContain('projectId: ProjectId.schema');
    expect(under).not.toContain('t.String(');
  });

  it('takes the id of a resource from its folder, and writes no second one', () => {
    const root = temporaryDirectory();
    write(root, 'package.json', '{ "imports": { "#lib/*": "./lib/*.ts" } }');
    const schemas = "export const NoteId = defineId('note');\nexport const Note = t.Object({});\n";
    write(root, 'lib/notes/schemas.ts', schemas);
    const { file } = generateRoute(root, 'delete', '/v1/notes/{noteId}');
    generateRoute(root, 'get', '/v1/notes/{noteId}/versions');
    expect(readFileSync(file, 'utf-8')).toContain(
      "import { DeletedNote, NoteId } from '#lib/notes/schemas';",
    );
    expect(readFileSync(join(root, 'lib/versions/schemas.ts'), 'utf-8')).toContain(
      "import { NoteId } from '#lib/notes/schemas';",
    );
    expect(readFileSync(join(root, 'lib/notes/schemas.ts'), 'utf-8').match(/const NoteId/gv)).toHaveLength(1);
    expect(existsSync(join(root, 'lib/notes.ts'))).toBe(false);
  });

  it('writes the schema of a resource as the formatter does, whatever the length of its name', () => {
    const root = temporaryDirectory();
    write(root, 'package.json', '{ "imports": { "#lib/*": "./lib/*.ts" } }');
    generateRoute(root, 'get', '/v1/notes');
    generateRoute(root, 'get', '/v1/appointment-reminders');
    expect(readFileSync(join(root, 'lib/notes/schemas.ts'), 'utf-8')).toContain(
      "export const Note = t.Object({ id: NoteId.schema, object: NoteId.object }, { $id: 'Note' });\n",
    );
    expect(readFileSync(join(root, 'lib/appointment-reminders/schemas.ts'), 'utf-8')).toContain(
      [
        'export const AppointmentReminder = t.Object(',
        '  { id: AppointmentReminderId.schema, object: AppointmentReminderId.object },',
        "  { $id: 'AppointmentReminder' }",
        ');\n',
      ].join('\n'),
    );
  });

  it("leaves alone a module of lib/ that is not the resource's, and a path about none", () => {
    const root = temporaryDirectory();
    write(root, 'package.json', '{ "imports": { "#lib/*": "./lib/*.ts" } }');
    write(root, 'lib/visits.ts', 'export const total = 1;\n');
    for (const path of ['/v1/visits/{visitId}', '/v1/me', '/v1/search', '/v1/s3-buckets']) {
      const { file, library } = generateRoute(root, 'get', path);
      expect(library, path).toEqual([]);
      expect(readFileSync(file, 'utf-8'), path).not.toContain('#lib/');
    }
    expect(readFileSync(join(root, 'lib/visits.ts'), 'utf-8')).toBe('export const total = 1;\n');
  });
});

describe.skipIf(!built)('scaffold', () => {
  it('points each workspace at its own package runner and keeps the isolation example HTTP-only when requested', () => {
    for (const [packageManager, command] of [
      ['bun', ['bunx']],
      ['pnpm', ['pnpm', 'exec']],
      ['npm', ['npx']],
    ] as const) {
      const root = join(temporaryDirectory(), 'notebook');
      const { app } = scaffold(root, 'notebook', { packageManager, web: false, mcp: false });
      expect(projectExecutor(root)).toEqual([...command]);
      expect(existsSync(join(app, 'tests/private-greeting.test.ts'))).toBe(true);
      expect(existsSync(join(app, 'tests/private-greeting-mcp.test.ts'))).toBe(false);
      expect(readFileSync(join(app, 'tests/fixtures/private-greeting.ts'), 'utf-8')).not.toContain(
        'mcp: true',
      );
    }
  });

  it('lays out a project on its own that prepares as it is', () => {
    const root = join(temporaryDirectory(), 'notes');
    const scaffolded = scaffold(root, 'notes', { web: false, monorepo: false });
    expect(scaffolded).toMatchObject({ directory: root, mcp: true, web: false });
    for (const file of ['nube.config.ts', 'package.json', 'errors.ts', 'routes/v1/greetings/index.get.ts']) {
      expect(existsSync(join(root, file)), file).toBe(true);
    }
    expect(JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'))).toHaveProperty(
      'packageManager',
      'bun@1.5.0',
    );
    expect(readFileSync(join(root, '.github/workflows/ci.yml'), 'utf-8')).toContain(
      'bun install --frozen-lockfile',
    );
    // The development token is the owner's alone.
    expect(readFileSync(join(root, '.dev.vars'), 'utf-8')).toMatch(/^DEVELOPMENT_TOKEN=[0-9a-f]{64}\n$/v);

    const prepared = prepareProject(root, 'production', options());
    expect(prepared.mcp).toBe(true);
    for (const name of GENERATED) {
      expect(existsSync(join(root, '.nube', name)), name).toBe(true);
    }
    expect(generated(root, 'app.ts')).toContain(
      'method: "GET", path: "/v1/greetings", name: "listGreetings"',
    );
    expect(generated(root, 'worker.ts')).not.toMatch(/\bGatewayService\b|\bexport\b[^\n]*\bService\b/v);
    expect(prepareProject(root, 'production', options()).changed).toBe(false);
  });

  it('adds a route generated in a new project to the resource it came with', () => {
    const root = join(temporaryDirectory(), 'notes');
    scaffold(root, 'notes', { web: false, monorepo: false });
    const { file, library } = generateRoute(root, 'post', '/v1/greetings');
    expect(library).toEqual([
      { file: join(root, 'lib/greetings/schemas.ts'), names: ['CreateGreeting'], isNew: false },
      { file: join(root, 'lib/greetings/greetings.ts'), names: ['createGreeting'], isNew: false },
    ]);
    expect(readFileSync(file, 'utf-8')).toContain(
      "import { CreateGreeting, Greeting } from '#lib/greetings/schemas';",
    );
  });

  it('never overwrites an existing directory, and takes only a kebab-case name', () => {
    const existing = temporaryDirectory();
    expect(() => scaffold(existing, 'notes')).toThrow(Error);
    expect(readdirSync(existing)).toStrictEqual([]);
    expect(() => scaffold(join(temporaryDirectory(), 'x'), 'Notes App')).toThrow(TypeError);
  });

  it('starts a workspace whose root holds what every app shares, once', () => {
    const root = join(temporaryDirectory(), 'acme');
    expect(scaffold(root, 'acme')).toMatchObject({
      directory: root,
      app: join(root, 'apps/acme'),
      monorepo: true,
    });
    const manifest = (path: string) =>
      JSON.parse(readFileSync(join(root, path, 'package.json'), 'utf-8')) as Record<string, object>;
    const [workspace, app] = [manifest(''), manifest('apps/acme')];
    expect(workspace).toMatchObject({
      workspaces: ['apps/*', 'packages/*'],
      packageManager: 'bun@1.5.0',
      overrides: { vite: expect.any(String) },
    });
    expect(Object.keys(workspace.devDependencies ?? {})).toEqual(
      expect.arrayContaining(['@arbol-ai/nube', 'cf', 'vite-plus']),
    );
    expect(app).toHaveProperty('packageManager', 'bun@1.5.0');
    expect(Object.keys(app)).not.toContain('overrides');
    expect(Object.keys(app.devDependencies ?? {})).toEqual(['@types/react', '@types/react-dom']);
    expect(existsSync(join(root, '.github/workflows/ci.yml'))).toBe(true);
    expect(existsSync(join(root, 'apps/acme/.github'))).toBe(false);
    // Cloudflare's build reads it in its root directory, which is the app's folder.
    expect(readFileSync(join(root, 'apps/acme/.node-version'), 'utf-8')).toMatch(/^26\./v);
    expect(readFileSync(join(root, 'apps/acme/README.md'), 'utf-8')).toContain(
      '(../../.agents/skills/nube/SKILL.md)',
    );
  });

  it('starts an integration with a payer, which says what is left to write and nothing of a greeting', () => {
    const root = join(temporaryDirectory(), 'coverage');
    const { payer, web, mcp, next } = scaffold(root, 'coverage', { payer: true, monorepo: false });
    expect({ payer, web, mcp }).toEqual({ payer: true, web: false, mcp: true });
    expect(next).toContain('says what is left to write');
    const files = readdirSync(root, { recursive: true, encoding: 'utf-8' })
      .filter((file) => !/^\.(?:agents|claude)/v.test(file))
      .filter((file) => statSync(join(root, file)).isFile());
    const text = files.map((file) => readFileSync(join(root, file), 'utf-8')).join('\n');
    expect(text).not.toMatch(/list_?greetings|GREETINGS_READ|invented-portal|__[A-Z_]+__/iv);
    expect(files).not.toContain('routes/v1/authorizations/index.get.ts');
    const left = files.filter((file) => readFileSync(join(root, file), 'utf-8').includes('// TODO: '));
    expect(left.toSorted()).toEqual(['lib/answers.ts', 'lib/portal.ts', 'tests/examples.ts']);
    // Its rules follow those of every project.
    expect(readFileSync(join(root, 'AGENTS.md'), 'utf-8')).toMatch(
      /^# coverage\n[\s\S]+## Where things go[\s\S]+## Rules of an integration/v,
    );
  });

  it('adds one with authorizations to a workspace, with rules of its own', () => {
    const root = join(temporaryDirectory(), 'acme');
    scaffold(root, 'acme', { web: false });
    const { app } = scaffold(join(root, 'apps/coverage'), 'coverage', { payer: true, authorizations: true });
    expect(readFileSync(join(app, 'auth.ts'), 'utf-8')).toContain('Scope.AUTHORIZATIONS_READ');
    expect(existsSync(join(app, 'routes/v1/authorizations/index.get.ts'))).toBe(true);
    expect(readFileSync(join(app, 'AGENTS.md'), 'utf-8')).toMatch(/^# coverage: an integration/v);
    expect(readFileSync(join(app, 'CLAUDE.md'), 'utf-8')).toBe('@AGENTS.md\n');
    expect(readFileSync(join(root, 'AGENTS.md'), 'utf-8')).not.toContain('Rules of an integration');
  });

  it('refuses options that an integration with a payer cannot have', () => {
    const target = join(temporaryDirectory(), 'coverage');
    expect(() => scaffold(target, 'coverage', { authorizations: true })).toThrow(/use --payer/v);
    expect(() => scaffold(target, 'coverage', { payer: true, mcp: false })).toThrow(/serves MCP/v);
  });

  it('adds an app to the workspace it is created in, and to no folder outside its globs', () => {
    const root = join(temporaryDirectory(), 'acme');
    scaffold(root, 'acme', { web: false });
    const added = scaffold(join(root, 'apps/laboratory'), 'laboratory', { web: false });
    expect(added).toMatchObject({ directory: root, workspace: root, monorepo: false });
    expect(readdirSync(join(root, 'apps/laboratory'))).not.toContain('AGENTS.md');
    expect(readFileSync(join(root, 'apps/laboratory/package.json'), 'utf-8')).not.toContain(
      'devDependencies',
    );
    expect(() => scaffold(join(root, 'tools/crm'), 'crm')).toThrow(
      /none of the workspace's folders, apps\/\*, packages/v,
    );
    // pnpm lists its workspace's folders in a file of its own.
    const pnpm = join(temporaryDirectory(), 'shop');
    scaffold(pnpm, 'shop', { web: false, packageManager: 'pnpm' });
    expect(scaffold(join(pnpm, 'packages/crm'), 'crm').workspace).toBe(pnpm);
    expect(JSON.parse(readFileSync(join(pnpm, 'packages/crm/package.json'), 'utf-8'))).not.toHaveProperty(
      'packageManager',
    );
    expect(readFileSync(join(pnpm, '.github/workflows/ci.yml'), 'utf-8')).toContain(
      'vp install --frozen-lockfile',
    );
  });
});

describe('nube gen for a piece of the platform', () => {
  it('writes a file Nube runs with nothing else declared', () => {
    const root = notesProject();
    const cron = generatePiece(root, 'cron', 'nightly-report', '0 7 * * MON-FRI');
    const queue = generatePiece(root, 'queue', 'reminders');
    const workflow = generatePiece(root, 'workflow', 'process-lab-request');
    const namespace = generatePiece(root, 'durable-object', 'health-records');
    const email = generatePiece(root, 'email', 'help@example.com');
    const pieces = [cron, queue, workflow, namespace, email];
    expect(pieces.map(({ file }) => file.slice(root.length + 1))).toEqual([
      'crons/nightly-report.ts',
      'queues/reminders.ts',
      'workflows/process-lab-request.ts',
      'durable-objects/health-records.ts',
      'email/help@example.com.ts',
    ]);
    expect(workflow.next[0]).toContain('env.PROCESS_LAB_REQUEST.create(');
    expect(queue.next[0]).toContain('env.REMINDERS.send(');
    const { crons, queues, workflows, email: addresses } = prepareProject(root, 'production', options());
    expect(crons).toMatchObject([{ cron: '0 7 * * MON-FRI' }]);
    expect(queues).toEqual([{ name: 'reminders', consumer: {} }]);
    expect(workflows).toMatchObject([{ name: 'process-lab-request', cron: undefined }]);
    expect(addresses).toEqual(['help@example.com']);
  });

  it('refuses a name or a schedule nothing could run, and a file that exists', () => {
    const root = notesProject();
    expect(() => generatePiece(root, 'workflow', 'ProcessLabRequest')).toThrow(/kebab-case/v);
    expect(() => generatePiece(root, 'email', 'help')).toThrow(/the address it receives/v);
    expect(() => generatePiece(root, 'cron', 'sweep', 'daily')).toThrow(/five cron fields/v);
    generatePiece(root, 'cron', 'sweep');
    expect(() => generatePiece(root, 'cron', 'sweep')).toThrow('crons/sweep.ts exists; edit it instead.');
  });
});

describe('the weekday of a schedule', () => {
  const cron = (schedule: string) => () => {
    const root = notesProject();
    write(root, 'crons/weekly.ts', `export const cron = '${schedule}';\nexport default () => {};\n`);
    return prepareProject(root, 'production', options()).crons[0]?.cron;
  };

  it('is a name: Cloudflare numbers Sunday 1, and most crons number Monday so', () => {
    expect(cron('0 8 * * 1')).toThrow(
      "crons/weekly.ts: name the weekday. Cloudflare counts from 1, Sunday, unlike most crons, so '0 8 * * 1' is '0 8 * * SUN'.",
    );
    expect(cron('0 8 * * 1-5')).toThrow("'0 8 * * SUN-THU'");
    expect(cron('0 8 * * 2,4')).toThrow("'0 8 * * MON,WED'");
    expect(cron('0 8 * * 6L')).toThrow("'0 8 * * FRIL'");
    expect(cron('0 8 * * 2#1')).toThrow("'0 8 * * MON#1'");
    expect(cron('0 8 * * 0')).toThrow("'0 8 * * SUN'");
  });

  it('leaves the numbers that count something else', () => {
    const schedules = [
      '*/15 * * * *',
      '0 8 1 1 *',
      '0 8 * * MON',
      '0 8 * * mon-fri',
      '0 8 * * MON#1',
      '0 8 * * */2',
    ];
    expect(schedules.map((schedule) => cron(schedule)())).toEqual(schedules);
    expect(cron('every monday')).toThrow('crons/weekly.ts: write a schedule as five cron fields in UTC');
  });
});

describe('the development token', () => {
  const savedText = (root: string, file: string) => readFileSync(join(root, file), 'utf-8');

  it('is made once for a clone that has none, and shared with its web app', () => {
    const root = temporaryDirectory();
    write(root, '.dev.vars', 'LAB_RESULTS_SECRET=whsec_local');
    expect(ensureDevelopmentToken(root, 'DEVELOPMENT_TOKEN', true)).toEqual([
      '.dev.vars',
      '.env.development.local',
    ]);
    const [, token] =
      /^LAB_RESULTS_SECRET=whsec_local\nDEVELOPMENT_TOKEN=([0-9a-f]{64})\n$/v.exec(
        savedText(root, '.dev.vars'),
      ) ?? [];
    expect(token).toBeDefined();
    expect(savedText(root, '.env.development.local')).toBe(`VITE_DEVELOPMENT_TOKEN=${token}\n`);
    expect(ensureDevelopmentToken(root, 'DEVELOPMENT_TOKEN', true)).toEqual([]);
  });

  it('never hides the secrets a project keeps in .env', () => {
    const root = temporaryDirectory();
    write(root, '.env', 'LAB_RESULTS_SECRET=whsec_local\n');
    expect(ensureDevelopmentToken(root, 'DEVELOPMENT_TOKEN', false)).toEqual([]);
    expect(existsSync(join(root, '.dev.vars'))).toBe(false);
  });
});
