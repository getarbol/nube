/** The browser client `nube prepare` writes: the routes it calls, published or not, and where the types of each come from. */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, expect, it } from 'vite-plus/test';

import type { AddedRoutes, ClientRoute } from '../../src/client';
import { generateContract } from '../../src/tooling/contract';
import type { PreparedProject } from '../../src/tooling/prepare';

const SOURCE = join(import.meta.dirname, '../../src');
const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

/** The application of a project whose one route may run as a task, and is not published. */
const APP = `import { nube, defineHandler, standardErrors, t } from ${JSON.stringify(join(SOURCE, 'index.ts'))};
import { bindRoute } from ${JSON.stringify(join(SOURCE, 'bind/index.ts'))};

const base = nube({
  name: 'notes', namespace: 'notes', title: 'Notes', version: '1', origin: 'https://notes.example.test',
  tokens: {}, errors: standardErrors,
});
const exportNotes = defineHandler({
  description: 'Export the notes.',
  permissions: ['notes:notes:read'],
  task: true,
  input: { format: t.String() },
  output: { url: t.String() },
  handler: () => ({ url: 'https://notes.example.test/export' }),
});
export const app = base
  .mount(bindRoute(base, exportNotes, { method: 'POST', path: '/v1/exports', name: 'exportNotes' }))
  .build();
`;

it('types each route from the file that declares it, and the ones a task adds from the framework', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'nube-client-'));
  directories.push(directory);
  mkdirSync(join(directory, '.nube'));
  writeFileSync(join(directory, '.nube/app.ts'), APP);
  const prepared = {
    directory,
    basePath: '/api',
    webApp: true,
    operations: [{ operation: 'exportNotes', route: 'POST /v1/exports', file: 'routes/v1/exports.post.ts' }],
  };
  await generateContract(prepared as unknown as PreparedProject);
  const client = readFileSync(join(directory, '.nube/client.ts'), 'utf-8');
  const typed = client.split('\n').filter((line) => !line.startsWith('const contract='));
  expect(typed.join('\n')).toMatchInlineSnapshot(`
    "import { clientOf, type AddedRoutes, type ClientOptions, type ClientRoute } from '@arbol-ai/nube/client';
    import type route_0 from "../routes/v1/exports.post";
    type Groups=(typeof contract)['groups'];
    interface Routes {
      "exportNotes": ClientRoute<typeof route_0, Groups["exports"]["exportNotes"]>;
      "getOperationTask": ClientRoute<AddedRoutes["getOperationTask"], Groups["operationTasks"]["get"]>;
      "cancelOperationTask": ClientRoute<AddedRoutes["cancelOperationTask"], Groups["operationTasks"]["cancel"]>;
    }
    export interface Api {
      "exports": {
        queryKey: readonly ["exports"];
        "exportNotes": Routes["exportNotes"]['method'];
      };
      "operationTasks": {
        queryKey: readonly ["operationTasks"];
        "get": Routes["getOperationTask"]['method'];
        "cancel": Routes["cancelOperationTask"]['method'];
      };
    }
    export const createClient=(options:ClientOptions)=>clientOf<Api>(contract,options);
    /** What an operation takes, by its name: \`Input<"createNote">\`. */
    export type Input<N extends keyof Routes>=Routes[N]['input'];
    /** What an operation answers: \`Output<"listNotes">["data"][number]\` is one note of the list. */
    export type Output<N extends keyof Routes>=Routes[N]['output'];
    "
  `);
});

it('types what reading a task answers', () => {
  interface Read {
    name: 'getOperationTask';
    method: 'GET';
    path: '/v1/operation-tasks/{taskId}';
    input: object;
    invalidates: readonly [];
    errors: readonly [];
    effect: 'read';
  }
  type Task = ClientRoute<AddedRoutes['getOperationTask'], Read>;
  const input: Task['input'] = { taskId: 'notes.1' };
  const said = ({ taskId, status }: Pick<Task['output'], 'taskId' | 'status'>) => `${taskId} ${status}`;
  expect(said({ ...input, status: 'working' })).toBe('notes.1 working');
});
