/** The text of a module that `nube gen` writes or adds to, as the project's formatter leaves it. */
import { parseSync } from 'vite';

/** The widest line the project's formatter writes, in characters. */
export const PRINT_WIDTH = 110;

/** `head{ a, b }tail`, as the formatter writes it: on one line when it fits, otherwise one entry per line. */
export const braces = (indent: string, head: string, entries: readonly string[], tail: string): string[] => {
  const line = `${indent}${head}{ ${entries.join(', ')} }${tail}`;
  if (line.length <= PRINT_WIDTH) {
    return [line];
  }
  const entryLines = entries.map((entry) => `${indent}  ${entry},`);
  return [`${indent}${head}{`, ...entryLines, `${indent}}${tail}`];
};

/** Names that a module takes from another. */
export interface Import {
  from: string;
  names: readonly string[];
  /** Whether it takes them as types alone. */
  isType?: boolean;
}
/** A statement that imports, where the module has it. */
interface PlacedImport extends Import {
  /** Those it takes as types, in a statement of types or one by one. */
  types: readonly string[];
  start: number;
  end: number;
  /** Whether it only names what it imports, so another name fits in it: no default, namespace or alias. */
  isPlain: boolean;
}

/** An import, with its names in the formatter's order. */
const importLine = ({ from, names, isType }: Import): string => {
  const sorted = [...new Set(names)].toSorted((one, other) => one.localeCompare(other));
  return braces('', `import ${isType ? 'type ' : ''}`, sorted, ` from '${from}';`).join('\n');
};

/** The block of imports a source goes in: a blank line parts one from the next. */
const importGroup = (from: string): string => {
  if (from.startsWith('.')) {
    return '2';
  }
  return from.startsWith('#') ? '1' : '0';
};

/** The formatter's order of imports: packages, then `#lib`, then `./`, and what runs before its types. */
const importOrder = ({ from, isType }: Import): string => `${importGroup(from)}${from} ${isType ? 1 : 0}`;

/** The imports of a module, in their order. */
const readImports = (text: string): PlacedImport[] =>
  parseSync('module.ts', text).program.body.flatMap((node) => {
    if (node.type !== 'ImportDeclaration') {
      return [];
    }
    const isType = node.importKind === 'type';
    const own = node.specifiers.flatMap((one) =>
      one.type === 'ImportSpecifier' &&
      one.imported.type === 'Identifier' &&
      one.imported.name === one.local.name
        ? [{ name: one.local.name, isAlone: one.importKind === 'type' }]
        : [],
    );
    return {
      from: node.source.value,
      names: own.filter(({ isAlone }) => !isAlone).map(({ name }) => name),
      types: own.filter(({ isAlone }) => isType || isAlone).map(({ name }) => name),
      isType,
      start: node.start,
      end: node.end,
      isPlain: own.length === node.specifiers.length && !own.some(({ isAlone }) => isAlone),
    };
  });

/** A module that also imports some names: beside those it takes from the same place, or in a line of its own. */
const withImport = (text: string, wanted: Import): string => {
  const imports = readImports(text);
  const same = imports.filter(({ from }) => from === wanted.from);
  // A name imported to run is a type too.
  const known = new Set(
    same.flatMap(({ names, types, isType }) => [...(isType ? [] : names), ...(wanted.isType ? types : [])]),
  );
  const names = wanted.names.filter((name) => !known.has(name));
  if (names.length === 0) {
    return text;
  }
  const beside = same.find(({ isPlain, isType = false }) => isPlain && isType === Boolean(wanted.isType));
  if (beside) {
    const line = importLine({ ...beside, names: [...beside.names, ...names] });
    return `${text.slice(0, beside.start)}${line}${text.slice(beside.end)}`;
  }
  const line = importLine({ ...wanted, names });
  const next = imports.find((one) => importOrder(one) > importOrder(wanted));
  if (next) {
    const gap = importGroup(next.from) === importGroup(wanted.from) ? '\n' : '\n\n';
    return `${text.slice(0, next.start)}${line}${gap}${text.slice(next.start)}`;
  }
  const last = imports.at(-1);
  if (last) {
    const gap = importGroup(last.from) === importGroup(wanted.from) ? '\n' : '\n\n';
    return `${text.slice(0, last.end)}${gap}${line}${text.slice(last.end)}`;
  }
  return text ? `${line}\n\n${text}` : `${line}\n`;
};

/** A module with more at its end, and the imports that asks for. What it already says stays as it is. */
export const extendModule = (text: string, imports: readonly Import[], lines: readonly string[]): string => {
  let extended = text;
  for (const wanted of imports) {
    extended = withImport(extended, wanted);
  }
  const before = extended.trimEnd();
  return `${before}${before ? '\n\n' : ''}${lines.join('\n')}\n`;
};
