/** Link the installed skill in a local consumer only. No project imports, network or hook activation. */
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { env } from 'node:process';

/** Only link for the local package whose exact dependency or script permission the project declares. */
const consumer = () => {
  const { CI, INIT_CWD, NUBE_SKIP_SKILLS, npm_config_global } = env;
  if ((CI && CI !== 'false') || NUBE_SKIP_SKILLS === '1' || npm_config_global === 'true') {
    return;
  }
  const own = resolve(import.meta.dirname, '..');
  const root = resolve(INIT_CWD || join(own, '../../..'));
  const manifest = join(root, 'package.json');
  const dependency = join(root, 'node_modules/@arbol-ai/nube');
  if (root === homedir() || !existsSync(manifest) || !existsSync(dependency)) {
    return;
  }
  if (realpathSync(dependency) !== realpathSync(own) || !existsSync(join(own, 'skills/nube/SKILL.md'))) {
    return;
  }
  const project = JSON.parse(readFileSync(manifest, 'utf-8'));
  const direct = [project.dependencies, project.devDependencies, project.optionalDependencies];
  // An initial add can run before the manifest is saved. Only honor an explicit approval in that case.
  const name = '@arbol-ai/nube';
  const trusted = Array.isArray(project.trustedDependencies) && project.trustedDependencies.includes(name);
  const { version } = JSON.parse(readFileSync(join(own, 'package.json'), 'utf-8'));
  const allowed =
    project.allowScripts?.[name] === true || project.allowScripts?.[`${name}@${version}`] === true;
  if (trusted || allowed || direct.some((group) => group && Object.hasOwn(group, name))) {
    return root;
  }
};

try {
  const root = consumer();
  if (root) {
    const { linkAgentSkills } = await import('../dist/tooling/agent-skills.js');
    linkAgentSkills(root);
  }
} catch {
  // A read-only checkout or a custom skill belongs to the consumer. Never replace it or fail installation.
  console.warn('@arbol-ai/nube skipped skill links. Run vp exec nube skills to inspect the project.');
}
