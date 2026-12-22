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

/** What a contract leaves undescribed: the operation itself, or fields of its input and output. */
const undescribed = ({ description, input, output }: OperationShape): string[] => [
  ...(description?.trim() ? [] : ['the operation']),
  ...undescribedFields(wireInput(input), 'input'),
  ...undescribedFields(output, 'output'),
];

/**
 * `nube check`: prepares the project as a build would, then validates what it generates: the OpenAPI
 * document, and that every operation and public field is described. What only the source shows, such as an
 * unscoped tenant query, is the Nube oxlint preset's to report, in `vp lint`.
 */
export const checkProject = async (directory: string, mode: string) => {
  const prepared = await prepareConfiguredProject(directory, mode);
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
  const faults = operations.flatMap(({ operation, listed }) => {
    const missing = undescribed(operation);
    return missing.length ? [`${listed.file ?? listed.operationId}: describe ${missing.join(', ')}.`] : [];
  });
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
