/** Check each published declaration, including files directly inside the gitignored build directory. */
import { globSync } from 'node:fs';

const declarations = globSync('packages/nube/dist/**/*.d.ts');
if (!declarations.length) {
  throw new Error('Build Nube before checking its declarations.');
}
const lint = Bun.spawnSync(
  [
    process.execPath,
    'lint',
    '--no-script',
    '-c',
    'scripts/lint-declarations.json',
    '--no-ignore',
    ...declarations,
  ],
  { stdout: 'inherit', stderr: 'inherit' }
);
process.exitCode = lint.exitCode;
