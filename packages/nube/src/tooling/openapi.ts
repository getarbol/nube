/**
 * `nube openapi`: the OpenAPI document of a project's Worker, as a file its clients are generated from.
 * `--check` keeps it current in CI.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import { prepareConfiguredProject } from '../config/project';

/** The file `nube openapi` writes the HTTP document to unless `--out` names another, at the project's root. */
const OPENAPI_FILE = 'openapi.json';

/** What `nube openapi` did to the document: its file, how many operations it lists, and whether it changed. */
export interface OpenApiFile {
  /** The document's path. */
  file: string;
  /** The operations the document lists. */
  operations: number;
  /** Whether the file was written (or, with `check`, would be) because its text changed. */
  changed: boolean;
}

/** The OpenAPI document that preparing a project wrote in its `.nube/`. */
export const readDocument = (root: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(root, '.nube', OPENAPI_FILE), 'utf-8')) as Record<string, unknown>;

/** The most problems a refused document names. */
const MAX_PROBLEMS = 5;

/** Throws when a document is not valid OpenAPI 3.1, naming its file and its first problems. */
export const assertValidOpenApi = async (name: string, document: Record<string, unknown>): Promise<void> => {
  const { validate } = await import('@scalar/openapi-parser');
  // The validator may fill in what it reads; the document written is the one generated.
  const validation = await validate(structuredClone(document));
  if (validation.valid && validation.version === '3.1') {
    return;
  }
  const problems = validation.valid
    ? [`it declares OpenAPI ${validation.version}`]
    : validation.errors
        .slice(0, MAX_PROBLEMS)
        .map(({ path, message }) => (path?.length ? `${[path].flat().join('/')}: ${message}` : message));
  throw new Error(`${name} is not valid OpenAPI 3.1: ${problems.join('; ')}.`);
};

/**
 * Writes the document of the project's Worker to `out`, `openapi.json` at its root by default, unless `check`
 * asks only whether it differs. It is the build contract: a synthetic request would give Previews a localhost
 * server URL.
 */
export const writeOpenApi = async (
  directory: string,
  {
    out = OPENAPI_FILE,
    check = false,
    mode = 'production',
  }: { out?: string | undefined; check?: boolean; mode?: string | undefined } = {},
): Promise<OpenApiFile> => {
  const { project } = await prepareConfiguredProject(directory, mode);
  const document = readDocument(project.directory);
  const operations = Object.values(document.paths ?? {}).flatMap((methods: object) => Object.keys(methods));
  if (operations.length === 0) {
    throw new Error(
      'No route is published, so the Worker serves no OpenAPI document: add openapi: true to each route the document lists.',
    );
  }
  const file = resolve(directory, out);
  if (check) {
    await assertValidOpenApi(relative(directory, file), document);
  }
  const text = `${JSON.stringify(document, null, 2)}\n`;
  const changed = !existsSync(file) || readFileSync(file, 'utf-8') !== text;
  if (changed && !check) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return { file, operations: operations.length, changed };
};
