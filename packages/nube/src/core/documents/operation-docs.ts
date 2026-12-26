/** The Markdown an agent or a person reads of the public operations: `llms.txt` and a page for each of them. */
import { isPublishedOperation, operationScopes } from '../application/manifest';
import type { AppManifest, OperationShape } from '../application/manifest';
import { translations } from '../http/problems';
import { usableCredentials } from '../identity/principal';
import type { Credential } from '../identity/principal';
import { wireInput } from '../schemas/input';
import { documentsFailure } from './openapi';

/** A documented error of the catalog, and the operations that may answer it. */
interface DocumentedError {
  code: string;
  status: number;
  message: unknown;
  operations: string[];
}

/** A caller of one kind, in words: the one who holds an API key, and everybody an operation for that kind alone admits. */
const KINDS = {
  user: { holder: 'a person', everybody: 'a person or an application that a person allowed' },
  service: { holder: 'a service', everybody: 'a service that acts for itself' },
} as const;

/**
 * Who may call beside what the scopes say, when the contract states it, and nothing for one that admits everybody. In words:
 * whoever reads a page knows neither the names of a contract nor why a call with the right scopes was refused.
 */
const callersOf = (operation: OperationShape): string => {
  const { actorKinds, credentials } = operation;
  // Both kinds are everybody.
  const kind = actorKinds?.length === 1 ? actorKinds[0] : undefined;
  if (!credentials) {
    return kind ? KINDS[kind].everybody : '';
  }
  const words: Record<Credential, string> = {
    session: "a person signed in to this service's own app",
    consent: 'an application that a person allowed',
    machine: 'a service with a token of its own',
    api_key: `${kind ? KINDS[kind].holder : 'a caller'} with an API key`,
  };
  return usableCredentials(operation)
    .map((credential) => words[credential])
    .join(' or ');
};

/** What a caller needs to run an operation: its scopes, the features its organization has enabled, and who it has to be. */
const requirementsOf = (operation: OperationShape) => {
  const scopes = operationScopes(operation).join(operation.scopeMatch === 'all' ? ' and ' : ' or ');
  const features = operation.requires?.join(' and ') ?? '';
  return { grants: scopes || 'Authenticated caller', features, callers: callersOf(operation) };
};

/** The page of one operation: its route, what it requires, its schemas and the errors it may answer. */
const operationPage = (operation: OperationShape, route: string, errorCodes: readonly string[]): string => {
  const { grants, features, callers } = requirementsOf(operation);
  const { access } = operation;
  const callerLines = [
    'Caller required',
    `Only ${callers}. Any other is answered FORBIDDEN, whatever its scopes.`,
    '',
  ];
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
    ...(callers ? callerLines : []),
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
    const { grants, features, callers } = requirementsOf(operation);
    permissions.push(
      `| ${name} | ${grants}${features && `; features ${features}`}${callers && `; only ${callers}`} |`
    );
    const needs = `${features && ` Requires the features ${features}.`}${callers && ` Only ${callers} may call it.`}`;
    index.push(`- [${name}](${base}${path}) — ${operation.description}${needs}`);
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
