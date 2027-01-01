/**
 * The Worker, tenant and readability rules for Bun and existing Vite+ projects. Each rule names a mistake
 * that types cannot see and explains how to correct it.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';

/** `{ redirect: 'error' }`, wherever it is written: in a Worker it only ever reaches fetch. */
const isRedirectError = (node) => {
  const key = node.key.type === 'Identifier' ? node.key.name : node.key.value;
  return (
    !node.computed && key === 'redirect' && node.value.type === 'Literal' && node.value.value === 'error'
  );
};

/** The opening words of the description `nube gen` writes for a new route or tool. */
const GENERATED_DESCRIPTION = 'Write one sentence that tells ';

/**
 * Every node below `node`, itself included. `parent` points back up, so it is never followed.
 *
 * @yields {object} Each node, the outer one first.
 */
const descendants = function* descendants(node) {
  if (Array.isArray(node)) {
    for (const child of node) {
      yield* descendants(child);
    }
    return;
  }
  if (!node || typeof node !== 'object' || typeof node.type !== 'string') {
    return;
  }
  yield node;
  for (const [key, value] of Object.entries(node)) {
    if (key !== 'parent') {
      yield* descendants(value);
    }
  }
};

/** The name an identifier holds, or the property a member expression reads: `auth.organizationId`. */
const readName = (node) => {
  if (node?.type === 'Identifier') {
    return node.name;
  }
  if (node?.type === 'MemberExpression' && !node.computed) {
    return node.property.name;
  }
  return undefined;
};

/** Whether a predicate or a column map names `organizationId`, as a column or as an object key. */
const namesOrganization = (node) =>
  [...descendants(node)].some(
    (part) =>
      (part.type === 'MemberExpression' && readName(part) === 'organizationId') ||
      (part.type === 'Property' && readName(part.key) === 'organizationId'),
  );

/** What a handler asks and says of access, each one answered by a promise: the verbs of `AccessCheck`. */
const ACCESS_VERBS = new Set([
  'check',
  'list',
  'listActions',
  'listPeople',
  'register',
  'unregister',
  'grant',
  'revoke',
]);

/**
 * Whether the place an expression is in reads a promise as if it were its answer, or drops it. Awaited,
 * returned, kept in a variable or handed to something else, such as `Promise.all`, it is somebody's to
 * await.
 */
const isUnawaited = (node) => {
  const { parent } = node;
  switch (parent?.type) {
    case 'ExpressionStatement':
    case 'UnaryExpression':
    case 'BinaryExpression': {
      return true;
    }
    case 'IfStatement':
    case 'WhileStatement':
    case 'DoWhileStatement':
    case 'ForStatement': {
      return parent.test === node;
    }
    case 'ConditionalExpression': {
      return parent.test === node || isUnawaited(parent);
    }
    case 'LogicalExpression': {
      return parent.left === node || isUnawaited(parent);
    }
    case 'ChainExpression':
    case 'ParenthesizedExpression':
    case 'TSNonNullExpression':
    case 'TSAsExpression': {
      return isUnawaited(parent);
    }
    default: {
      return false;
    }
  }
};

/** The value of a literal object's field: the `where` of `findMany({ where })`. */
const field = (literal, name) => {
  if (literal?.type !== 'ObjectExpression') {
    return undefined;
  }
  const found = literal.properties.find((entry) => entry.type === 'Property' && readName(entry.key) === name);
  return found?.value;
};

/** The folder of the nearest package.json above a file: the project whose `database/` declares its tables. */
const projectRoot = (file) => {
  let directory = dirname(file);
  while (!statSync(join(directory, 'package.json'), { throwIfNoEntry: false })?.isFile()) {
    const parent = dirname(directory);
    if (parent === directory) {
      return undefined;
    }
    directory = parent;
  }
  return directory;
};

/** The source files under a folder, tests left out. */
const sourceFiles = (directory) => {
  const entries = readdirSync(directory, { withFileTypes: true, recursive: true });
  const files = entries
    .filter(
      (entry) => entry.isFile() && /\.[cm]?[jt]s$/v.test(entry.name) && !/\.(test|spec)\./v.test(entry.name),
    )
    .map((entry) => join(entry.parentPath, entry.name));
  return files;
};

/** The tenant tables each project declares, read once per project for the whole lint run. */
const tablesByProject = new Map();

/**
 * The tables of a project that hold an `organizationId` column: each `const notes = pgTable('notes', {
 * organizationId: … })` in `database/`. The preset's `settings.nube.tenantTables` replaces the discovery, for
 * tables declared elsewhere.
 */
const tenantTables = (context) => {
  const declared = context.settings.nube?.tenantTables;
  if (Array.isArray(declared)) {
    return new Set(declared);
  }
  const root = projectRoot(context.filename);
  if (!root) {
    return new Set();
  }
  if (tablesByProject.has(root)) {
    return tablesByProject.get(root);
  }
  const tables = new Set();
  tablesByProject.set(root, tables);
  const database = join(root, 'database');
  if (!statSync(database, { throwIfNoEntry: false })?.isDirectory()) {
    return tables;
  }
  // Vite's parser is oxc, the parser oxlint runs; every Nube project installs Vite.
  const { parseSync } = createRequire(import.meta.url)('vite');
  for (const file of sourceFiles(database)) {
    const { program } = parseSync(file, readFileSync(file, 'utf-8'));
    for (const node of descendants(program)) {
      const columns =
        node.type === 'VariableDeclarator' && node.init?.type === 'CallExpression' && node.init.arguments[1];
      if (columns && node.id.type === 'Identifier' && namesOrganization(columns)) {
        tables.add(node.id.name);
      }
    }
  }
  return tables;
};

/** The calls chained on a call, the nearest first: `.set(…)` and `.where(…)` of `db.update(notes)`. */
const chainedCalls = (node) => {
  const member = node.parent;
  if (member?.type !== 'MemberExpression' || member.object !== node) {
    return [];
  }
  const call = member.parent;
  if (call?.type !== 'CallExpression' || call.callee !== member) {
    return [];
  }
  return [call, ...chainedCalls(call)];
};

/**
 * The table a call queries and the predicate that filters it: `db.query.notes.findMany({ where })`, or
 * `db.select().from(notes).where(…)`, `db.update(notes).set(…).where(…)` and `db.delete(notes).where(…)`.
 * Only the fluent chain that owns the table counts: a sibling query cannot filter it. A join is left to a
 * person, since its predicate can filter through another table.
 */
const query = (node) => {
  if (node.callee.type !== 'MemberExpression') {
    return undefined;
  }
  const verb = readName(node.callee);
  const receiver = node.callee.object;
  const isRelational = receiver.type === 'MemberExpression' && readName(receiver.object) === 'query';
  if (isRelational && (verb === 'findFirst' || verb === 'findMany')) {
    return { table: readName(receiver), predicate: field(node.arguments[0], 'where') };
  }
  if (verb !== 'from' && verb !== 'update' && verb !== 'delete') {
    return undefined;
  }
  const chained = chainedCalls(node);
  if (chained.some((call) => readName(call.callee)?.toLowerCase().endsWith('join'))) {
    return undefined;
  }
  const filter = chained.findLast((call) => readName(call.callee) === 'where');
  return { table: readName(node.arguments[0]), predicate: filter?.arguments[0] };
};

/** Calls `onQuery` with each query of a tenant table in the file, and the predicate that filters it. */
const tenantQueries = (context, onQuery) => {
  const tables = tenantTables(context);
  if (tables.size === 0) {
    return {};
  }
  return {
    CallExpression(node) {
      const statement = query(node);
      if (statement?.table && tables.has(statement.table)) {
        onQuery(node, statement.predicate);
      }
    },
  };
};

/** The function a node runs in: the nearest function above it. */
const enclosingFunction = (node) => {
  let { parent } = node;
  while (parent && !parent.type.includes('Function')) {
    ({ parent } = parent);
  }
  return parent;
};

/** Whether a function receives `errors` from its context: `({ errors, input }) => …`, a handler or a tool. */
const receivesErrors = (handler) => {
  const [context] = handler?.params ?? [];
  const receives =
    context?.type === 'ObjectPattern' &&
    context.properties.some(
      (entry) =>
        entry.type === 'Property' && readName(entry.key) === 'errors' && readName(entry.value) === 'errors',
    );
  return receives;
};

/** Nouns that fit any value and verbs that fit any function: alone, neither says what a name is for. */
const GENERIC_WORDS = new Set(
  [
    'data datum info item items thing things stuff object objects obj value values val',
    'result results res ret temp tmp misc foo bar baz arr str num fn cb',
    'helper helpers util utils utility utilities manager common shared',
    'get set do process handle manage run execute perform load read fetch check',
  ].flatMap((line) => line.split(' ')),
);
/** Words that tell one value from another without saying what either is: `newItem` is as empty as `item`. */
const QUALIFIERS = new Set(
  'a an the my new old current other some first last next previous final raw'.split(' '),
);

/** The words of a camelCase, PascalCase, UPPER_SNAKE_CASE or kebab-case name, in lowercase and without digits. */
const splitWords = (name) =>
  name
    .replaceAll(/([a-z0-9])([A-Z])|([A-Z])([A-Z][a-z])/gv, '$1$3 $2$4')
    .toLowerCase()
    .split(/[^a-z]+/v)
    .filter(Boolean);

/**
 * Whether a name is made only of words that fit anything, such as `data`, `processData` or `newItem`. `fetch`
 * alone is the platform's own function, or what stands in for it.
 */
const isGeneric = (name) => {
  if (name === 'fetch') {
    return false;
  }
  const said = splitWords(name).filter((word) => !QUALIFIERS.has(word));
  return said.length > 0 && said.every((word) => GENERIC_WORDS.has(word));
};

/** The node that encloses another and answers `matches`, or undefined. */
const enclosing = (node, matches) => {
  let current = node.parent;
  while (current && !matches(current)) {
    current = current.parent;
  }
  return current;
};

/** Whether a type is `unknown` or a type parameter in scope, so what has it means nothing more specific yet. */
const saysNothing = (type, node) => {
  if (type?.type === 'TSUnknownKeyword') {
    return true;
  }
  const name = type?.type === 'TSTypeReference' && readName(type.typeName);
  const declares = (outer) =>
    outer.typeParameters?.params?.some((parameter) => readName(parameter.name) === name);
  return Boolean(name) && Boolean(enclosing(node, declares));
};

/**
 * Whether a generic name is the honest one: a parameter typed `unknown` or `T`, one of a pair such as `[key,
 * value]`, a field under the name another object gives it, `const { data } = useQuery()`, or part of a type,
 * whose names document a shape.
 */
const isHonest = (identifier) => {
  const holder = identifier.parent?.type === 'AssignmentPattern' ? identifier.parent : identifier;
  const { parent } = holder;
  if (parent?.type === 'ArrayPattern' || parent?.type.startsWith('TS')) {
    return true;
  }
  if (parent?.type === 'Property' && parent.parent?.type === 'ObjectPattern') {
    return readName(parent.key) === identifier.name;
  }
  return saysNothing(identifier.typeAnnotation?.typeAnnotation, identifier);
};

/**
 * What a reader has to hold in mind while reading its body: each costs a point, and one more per level of
 * nesting.
 */
const NESTING = new Set([
  'ConditionalExpression',
  'CatchClause',
  'DoWhileStatement',
  'ForInStatement',
  'ForOfStatement',
  'ForStatement',
  'SwitchStatement',
  'WhileStatement',
]);

/**
 * Whether a node opens a run of one logical operator: `a && b && c` reads as one condition, `a && b || c` as
 * two.
 */
const opensCondition = (node) =>
  node.type === 'LogicalExpression' && node.operator !== '??' && node.parent.operator !== node.operator;

/** The nodes directly below another. */
const listChildren = (node) =>
  Object.entries(node)
    .filter(([key]) => key !== 'parent')
    .flatMap(([, child]) => child)
    .filter((child) => typeof child?.type === 'string');

/**
 * What following a function costs, point by point, as Sonar's Cognitive Complexity counts it: a branch, a
 * loop or a `catch` costs one and one more for each level it is nested in, an `else` and each run of `&&` or
 * `||` cost one. `??` and `?.` cost nothing, and a function inside another is counted on its own.
 *
 * @yields {{ node: object; points: number }} Each part that costs something.
 */
const findCosts = function* findCosts(node, depth) {
  if (node.type.includes('Function')) {
    return;
  }
  if (node.type === 'IfStatement') {
    const isElseIf = node.parent.type === 'IfStatement' && node.parent.alternate === node;
    yield { node, points: isElseIf ? 1 : 1 + depth };
    yield* findCosts(node.test, depth);
    yield* findCosts(node.consequent, depth + 1);
    if (node.alternate?.type === 'IfStatement') {
      yield* findCosts(node.alternate, depth);
    } else if (node.alternate) {
      yield { node: node.alternate, points: 1 };
      yield* findCosts(node.alternate, depth + 1);
    }
    return;
  }
  const nests = NESTING.has(node.type);
  if (nests || opensCondition(node)) {
    yield { node, points: nests ? 1 + depth : 1 };
  }
  for (const child of listChildren(node)) {
    yield* findCosts(child, nests ? depth + 1 : depth);
  }
};

/** A rule that refuses some forms of code wherever they are written, each with what to write instead. */
const refusing = (description, forms) => ({
  meta: {
    type: 'suggestion',
    docs: { description },
    messages: Object.fromEntries(Object.entries(forms).map(([name, { message }]) => [name, message])),
    schema: [],
  },
  create: (context) =>
    Object.fromEntries(
      Object.entries(forms).map(([messageId, { selector }]) => [
        selector,
        (node) => context.report({ node, messageId }),
      ]),
    ),
});

const plugin = {
  meta: { name: 'nube' },
  rules: {
    'no-legacy-syntax': refusing('Disallow the forms that newer JavaScript and TypeScript replaced.', {
      functionExpression: {
        selector:
          ':not(MethodDefinition, Property[method=true], Property[kind=/^[gs]et$/]) > FunctionExpression[generator=false]',
        message: 'Write a const arrow, or a method when it reads `this`.',
      },
      prototype: {
        selector: "MemberExpression[property.name='prototype']",
        message:
          'Write a class, or an object with its methods: nothing reads or changes a prototype by hand.',
      },
      promiseConstructor: {
        selector: "NewExpression[callee.name='Promise']",
        message: 'Write an async function, or `Promise.withResolvers()` for what an event answers.',
      },
      forIn: {
        selector: 'ForInStatement',
        message:
          'Write `for (const [key, value] of Object.entries(held))`: `for in` reads inherited keys too.',
      },
      enum: {
        selector: 'TSEnumDeclaration',
        message: 'Write a union of literals, or an object `as const`.',
      },
      exportAssignment: {
        selector: 'TSExportAssignment',
        message: 'Write `export` or `export default`: every module is an ES module.',
      },
      accessibility: {
        selector:
          ':matches(MethodDefinition, PropertyDefinition, TSParameterProperty)[accessibility=/^(?:private|public)$/]',
        message:
          'Write `#name` for what is private, which holds at run time too, and nothing for what is public.',
      },
    }),
    'no-legacy-api': refusing('Disallow what `Temporal` and `Uint8Array` replaced in Workers and in Bun.', {
      date: {
        selector:
          ":matches(NewExpression, CallExpression)[callee.name='Date']:not([arguments.0.property.name='epochMilliseconds'])",
        message:
          'Write `Temporal.Now.instant()`, `Temporal.PlainDate.from(day)` or another type of `Temporal`.',
      },
      dateMethod: {
        selector: "MemberExpression[object.name='Date']",
        message: 'Write `Temporal.Now.instant().epochMilliseconds`, or `Temporal.Instant.from(text)`.',
      },
      buffer: {
        selector: "MemberExpression[object.name='Buffer']",
        message:
          'Write `Uint8Array`: it has `toBase64()` and `toHex()`, and `Uint8Array.fromBase64(text)` and `Uint8Array.fromHex(text)`.',
      },
      encodeBase64: {
        selector: "CallExpression[callee.name='btoa']",
        message: 'Write `new TextEncoder().encode(text).toBase64()`, which takes any character.',
      },
      decodeBase64: {
        selector: "CallExpression[callee.name='atob']",
        message:
          "Write `Uint8Array.fromBase64(text)`, with `{ alphabet: 'base64url' }` for what a URL carries.",
      },
    }),
    'no-unknown-cast': refusing('Disallow a type forced through `unknown`.', {
      unknownCast: {
        selector: 'TSAsExpression > TSAsExpression > TSUnknownKeyword',
        message:
          '`as unknown as` hides a type that does not match. Correct the type, or check the value with a schema.',
      },
    }),
    'cognitive-complexity': {
      meta: {
        type: 'suggestion',
        docs: { description: 'Limit how much a reader has to hold in mind to follow one function.' },
        messages: {
          tooComplex:
            'Following this function costs {{total}} points and the limit is {{max}}: a branch, a loop or a mixed condition costs one, and one more per level of nesting. Line {{line}} costs the most. Return early, or give a step a name in a function of its own.',
        },
        schema: [
          {
            type: 'object',
            properties: { max: { type: 'integer', minimum: 1 } },
            additionalProperties: false,
          },
        ],
      },
      create(context) {
        const max = context.options[0]?.max ?? 15;
        const limit = (node) => {
          const costs = node.body ? [...findCosts(node.body, 0)] : [];
          const total = costs.reduce((sum, { points }) => sum + points, 0);
          if (total > max) {
            const [heaviest] = costs.toSorted((left, right) => right.points - left.points);
            const { line } = heaviest.node.loc.start;
            context.report({ node: node.id ?? node, messageId: 'tooComplex', data: { total, max, line } });
          }
        };
        return {
          FunctionDeclaration: limit,
          FunctionExpression: limit,
          ArrowFunctionExpression: limit,
        };
      },
    },
    'no-generic-name': {
      meta: {
        type: 'suggestion',
        docs: { description: 'Disallow a declared name, or a file name, that would fit anything.' },
        messages: {
          generic:
            "'{{name}}' would fit anything. Name what it holds or does in the domain, such as note, page, delay or listNotes.",
          genericFile:
            "A file named '{{name}}' collects anything. Name it after the one thing it holds, such as note-access or retry-delay.",
        },
        schema: [],
      },
      create(context) {
        return {
          'Program:exit'(program) {
            const [stem] = basename(context.filename).split('.');
            if (isGeneric(stem)) {
              context.report({ node: program, messageId: 'genericFile', data: { name: stem } });
            }
            for (const scope of context.sourceCode.scopeManager.scopes) {
              for (const { name, defs } of scope.variables) {
                const declared = defs.find(({ type }) => type !== 'ImportBinding')?.name;
                if (declared && isGeneric(name) && !isHonest(declared)) {
                  context.report({ node: declared, messageId: 'generic', data: { name } });
                }
              }
            }
          },
        };
      },
    },
    'no-fetch-redirect-error': {
      meta: {
        type: 'problem',
        docs: {
          description: "Disallow fetch's redirect: 'error', which a Worker refuses before sending anything.",
        },
        messages: {
          redirectError:
            "A Worker's fetch throws on redirect: 'error' before sending the request. Use redirect: 'manual' and refuse a 3xx answer yourself.",
        },
        schema: [],
      },
      create(context) {
        return {
          Property(node) {
            if (isRedirectError(node)) {
              context.report({ node, messageId: 'redirectError' });
            }
          },
        };
      },
    },
    'throw-error': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'Require throw errors.CODE() in a handler or tool, since building an error stops nothing.',
        },
        messages: {
          throwError:
            'Write throw errors.CODE() to end the operation. Building the error alone lets the handler go on, and returning it answers it as output.',
        },
        schema: [],
      },
      create(context) {
        return {
          ":matches(ExpressionStatement, ReturnStatement) > CallExpression[callee.object.name='errors'][callee.property.name=/^[A-Z][A-Z0-9_]*$/]"(
            node,
          ) {
            if (receivesErrors(enclosingFunction(node))) {
              context.report({ node, messageId: 'throwError' });
            }
          },
        };
      },
    },
    'await-access': {
      meta: {
        type: 'problem',
        docs: {
          description: 'Require await on what a handler asks of access, since a promise is always true.',
        },
        messages: {
          unawaited:
            'Write await access.{{verb}}(…). It answers a promise, which is always true, and a failure of it would go unseen.',
        },
        schema: [],
      },
      create(context) {
        return {
          CallExpression(node) {
            const { callee } = node;
            const verb = callee.type === 'MemberExpression' ? readName(callee) : undefined;
            if (ACCESS_VERBS.has(verb) && readName(callee.object) === 'access' && isUnawaited(node)) {
              context.report({ node, messageId: 'unawaited', data: { verb } });
            }
          },
        };
      },
    },
    'no-generated-description': {
      meta: {
        type: 'suggestion',
        docs: { description: 'Disallow the description nube gen writes for a new route or tool.' },
        messages: {
          generated:
            'Replace the generated example with the intended behavior and a caller-facing description.',
        },
        schema: [],
      },
      create(context) {
        return {
          "Property[key.name='description'] > Literal.value"(node) {
            if (typeof node.value === 'string' && node.value.startsWith(GENERATED_DESCRIPTION)) {
              context.report({ node, messageId: 'generated' });
            }
          },
        };
      },
    },
    'tenant-filter': {
      meta: {
        type: 'problem',
        docs: {
          description:
            "Require a query of a table with organizationId to filter on the caller's organization.",
        },
        messages: { unscoped: 'Scope this query to the verified organizationId in where.' },
        schema: [],
      },
      create(context) {
        return tenantQueries(context, (node, predicate) => {
          if (!namesOrganization(predicate)) {
            context.report({ node, messageId: 'unscoped' });
          }
        });
      },
    },
    'tenant-input': {
      meta: {
        type: 'suggestion',
        docs: {
          description: "Flag a tenant predicate that takes the organization from the caller's input.",
        },
        messages: {
          fromInput: 'Check the tenant predicate. Use the verified organizationId from auth.',
        },
        schema: [],
      },
      create(context) {
        return tenantQueries(context, (_node, predicate) => {
          for (const part of descendants(predicate)) {
            if (
              readName(part) === 'organizationId' &&
              part.type === 'MemberExpression' &&
              readName(part.object) === 'input'
            ) {
              context.report({ node: part, messageId: 'fromInput' });
            }
          }
        });
      },
    },
  },
};

export default plugin;
