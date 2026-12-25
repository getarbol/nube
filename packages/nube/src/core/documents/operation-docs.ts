/** The Markdown an agent or a person reads of the public operations: `llms.txt` and a page for each of them. */
import { isPublishedOperation, operationScopes } from '../application/manifest';
import type { AppManifest, OperationShape } from '../application/manifest';
import { translations } from '../http/problems';
import { wireInput } from '../schemas/input';
import { documentsFailure } from './openapi';

/** A documented error of the catalog, and the operations that may answer it. */
interface DocumentedError {
  code: string;
  status: number;
  message: unknown;
  operations: string[];
}

/** What a caller needs to run an operation: its scopes, and the features its organization must have enabled. */
const requirementsOf = (operation: OperationShape) => {
  const scopes = operationScopes(operation).join(operation.scopeMatch === 'all' ? ' and ' : ' or ');
  const features = operation.requires?.join(' and ') ?? '';
  return { grants: scopes || 'Authenticated caller', features };
};

/** The page of one operation: its route, what it requires, its schemas and the errors it may answer. */
const operationPage = (operation: OperationShape, route: string, errorCodes: readonly string[]): string => {
  const { grants, features } = requirementsOf(operation);
  const { access } = operation;
  const accessLines = access
    ? [
        'Access required',
        `${access.action} on the ${access.resource} ${access.id} names. A scope alone does not grant it.`,
        '',
      ]
    : [];
  const featureLines = [
    'Features required',
    `${features}: the organization must have every one enabled, or the call answers FEATURE_NOT_ENABLED. An administrator of the organization enables them; retrying will not help.`,
    '',
  ];
  const page = [
    `# ${operation.title}`,
    '',
    operation.description,
    '',
    route,
    '',
    'Permissions required',
    grants,
    '',
    ...accessLines,
    ...(features ? featureLines : []),
    '## Input',
    '',
    JSON.stringify(wireInput(operation.input), null, 2),
    '',
    '## Output',
    '',
    JSON.stringify(operation.output, null, 2),
    '',
    '## Errors',
    '',
    ...errorCodes,
  ].join('\n');
  return page;
};

/**
 * The Markdown references of the operations `listed` keeps, with the same wire schemas and error lists as
 * HTTP: `llms.txt`, a page per operation, the permissions and the errors.
 */
export const operationDocs = <E, C, O extends Record<string, OperationShape>>(
  app: AppManifest<E, C, O>,
  base: string,
  listed: (operation: OperationShape) => boolean = isPublishedOperation
) => {
  const index = [`# ${app.title}`, '', app.description ?? '', '', '## Operations', ''];
  const permissions = ['# Permissions', '', '| Operation | Required |', '| --- | --- |'];
  const errors: DocumentedError[] = Object.values(app.errors.definitions).map((definition) => ({
    code: definition.code,
    status: definition.status,
    message: translations(definition),
    operations: [],
  }));
  const pages: Record<string, string> = {};
  for (const [name, operation] of Object.entries(app.operations)) {
    const { http } = operation;
    if (!http || !listed(operation)) {
      continue;
    }
    const path = `/operations/${name}.md`;
    const { grants, features } = requirementsOf(operation);
    permissions.push(`| ${name} | ${grants}${features && `; features ${features}`} |`);
    index.push(
      `- [${name}](${base}${path}) — ${operation.description}${features && ` Requires the features ${features}.`}`
    );
    const answered = errors.filter(({ code }) => documentsFailure(operation, code));
    for (const documented of answered) {
      documented.operations.push(name);
    }
    const codes = answered.map(({ code }) => code);
    pages[path] = operationPage(operation, `${http.method} ${base}${http.path}`, codes);
  }
  const llmsText = `${index.join('\n')}\n`;
  const permissionsPage = `${permissions.join('\n')}\n`;
  const errorsJson = JSON.stringify(errors, null, 2);
  return {
    ...pages,
    '/llms.txt': llmsText,
    '/permissions.md': permissionsPage,
    '/errors.json': errorsJson,
  };
};
