import { execFileSync } from 'node:child_process';

/** Exercise a failing operation on the Worker's V8 engine family and carry its diagnostic into Bun. */
export const v8Error = (expression: string, value?: unknown): Error => {
  const program = `const input = JSON.parse(process.argv[1]); try { ${expression}; } catch (error) {
    process.stdout.write(JSON.stringify({ name: error.name, message: error.message, stack: error.stack }));
  }`;
  const diagnostic = execFileSync(
    'node',
    ['--input-type=module', '-e', program, JSON.stringify(value ?? null)],
    {
      encoding: 'utf-8',
    },
  );
  const failure = JSON.parse(diagnostic) as {
    name: 'TypeError' | 'RangeError' | 'SyntaxError';
    message: string;
    stack: string;
  };
  const Constructor = { TypeError, RangeError, SyntaxError }[failure.name];
  return Object.assign(new Constructor(failure.message), { stack: failure.stack });
};
