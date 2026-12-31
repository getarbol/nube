/**
 * Publishes the packed tarballs of @arbol-ai/nube and create-nube to npm, a prerelease under its own
 * dist-tag. They share one version, and Nube goes first, since create-nube requires it. Bun packs them; npm
 * publishes them, since npm's CLI alone exchanges the workflow's OIDC token for trusted publishing and
 * attests provenance. The publish workflow runs it, with `bun scripts/publish.ts --publish`, after checking
 * the same plan with `--plan`.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { releasePlan } from './release';

const action = process.argv.at(2);
if (action !== '--plan' && action !== '--publish') {
  throw new Error('Choose --plan to inspect the release or --publish to upload its missing packages.');
}
const manifests = ['nube', 'create-nube'].map((name) => {
  const cwd = resolve('packages', name);
  const manifest = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf-8')) as {
    name: string;
    version: string;
  };
  return { cwd, ...manifest };
});
const { version, hasNotes, missing } = await releasePlan(manifests, readFileSync('CHANGELOG.md', 'utf-8'));
if (action === '--plan') {
  console.info(`version=${version}`);
  console.info(`release=${hasNotes}`);
  console.info(`publish=${missing.length > 0}`);
} else if (missing.length > 0) {
  const directory = mkdtempSync(join(tmpdir(), 'nube-release-'));
  try {
    for (const manifest of missing) {
      const { cwd } = manifest;
      // A prerelease (4.0.0-next.0) goes out under its own tag (next), so `latest` never moves to it.
      const prerelease = /^\d+\.\d+\.\d+-([a-z]+)/v.exec(manifest.version)?.[1];
      execFileSync('bun', ['pm', 'pack', '--destination', directory], { cwd, stdio: 'pipe' });
      const archive = `${manifest.name.replace('@', '').replace('/', '-')}-${manifest.version}.tgz`;
      execFileSync(
        'npm',
        [
          'publish',
          join(directory, archive),
          '--ignore-scripts',
          '--registry=https://registry.npmjs.org/',
          '--access=public',
          ...(prerelease ? ['--tag', prerelease] : []),
        ],
        { stdio: 'inherit' },
      );
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
