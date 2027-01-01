/** Reads what project modules export with Oxc, without importing or executing them. */
import { readFileSync } from 'node:fs';
import { posix, relative } from 'node:path';

import { parseSync } from 'vite';

import { refuse } from '../../core/internal/checks';
import { checkSchedule } from './files';

/** What a module is to the generated application, which decides what it may import at runtime. */
type ModuleRole = 'route' | 'middleware' | 'config' | 'worker';

/**
 * The generated modules each role may not import, since they import it: a cycle. A `config` module imports
 * none.
 */
const CYCLIC: Readonly<Record<Exclude<ModuleRole, 'config'>, readonly string[]>> = {
  worker: ['worker', 'entry'],
  route: ['worker', 'entry', 'app', 'http'],
  middleware: ['worker', 'entry', 'app', 'http', 'base', 'middleware'],
};

/** The module a statement imports at runtime, or undefined for a type-only import and any other statement. */
const runtimeSource = (node: Statement): string | undefined => {
  if (node.type === 'ImportDeclaration') {
    return node.importKind === 'type' ? undefined : node.source.value;
  }
  if (node.type === 'ExportNamedDeclaration' || node.type === 'ExportAllDeclaration') {
    return node.exportKind === 'type' ? undefined : node.source?.value;
  }
  return undefined;
};

/** Refuses a runtime import that would form a cycle, or that only loads in workerd in a `config` module. */
const checkRuntimeImport = (source: string, role: ModuleRole, shown: string): void => {
  // `#nube//http` and `#nube/./http` reach the same module as `#nube/http`.
  const generated = /(?:\.nube\/|#nube\/)([^\/.?#]+)/v.exec(posix.normalize(source))?.[1];
  if (generated && (role === 'config' || CYCLIC[role].includes(generated))) {
    throw new TypeError(
      `Runtime import ${source} creates a generated-module cycle in ${shown}. Use a type-only import or shared domain module.`,
    );
  }
  const loadsInWorkerd =
    source.startsWith('cloudflare:') || /^@arbol-ai\/nube\/(?:workers|project)$/v.test(source);
  if (role === 'config' && loadsInWorkerd) {
    throw new TypeError(
      `Configuration must remain importable outside workerd: ${source} in ${shown}. Import its types only.`,
    );
  }
};

/**
 * Parses a project module of `root`, refusing runtime imports of generated modules that would form a cycle
 * and, in the modules that complete the application, imports that only load in workerd.
 */
export const readProjectModule = (root: string, file: string, role: ModuleRole) => {
  const shown = relative(root, file);
  const text = readFileSync(file, 'utf-8');
  const parsed = parseSync(file, text);
  const [mistake] = parsed.errors;
  if (mistake) {
    const lines = text.slice(0, mistake.labels[0]?.start ?? 0).split('\n');
    throw new TypeError(`${shown}:${lines.length}:${(lines.at(-1)?.length ?? 0) + 1}: ${mistake.message}`);
  }
  for (const source of parsed.program.body.map(runtimeSource)) {
    if (source) {
      checkRuntimeImport(source, role, shown);
    }
  }
  return parsed;
};

/** Whether a module exports a top-level `const` named `name`, such as the `Scope` of `auth.ts`. */
export const exportsConst = (root: string, file: string, name: string): boolean =>
  readProjectModule(root, file, 'route').program.body.some(
    (node) =>
      node.type === 'ExportNamedDeclaration' &&
      node.declaration?.type === 'VariableDeclaration' &&
      node.declaration.declarations.some(
        (declarator) => declarator.id.type === 'Identifier' && declarator.id.name === name,
      ),
  );

/** Whether a module exports a type named `name`, such as the `Note` beside the schema `Note`. */
export const exportsType = (root: string, file: string, name: string): boolean =>
  readProjectModule(root, file, 'route').program.body.some(
    (node) =>
      node.type === 'ExportNamedDeclaration' &&
      (node.declaration?.type === 'TSTypeAliasDeclaration' ||
        node.declaration?.type === 'TSInterfaceDeclaration') &&
      node.declaration.id.name === name,
  );

/** Whether a module has a default export, its own or one it passes on, such as the `defineAuth` of `auth.ts`. */
export const exportsDefault = (root: string, file: string): boolean =>
  readProjectModule(root, file, 'config').program.body.some(
    (node) =>
      node.type === 'ExportDefaultDeclaration' ||
      (node.type === 'ExportNamedDeclaration' &&
        node.specifiers.some(
          ({ exported }) => exported.type === 'Identifier' && exported.name === 'default',
        )),
  );

/** A module's statements, as Oxc parses them. */
type Statement = ReturnType<typeof parseSync>['program']['body'][number];
/** What a module may default-export: an expression or declaration, or the initializer of a const it names. */
type Exported =
  | Extract<Statement, { type: 'ExportDefaultDeclaration' }>['declaration']
  | Extract<Statement, { type: 'VariableDeclaration' }>['declarations'][number]['init'];

/** The `const` declarators a statement holds at the top level of its module, exported or not. */
const listConstants = (node: Statement) => {
  const declaration = node.type === 'ExportNamedDeclaration' ? node.declaration : node;
  const isConst = declaration?.type === 'VariableDeclaration' && declaration.kind === 'const';
  return isConst ? declaration.declarations : [];
};

/** The initializer of a top-level `const` of the module, exported or not. */
const constInitializer = (body: readonly Statement[], name: string): Exported | undefined => {
  const declarator = body
    .flatMap(listConstants)
    .findLast(({ id }) => id.type === 'Identifier' && id.name === name);
  return declarator?.init;
};

/** The initializer of a `const` a module of the Worker exports, without its `as` or `satisfies`. */
const exportedConstant = (root: string, file: string, name: string): Exported | undefined => {
  const exported = readProjectModule(root, file, 'worker').program.body.filter(
    (node) => node.type === 'ExportNamedDeclaration',
  );
  const initializer = constInitializer(exported, name);
  return initializer?.type === 'TSAsExpression' || initializer?.type === 'TSSatisfiesExpression'
    ? initializer.expression
    : initializer;
};

/**
 * The name of the local a statement exports as the module's default: `export default x`, `export { x as
 * default }`.
 */
const defaultLocal = (node: Statement): string | undefined => {
  if (node.type === 'ExportDefaultDeclaration') {
    return node.declaration.type === 'Identifier' ? node.declaration.name : undefined;
  }
  if (node.type !== 'ExportNamedDeclaration' || node.source) {
    return undefined;
  }
  const specifier = node.specifiers.find(
    ({ exported }) => exported.type === 'Identifier' && exported.name === 'default',
  );
  return specifier?.local.type === 'Identifier' ? specifier.local.name : undefined;
};

/** What a module default-exports: `export default x`, or the initializer of the local const it names. */
const defaultExpression = (body: readonly Statement[]): Exported | undefined => {
  const local = body.map(defaultLocal).findLast((name) => name !== undefined);
  if (local !== undefined) {
    return constInitializer(body, local);
  }
  const exported = body.find((node) => node.type === 'ExportDefaultDeclaration');
  return exported?.declaration;
};

/** An expression without the `as`, `satisfies`, `!` or parentheses around it, which leave its value as it is. */
const unwrap = (expression: Exported | undefined): Exported | undefined => {
  let current = expression;
  while (
    current?.type === 'TSAsExpression' ||
    current?.type === 'TSSatisfiesExpression' ||
    current?.type === 'TSNonNullExpression' ||
    current?.type === 'ParenthesizedExpression'
  ) {
    current = current.expression;
  }
  return current;
};

/** Resolve a file contract without evaluating its module or following an import. */
const declarationContract = (
  body: readonly Statement[],
): Extract<Exported, { type: 'ObjectExpression' }> | undefined => {
  const call = unwrap(defaultExpression(body));
  if (call?.type !== 'CallExpression') {
    return undefined;
  }
  const [contract] = call.arguments;
  let argument = !contract || contract.type === 'SpreadElement' ? undefined : unwrap(contract);
  if (argument?.type === 'Identifier') {
    argument = unwrap(constInitializer(body, argument.name));
  }
  return argument?.type === 'ObjectExpression' ? argument : undefined;
};

/**
 * The module whose default export a module has as its own, and nothing else: `export { default } from
 * './lookup.get'`.
 */
export const reexportedModule = (root: string, file: string): string | undefined => {
  const [statement, ...others] = readProjectModule(root, file, 'route').program.body;
  if (others.length > 0 || statement?.type !== 'ExportNamedDeclaration' || !statement.source) {
    return undefined;
  }
  const [specifier, ...more] = statement.specifiers;
  const names = [specifier?.local, specifier?.exported].map((node) =>
    node?.type === 'Identifier' ? node.name : undefined,
  );
  return more.length === 0 && names.every((name) => name === 'default') ? statement.source.value : undefined;
};

/** Whether `defineHandler` was given a function first, as before the handler was a field of its contract. */
const declaresHandlerFirst = (body: readonly Statement[]): boolean => {
  const call = unwrap(defaultExpression(body));
  const [first] = call?.type === 'CallExpression' ? call.arguments : [];
  return first?.type === 'ArrowFunctionExpression' || first?.type === 'FunctionExpression';
};

/**
 * The name of a contract's field, or undefined for one only running the module tells: a spread or a computed
 * key.
 */
const fieldName = (
  property: Extract<Exported, { type: 'ObjectExpression' }>['properties'][number],
): string | undefined => {
  if (property.type !== 'Property') {
    return undefined;
  }
  const { key, computed } = property;
  if (key.type === 'Literal') {
    return String(key.value);
  }
  return key.type === 'Identifier' && !computed ? key.name : undefined;
};

/** What a contract states in one of its fields, read and not run. */
const statedField = (body: readonly Statement[], name: string): Exported | undefined => {
  const property = declarationContract(body)?.properties.findLast((field) => fieldName(field) === name);
  return property?.type === 'Property' ? unwrap(property.value) : undefined;
};

/** The `operationId` a contract states as text. */
const statedName = (body: readonly Statement[]): string | undefined => {
  const stated = statedField(body, 'operationId');
  return stated?.type === 'Literal' && typeof stated.value === 'string' ? stated.value : undefined;
};

/**
 * Whether a route is an MCP tool too, or undefined when its contract hides it: only running a spread tells
 * its fields.
 */
const declaresMcp = (body: readonly Statement[]): boolean | undefined => {
  const exposure = statedField(body, 'mcp');
  // A visible opt-in needs a transport, whatever is spread after it.
  if (exposure && !(exposure.type === 'Literal' && exposure.value === false)) {
    return true;
  }
  const names = declarationContract(body)?.properties.map(fieldName);
  const hides = !names || names.lastIndexOf(undefined) > names.lastIndexOf('mcp');
  return hides ? undefined : false;
};

/** Whether a module default-exports a `defineHandler` contract, which only an API route may. */
export const declaresOperation = (root: string, file: string): boolean => {
  const declaration = unwrap(defaultExpression(readProjectModule(root, file, 'worker').program.body));
  return (
    declaration?.type === 'CallExpression' &&
    declaration.callee.type === 'Identifier' &&
    declaration.callee.name === 'defineHandler'
  );
};

/**
 * What discovery reads of a `defineHandler` route or `defineTool` module, which has one default export, the
 * declaration, and types: whether it is an MCP tool, and the `operationId` its contract states as text.
 */
export const declarationExports = (
  root: string,
  file: string,
  helperName: 'defineHandler' | 'defineTool',
): { mcp: boolean; operationId?: string | undefined } => {
  const parsed = readProjectModule(root, file, 'route');
  const names = new Set<string>();
  for (const statement of parsed.module.staticExports) {
    for (const entry of statement.entries) {
      if (!entry.isType) {
        names.add(entry.exportName.kind === 'Default' ? 'default' : (entry.exportName.name ?? '*'));
      }
    }
  }
  if (names.size !== 1 || !names.has('default')) {
    throw new TypeError(
      `${relative(root, file)} must default-export its ${helperName} declaration and nothing else. Keep helpers private or in _files.`,
    );
  }
  if (helperName === 'defineTool') {
    return { mcp: true };
  }
  const { body } = parsed.program;
  refuse(
    declaresHandlerFirst(body),
    `${relative(root, file)} writes its handler before its contract. The handler is a field of the contract: defineHandler({ …, async handler({ input }) { … } }).`,
  );
  const mcp = declaresMcp(body);
  if (mcp === undefined) {
    throw new TypeError(
      `${relative(root, file)} must write its defineHandler contract as an object, in the call or in a const of the module: prepare reads from it whether the route is an MCP tool.`,
    );
  }
  return { mcp, operationId: statedName(body) };
};

/**
 * The schedule a cron or Workflow module exports, `export const cron = '0 8 * * *'`, which the Worker's
 * configuration declares: it is read, not run, so it is a string literal. Undefined when the module exports
 * none.
 */
export const cronExpression = (root: string, file: string): string | undefined => {
  const cron = exportedConstant(root, file, 'cron');
  if (!cron) {
    return undefined;
  }
  const shown = relative(root, file);
  if (cron.type !== 'Literal' || typeof cron.value !== 'string') {
    throw new TypeError(`${shown}: write the schedule as a string literal, export const cron = '0 8 * * *'.`);
  }
  checkSchedule(shown, cron.value);
  return cron.value;
};

/** How a queue's consumer takes its messages, as Cloudflare names each setting. */
export interface QueueConsumer {
  deadLetterQueue?: string;
  maxBatchSize?: number;
  maxBatchTimeout?: number;
  maxConcurrency?: number;
  maxRetries?: number;
  retryDelay?: number;
  visibilityTimeoutMs?: number;
}
/** The settings a queue module may state. */
const CONSUMER_SETTINGS = [
  'deadLetterQueue',
  'maxBatchSize',
  'maxBatchTimeout',
  'maxConcurrency',
  'maxRetries',
  'retryDelay',
  'visibilityTimeoutMs',
] as const satisfies readonly (keyof QueueConsumer)[];

/**
 * The settings a queue module exports, `export const consumer = { maxBatchSize: 10, maxRetries: 5 }`: they
 * are read, not run, so each is a literal. Empty when the module exports none, which leaves Cloudflare's
 * defaults.
 */
export const queueConsumer = (root: string, file: string): QueueConsumer => {
  const consumer = exportedConstant(root, file, 'consumer');
  if (!consumer) {
    return {};
  }
  const refusal = `${relative(root, file)}: write consumer as an object of literals with Cloudflare's settings (${CONSUMER_SETTINGS.join(', ')}), export const consumer = { maxBatchSize: 10 }.`;
  if (consumer.type !== 'ObjectExpression') {
    throw new TypeError(refusal);
  }
  const settings = consumer.properties.map((property) => {
    const isPlain = property.type === 'Property' && property.key.type === 'Identifier';
    const setting =
      isPlain && CONSUMER_SETTINGS.find((name) => name === (property.key as { name: string }).name);
    const stated = isPlain && property.value.type === 'Literal' ? property.value.value : undefined;
    const isRight = typeof stated === (setting === 'deadLetterQueue' ? 'string' : 'number');
    refuse(!setting || !isRight, refusal);
    return [setting, stated];
  });
  return Object.fromEntries(settings) as QueueConsumer;
};
