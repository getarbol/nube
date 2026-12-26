/** The browser client `nube prepare` writes: the routes it calls, published or not, and where the types of each come from. */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { TObject, TString } from 'typebox';
import { afterEach, expect, expectTypeOf, it } from 'vite-plus/test';

import type { AddedRoutes, BinaryCallOptions, ClientRoute } from '../../src/client';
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
const APP = `import { nube, defineErrors, defineHandler, t } from ${JSON.stringify(join(SOURCE, 'index.ts'))};
import { bindRoute } from ${JSON.stringify(join(SOURCE, 'bind/index.ts'))};

const base = nube({
  name: 'notes', namespace: 'notes', title: 'Notes', version: '1', origin: 'https://notes.example.test',
  tokens: {}, errors: defineErrors({ EXPORT_BUSY: { status: 409, message: 'Another export is running.' } }),
});
const exportNotes = defineHandler({
  description: 'Export the notes. Text such as */ closes no comment.',
  permissions: ['notes:notes:read'],
  errors: ['EXPORT_BUSY'],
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
    /** The operations of \`api.exports\`. */
    interface ExportsClient {
      /** What the key of each of its queries starts with, for \`queryClient.invalidateQueries\`. */
      queryKey: readonly ["exports"];
      /**
       * Export the notes. Text such as *\\/ closes no comment.
       *
       * \`POST /api/v1/exports\`, with \`notes:notes:read\`.
       *
       * @throws \`EXPORT_BUSY\` (409): Another export is running.
       * @see {@link route_0 | routes/v1/exports.post.ts}
       */
      "exportNotes": Routes["exportNotes"]['method'];
    }
    /** The operations of \`api.operationTasks\`. */
    interface OperationTasksClient {
      /** What the key of each of its queries starts with, for \`queryClient.invalidateQueries\`. */
      queryKey: readonly ["operationTasks"];
      /**
       * Read a task you started: whether it still works, then the operation's value or failure.
       *
       * \`GET /api/v1/operation-tasks/{taskId}\`, with \`notes:notes:read\`.
       */
      "get": Routes["getOperationTask"]['method'];
      /**
       * Cancel a task you started that has not started running; one that has runs to its end.
       *
       * \`POST /api/v1/operation-tasks/{taskId}/cancel\`, with \`notes:notes:read\`.
       */
      "cancel": Routes["cancelOperationTask"]['method'];
    }
    export interface Api {
      /** The operations of \`api.exports\`. */
      "exports": ExportsClient;
      /** The operations of \`api.operationTasks\`. */
      "operationTasks": OperationTasksClient;
    }
    export const createClient=(options:ClientOptions)=>clientOf<Api>(contract,options);
    /** What an operation takes, by its name: \`Input<"createNote">\`. */
    export type Input<N extends keyof Routes>=Routes[N]['input'];
    /** What an operation answers: \`Output<"listNotes">["data"][number]\` is one note of the list. */
    export type Output<N extends keyof Routes>=Routes[N]['output'];
    "
  `);
});

it('gives TanStack Query nothing of an upload, whose bytes are an option of each call', () => {
  interface Upload {
    name: 'putFile';
    method: 'PUT';
    path: '/v1/files/{name}';
    body: 'bytes';
    input: object;
    invalidates: readonly [];
    errors: readonly [];
    effect: 'write';
  }
  type Put = ClientRoute<{ input: TObject<{ name: TString }>; output: TObject }, Upload>['method'];
  expectTypeOf<Put>().parameters.toEqualTypeOf<[{ name: string }, BinaryCallOptions]>();
  expectTypeOf<Put>().not.toHaveProperty('mutationOptions');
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
