/**
 * Checks an integration with a payer as whoever starts one: empty, `verify` says each thing that is left to
 * write; written for an invented insurer, `scripts/insurer/`, it passes with nothing else touched; and each
 * mistake of a list is refused for its own reason.
 */
import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { copyFileSync, globSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** What a person writes, and what the project says of each until then. */
const LEFT_TO_WRITE = {
  'lib/portal.ts': 'how it enters the portal',
  'lib/answers.ts': 'which word of the portal goes in each field',
  'tests/examples.ts': 'its invented examples',
};

/** A mistake somebody makes in one of those files: what it writes instead of what, and what refuses it. */
interface Mistake {
  file: keyof typeof LEFT_TO_WRITE;
  text: string;
  written: string;
  refusal: RegExp;
}

const MISTAKES: Readonly<Record<string, Mistake>> = {
  'a person who left is said to be active': {
    file: 'lib/answers.ts',
    text: "'RETIRO VOLUNTARIO': 'withdrawn'",
    written: "'RETIRO VOLUNTARIO': 'active'",
    refusal: /- inactive: /v,
  },
  'a field of the portal has no place': {
    file: 'lib/answers.ts',
    text: "  primaryProviderName: 'Sede asignada',\n",
    written: '',
    refusal: /customFields[\s\S]+Sede asignada/v,
  },
  'the types of document are a list of its own': {
    file: 'lib/portal.ts',
    text: "PayerDocument(['CC', 'TI', 'CE'])",
    written: "t.Object({ documentType: t.Enum(['CC', 'TI', 'CE']), documentNumber: t.String() })",
    refusal: /PayerDocument/v,
  },
  'a portal that is down knows nobody': {
    file: 'lib/portal.ts',
    text: '  if (status !== 200) {',
    written: '  if (status >= 500) {\n    return undefined;\n  }\n  if (status !== 200) {',
    refusal: /- portalDown: /v,
  },
  'an example is missing': {
    file: 'tests/examples.ts',
    text: '  notFound: () => openService(shows()),\n',
    written: '',
    refusal: /- notFound: it is not declared/v,
  },
};

/** Writes a mistake in its file, and answers what undoes it. */
const makeMistake = (project: string, { file, text, written }: Mistake) => {
  const path = join(project, file);
  const right = readFileSync(path, 'utf-8');
  assert.equal(right.split(text).length, 2, `${file} says ${text} once`);
  const wrong = right.replace(text, written);
  writeFileSync(path, written.startsWith('t.') ? wrong.replace('{ PayerDocument }', '{ t }') : wrong);
  return () => writeFileSync(path, right);
};

/** Runs `verify`, or one of its steps, and reads all that it says. */
const runScript = (project: string, script: string) => {
  const { status, stdout, stderr } = spawnSync('bun', ['run', script], {
    cwd: project,
    encoding: 'utf-8',
    env: { ...process.env, NO_COLOR: '1' },
  });
  return { passes: status === 0, output: stdout + stderr };
};

/** Checks a project that `create-nube --payer` has just made and its package manager has installed. */
export const checkInsurer = (project: string): void => {
  const empty = runScript(project, 'verify');
  assert.ok(!empty.passes, 'an integration with nothing written is not ready');
  for (const [file, left] of Object.entries(LEFT_TO_WRITE)) {
    assert.ok(empty.output.includes(`<error file="${file}"`), `verify does not name ${file}`);
    assert.ok(empty.output.includes(`TODO: ${left}`), `verify does not say: ${left}`);
  }
  assert.equal(empty.output.split('<error ').length - 1, Object.keys(LEFT_TO_WRITE).length, empty.output);

  for (const file of globSync('**/*.template', { cwd: 'scripts/insurer' })) {
    copyFileSync(join('scripts/insurer', file), join(project, file.replace('.template', '')));
  }
  const written = runScript(project, 'verify');
  assert.ok(written.passes, written.output);

  for (const [mistake, details] of Object.entries(MISTAKES)) {
    const correct = makeMistake(project, details);
    const refused = runScript(project, 'verify');
    correct();
    assert.ok(!refused.passes, `verify passes when ${mistake}`);
    assert.match(refused.output, details.refusal, mistake);
    console.info(`Refused: ${mistake}.`);
  }
};

/**
 * Checks one with authorizations, written with the files of `examples/payer` themselves: the example is an
 * insurer whose portal is a function of its own, and here that portal is a website.
 */
export const checkAuthorizations = (project: string): void => {
  const files = ['lib/portal.ts', 'lib/answers.ts', 'lib/authorizations.ts', 'tests/examples.ts'];
  for (const file of [...files, 'lib/invented-portal.ts']) {
    const text = readFileSync(join('examples/payer', file), 'utf-8')
      .replace("import { askPortal } from '#lib/invented-portal';\n\n", '')
      .replace(', fetch: askPortal }', ' }')
      // The example also takes an API key, which a new project does not.
      .replace(/\{\n\s+PAYER_API_KEY: .+\n\}/v, '{}');
    writeFileSync(join(project, file), text);
  }
  const { passes, output } = runScript(project, 'verify');
  assert.ok(passes, output);
  rmSync(join(project, 'lib/invented-portal.ts'));
};
