/**
 * What `nube check` asks of a project that builds: an OpenAPI document its readers take, a description for every public
 * field, and no name the project keeps to itself.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { prepareConfiguredProject } from '../config/project';
import { isPublishedOperation, operationScopes } from '../core/application/manifest';
import type { OperationShape } from '../core/application/manifest';
import { isRecord } from '../core/internal/checks';
import { walkSchema } from '../core/schemas/bundle';
import { wireInput } from '../core/schemas/input';
import { loadProject } from './contract';
import { assertValidOpenApi } from './openapi';

/** The paths of the public fields of `schema` without a description. */
const fieldsWithoutWords = (schema: unknown, root: string): string[] => {
  const paths: string[] = [];
  walkSchema(schema, root, (node, path) => {
    const properties = isRecord(node) && isRecord(node.properties) ? node.properties : {};
    for (const [field, value] of Object.entries(properties)) {
      if (!isRecord(value) || typeof value.description !== 'string' || !value.description.trim()) {
        paths.push(`${path}.${field}`);
      }
    }
  });
  return paths;
};

/** The public fields a contract leaves without a description, unless it says that they go undescribed. */
export const undescribed = (operation: OperationShape): string | undefined => {
  const { input, output, events, undescribedFields } = operation;
  const published = undescribedFields ? {} : { input: wireInput(input), output, events };
  const fields = Object.entries(published).flatMap(([place, schema]) => fieldsWithoutWords(schema, place));
  return fields.length
    ? `describe ${fields.join(', ')}. A contract whose texts must not change states undescribedFields: true.`
    : undefined;
};

/** Which of `names` a contract says as whole words, in its prose, its values or its fields: `acme` in `acmeId` too. */
export const namesIn = (contract: unknown, names: readonly string[]): string[] => {
  const said = JSON.stringify(contract) ?? '';
  const words = `${said} ${said.replaceAll(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')}`;
  return names.filter((name) => {
    const text = name.replaceAll(/[\\^$.*+?()[\]{}|]/g, String.raw`\$&`);
    return new RegExp(`(?<![\\p{L}\\p{N}])${text}(?![\\p{L}\\p{N}])`, 'iu').test(words);
  });
};

/** What a caller sees of an operation: how it is reached, what it says of itself, and what it takes and answers. */
const shown = (name: string, { title, description, http, mcp, input, output, events }: OperationShape) => ({
  name,
  title,
  description,
  path: http?.path,
  tool: mcp,
  input: wireInput(input),
  output,
  events,
});

/**
 * `nube check`: prepares the project as a build would, checks what it generates, and answers what it declares. What only
 * the source shows, such as an unscoped tenant query, is the Nube oxlint preset's to report, in `vp lint`.
 */
export const checkProject = async (directory: string, mode: string) => {
  const prepared = await prepareConfiguredProject(directory, mode);
  const { forbiddenWords } = prepared;
  const { app } = await loadProject(prepared);
  const document = JSON.parse(readFileSync(join(prepared.directory, '.nube/openapi.json'), 'utf-8'));
  await assertValidOpenApi('openapi.json', document);
  const operations = Object.entries(app.operations).map(([name, operation]) => {
    const { http, mcp } = operation;
    const route = http && `${http.method} ${http.path}`;
    const source = prepared.operations.find((declared) =>
      route ? declared.route === route : declared.operation === name
    );
    const permissions = operationScopes(operation);
    return {
      operation,
      listed: {
        operationId: name,
        file: source?.file,
        ...(http ? { method: http.method, path: `${prepared.basePath}${http.path}` } : {}),
        ...(mcp ? { tool: mcp.name } : {}),
        openapi: isPublishedOperation(operation),
        effect: operation.effect,
        permissions,
        scopeMatch: permissions.length > 1 ? (operation.scopeMatch ?? 'any') : undefined,
      },
    };
  });
  const refuse = (where: string, contract: unknown) =>
    namesIn(contract, forbiddenWords).map(
      (name) => `${where}: says "${name}", one of the project's forbiddenWords.`
    );
  const faults = [
    ...operations.flatMap(({ operation, listed }) => {
      const where = listed.file ?? listed.operationId;
      const missing = undescribed(operation);
      return [
        ...(missing ? [`${where}: ${missing}`] : []),
        ...refuse(where, shown(listed.operationId, operation)),
      ];
    }),
    ...Object.values(app.errors.definitions).flatMap((failure) =>
      refuse(`The error ${failure.code}`, failure)
    ),
    ...refuse('What openapi.json says of the service', { info: document.info, tags: document.tags }),
    ...refuse('What MCP clients read of the service', app.mcp),
  ];
  if (faults.length) {
    throw new TypeError(faults.join('\n'));
  }
  const scopes = new Set(
    operations.flatMap(({ operation, listed }) => [
      ...listed.permissions,
      ...(operation.conditionalScopes ?? []),
    ])
  );
  const listed = operations.map((entry) => entry.listed);
  return {
    operations: operations.length,
    permissions: scopes.size,
    routes: listed.filter(({ method }) => method !== undefined),
    tools: listed.flatMap(({ tool, ...declared }) => (tool ? [{ name: tool, ...declared }] : [])),
  };
};
