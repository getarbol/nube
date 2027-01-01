/**
 * Checks that a project costs in proportion to its size. It counts work and never time, so a slow machine
 * refuses nothing: a page costs the type check the same however many there are, and a command evaluates the
 * application once.
 */
import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** How many pages are added before each count of the project's types. */
const STEP = 20;
/**
 * How many times what a page cost in the second step it may cost in the third: 1 when the project's size
 * changes nothing.
 */
const MOST = 1.05;
/** The environment variable that names the file where a route notes that Node evaluated it. */
const EVALUATIONS = 'NUBE_TEST_EVALUATIONS';

/**
 * The files of a page and of what it calls: a schema, a route that lists it, one that changes it and the
 * page.
 */
const pageFiles = (index: number): Record<string, string> => {
  const id = String(index).padStart(3, '0');
  const schema = `import { Crate${id}, CrateId } from '#lib/crates/crate-${id}';`;
  const note = `if (process.env.${EVALUATIONS}) {
  process.getBuiltinModule('node:fs').appendFileSync(process.env.${EVALUATIONS}, 'x');
}
`;
  return {
    [`lib/crates/crate-${id}.ts`]: `import { defineId, t } from '@arbol-ai/nube';

export const CrateId = defineId('crate');
export const Crate${id} = t.Object(
  {
    crateId: CrateId.schema,
    label: t.String({ description: 'What it says.', maxLength: 120 }),
    status: t.Union([t.Literal('open'), t.Literal('sealed')], { description: 'Whether it is closed.' }),
    bottles: t.Integer({ description: 'How many it holds.' }),
  },
  { $id: 'Crate${id}' },
);
`,
    [`routes/v1/crate${id}s/index.get.ts`]: `import { defineHandler, t } from '@arbol-ai/nube';

${schema}

${index === 0 ? note : ''}export default defineHandler({
  description: 'List the crates.',
  input: { label: t.Optional(t.String({ description: 'What they say.' })) },
  output: { crates: t.Array(Crate${id}, { description: 'The crates.', maxItems: 10 }) },
  handler: ({ input }) => ({
    crates: [{ crateId: CrateId.fromUuid('01890a5d-ac96-774b-bcce-000000000001'), label: input.label ?? 'Milk', status: 'open' as const, bottles: 6 }],
  }),
});
`,
    [`routes/v1/crate${id}s/$crateId/index.patch.ts`]: `import { defineHandler, t } from '@arbol-ai/nube';

${schema}

export default defineHandler({
  description: 'Change what a crate says.',
  input: { crateId: CrateId.schema, label: t.String({ description: 'What it says.' }) },
  output: Crate${id},
  handler: ({ input }) => ({ ...input, status: 'open' as const, bottles: 6 }),
});
`,
    [`app/routes/crate${id}s.tsx`]: `import { useMutation, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import type { Input, Output } from '#nube/client';

interface CrateProps {
  crate: Output<'listCrate${id}s'>['crates'][number];
  update: (input: Input<'updateCrate${id}'>) => void;
}

const Crate = ({ crate: { crateId, label, status }, update }: CrateProps) => (
  <button type="button" onClick={() => update({ crateId, label: \`\${label}, \${status}\` })}>
    {label}
  </button>
);

const Crates = () => {
  const { api } = Route.useRouteContext();
  const { data } = useSuspenseQuery(api.crate${id}s.list.queryOptions({}));
  const { mutate } = useMutation(api.crate${id}s.update.mutationOptions());
  return data.crates.map((crate) => <Crate key={crate.crateId} crate={crate} update={mutate} />);
};

export const Route = createFileRoute('/crate${id}s')({
  loader: ({ context: { api, queryClient } }) => queryClient.query({ ...api.crate${id}s.list.queryOptions({}), staleTime: 'static' }),
  component: Crates,
});
`,
  };
};

/** Runs a command of the project and answers what it prints. */
const printed = (
  project: string,
  command: string,
  options: readonly string[],
  env: Record<string, string> = {},
): string => {
  const { status, stdout, stderr } = spawnSync(join(project, 'node_modules/.bin', command), options, {
    cwd: project,
    encoding: 'utf-8',
    env: { ...process.env, ...env },
  });
  assert.equal(status, 0, `${command} ${options.join(' ')}\n${stdout}${stderr}`);
  return stdout;
};

/**
 * Checks a project with a web app and this package installed, and leaves the pages it adds, to look at one it
 * refuses.
 */
export const checkGrowth = (project: string): void => {
  const counts = [STEP, 2 * STEP, 3 * STEP].map((size) => {
    const pages = Array.from({ length: size }, (_, index) => pageFiles(index));
    for (const [file, text] of pages.flatMap(Object.entries<string>)) {
      mkdirSync(dirname(join(project, file)), { recursive: true });
      writeFileSync(join(project, file), text);
    }
    printed(project, 'nube', ['prepare']);
    const report = printed(project, 'tsc', ['--singleThreaded', '--extendedDiagnostics']);
    const counted = /^Instantiations:\s+(\d+)$/mv.exec(report);
    assert.ok(
      counted,
      `\`tsc --extendedDiagnostics\` does not say how many types it instantiates:\n${report}`,
    );
    return Number(counted[1]);
  });
  const [few, some, many] = counts as [number, number, number];
  const times = (many - some) / (some - few);
  assert.ok(
    times <= MOST,
    `A page costs the type check more in a larger project: ${(some - few) / STEP} instantiations with up to ${2 * STEP} pages and ${(many - some) / STEP} with up to ${3 * STEP}, ${times.toFixed(2)} times as many.
A type that goes over every route each time a page names it does this. Look first at what .nube/client.ts and .nube/app.ts export.
To see it, \`bun scripts/build-starter.ts --keep\` leaves the project and says where. There, \`bunx tsc --generateTrace trace\` writes
what the type check does in each file to trace/trace.json, which https://ui.perfetto.dev opens.`,
  );

  const evaluations = join(project, 'node_modules/.evaluations');
  for (const [command, option] of [
    ['nube', 'prepare'],
    ['nube', 'check'],
    ['vp', 'build'],
  ] as const) {
    writeFileSync(evaluations, '');
    printed(project, command, [option], { [EVALUATIONS]: evaluations });
    const evaluated = readFileSync(evaluations, 'utf-8').length;
    assert.equal(
      evaluated,
      1,
      `\`${command} ${option}\` evaluates the application ${evaluated} times, and each one costs as much as the project is large.
\`loadProject\`, in packages/nube/src/tooling/contract.ts, evaluates it: see who calls it more than once.`,
    );
  }
  console.info(
    `A page costs the type check ${times.toFixed(3)} times as much with ${3 * STEP} pages as with ${2 * STEP}, and each command evaluates the application once.`,
  );
};
