import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { prepareConfiguredProject } from '../config/project';
import { isPublishedOperation, operationScopes } from '../core/application/manifest';
import type { OperationShape } from '../core/application/manifest';
import { isRecord } from '../core/internal/checks';
import { walkSchema } from '../core/schemas/bundle';
import type { JsonSchema } from '../core/schemas/bundle';
import { wireInput } from '../core/schemas/input';
import { loadProject } from './contract';
import { assertValidOpenApi } from './openapi';

/** The paths of the public fields of `schema` without a description. */
const undescribedFields = (schema: unknown, root: string): string[] => {
  const paths: string[] = [];
  walkSchema(schema as JsonSchema, root, (node, path) => {
    const properties = isRecord(node) && isRecord(node.properties) ? node.properties : {};
    for (const [field, value] of Object.entries(properties)) {
      if (!isRecord(value) || typeof value.description !== 'string' || !value.description.trim()) {
        paths.push(`${path}.${field}`);
      }
    }
  });
  return paths;
};

/** What a contract has to describe: the operation, and each field unless it says that its fields go undescribed. */
export const undescribed = (operation: OperationShape): string | undefined => {
  const fields = operation.undescribedFields
    ? []
    : [
        ...undescribedFields(wireInput(operation.input), 'input'),
        ...undescribedFields(operation.output, 'output'),
      ];
  const missing = [...(operation.description?.trim() ? [] : ['the operation']), ...fields];
  const wayOut = fields.length
    ? ' A contract whose texts must not change states undescribedFields: true.'
    : '';
  return missing.length ? `describe ${missing.join(', ')}.${wayOut}` : undefined;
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
const shown = (name: string, { title, description, http, mcp, input, output }: OperationShape) => ({
  name,
  title,
  description,
  path: http?.path,
  tool: mcp,
  input: wireInput(input),
  output,
});

/**
 * `nube check`: prepares the project as a build would, then validates what it generates: the OpenAPI
 * document, that every operation and public field is described, and that no contract says a name the project keeps to
 * itself. What only the source shows, such as an unscoped tenant query, is the Nube oxlint preset's to report, in
 * `vp lint`.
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
