/**
 * Plan a release only after its changelog entry is ready: `hasNotes` says so, and `missing` is what npm does
 * not have yet. Registry errors never authorize a publish.
 */
export const releasePlan = async <T extends { name: string; version: string }>(
  packages: readonly T[],
  changelog: string,
  lookup: (url: string) => Promise<Response> = fetch,
) => {
  const version = packages[0]?.version;
  if (!version || packages.some((pkg) => pkg.version !== version)) {
    throw new Error('The packages must share one version.');
  }
  const missing: T[] = [];
  const section = changelog
    .split(/^## /mv)
    .slice(1)
    .find((entry) => entry.startsWith(`${version} - `));
  if (!section?.split('\n').slice(1).join('\n').trim()) {
    return { version, hasNotes: false, missing };
  }
  for (const pkg of packages) {
    const response = await lookup(`https://registry.npmjs.org/${encodeURIComponent(pkg.name)}/${version}`);
    if (response.status === 404) {
      missing.push(pkg);
      continue;
    }
    if (!response.ok) {
      throw new Error(`Cannot check ${pkg.name}@${version} on npm (HTTP ${response.status}).`);
    }
    const published = await response.json();
    if (
      !published ||
      typeof published !== 'object' ||
      !('name' in published) ||
      published.name !== pkg.name ||
      !('version' in published) ||
      published.version !== version
    ) {
      throw new Error(`Unexpected registry response for ${pkg.name}@${version}.`);
    }
  }
  return { version, hasNotes: true, missing };
};
