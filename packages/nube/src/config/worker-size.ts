/**
 * What a built Worker carries. What is left of a large package is there because a module imports it, and only
 * the project knows whether each isolate needs it as it starts.
 */

/** A file of a build, as Rolldown describes it. */
export interface BuiltFile {
  readonly type: 'chunk' | 'asset';
  readonly fileName: string;
  readonly isEntry?: boolean;
  /** The files it imports as it loads. */
  readonly imports?: readonly string[];
  /** Its modules by their path, with the characters each one keeps. */
  readonly modules?: Readonly<Record<string, { readonly renderedLength: number }>>;
}

/** The least a package takes, in kB before minifying, for the build to name it. */
const LARGE = 100;

/** What every Worker of Nube starts with, which is not the project's to change. */
const OWN = new Set(['@arbol-ai/nube', 'typebox']);

/** The package a module is of, such as `pdf-lib` or `@scope/name`; none for one of the project. */
const readPackageName = (path: string): string | undefined =>
  /^.*[\\\/]node_modules[\\\/]((?:@[^\\\/]+[\\\/])?[^\\\/]+)/v.exec(path)?.[1]?.replace('\\', '/');

/** The files named and every one they import, or those do, each once. */
export const followImports = (
  named: readonly string[],
  listImports: (name: string) => readonly string[],
): ReadonlySet<string> => {
  const followed = new Set(named);
  // A set also visits what is added while it is read, so this ends with the last import.
  for (const name of followed) {
    for (const imported of listImports(name)) {
      followed.add(imported);
    }
  }
  return followed;
};

/**
 * The large packages a project's Worker loads as it starts, the largest first, each with its kB before
 * minifying.
 */
export const largePackages = (files: readonly BuiltFile[]): [name: string, kilobytes: number][] => {
  const sizes = new Map<string, number>();
  const byName = new Map(files.map((file) => [file.fileName, file]));
  const entries = files.filter(({ isEntry }) => isEntry).map(({ fileName }) => fileName);
  // What a Worker loads as it starts is its entry and what that one imports, but not what it imports with `import()`.
  for (const file of followImports(entries, (name) => byName.get(name)?.imports ?? [])) {
    for (const [path, { renderedLength }] of Object.entries(byName.get(file)?.modules ?? {})) {
      const name = readPackageName(path);
      if (name && !OWN.has(name)) {
        sizes.set(name, (sizes.get(name) ?? 0) + renderedLength / 1000);
      }
    }
  }
  return [...sizes]
    .filter(([, kilobytes]) => kilobytes >= LARGE)
    .map(([name, kilobytes]): [string, number] => [name, Math.round(kilobytes)])
    .toSorted(([, one], [, other]) => other - one);
};

/** What the build says of the large packages a Worker loads as it starts, or nothing when it has none. */
export const sizeNotice = (files: readonly BuiltFile[]): string | undefined => {
  const large = largePackages(files);
  if (large.length === 0) {
    return undefined;
  }
  const names = large.map(([name, kilobytes]) => `${name} (${kilobytes} kB)`).join(', ');
  return `The Worker loads these large packages each time it starts: ${names}. Import one that few requests use where they use it, with \`await import()\`. The sizes are before minifying.`;
};
