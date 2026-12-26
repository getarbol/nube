#!/usr/bin/env node
/** Read project metadata without importing the app, evaluating Vite or printing script bodies. */
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { findPackageJSON } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: { help: { type: 'boolean' }, json: { type: 'boolean' } },
});
const manifest = resolve('package.json');

function installed(name) {
  try {
    return findPackageJSON(name, manifest);
  } catch (error) {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') {
      throw error;
    }
  }
}

function version(file) {
  return file ? JSON.parse(readFileSync(file, 'utf-8')).version : null;
}

function inspectProject() {
  const { scripts = {} } = JSON.parse(readFileSync(manifest, 'utf-8'));
  const nube = installed('@arbol-ai/nube');
  const skill = nube && join(dirname(nube), 'skills/nube');
  const hook = lstatSync('.vite-hooks/pre-commit', { throwIfNoEntry: false });
  const links = {};
  for (const harness of ['.agents', '.claude']) {
    const path = join(harness, 'skills/nube');
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (!stat) {
      links[harness] = 'absent';
      continue;
    }
    const linked =
      stat.isSymbolicLink() &&
      existsSync(path) &&
      skill &&
      existsSync(skill) &&
      realpathSync(path) === realpathSync(skill);
    links[harness] = linked ? 'installed' : 'inspect';
  }
  return {
    nube: version(nube),
    vitePlus: version(installed('vite-plus')),
    tasks: ['prepare', 'typecheck', 'check', 'verify', 'test'].filter((name) => Object.hasOwn(scripts, name)),
    sources: ['routes', 'mcp/tools', 'app', 'durable-objects', 'crons', 'queues'].filter((path) =>
      existsSync(path)
    ),
    generatedApp: existsSync('.nube/app.ts'),
    executableHook: Boolean(hook?.isFile() && hook.mode & 0o111),
    links,
  };
}

if (values.help) {
  console.info('Run from the Worker root. Use --json for structured output. Reads metadata only.');
} else if (existsSync(manifest)) {
  const report = inspectProject();
  if (values.json) {
    console.info(JSON.stringify(report));
  } else {
    console.info('Nube', report.nube ?? 'unresolved', '· Vite Plus', report.vitePlus ?? 'unresolved');
    console.info('Package tasks', report.tasks.join(', ') || 'none detected');
    console.info('Source folders', report.sources.join(', ') || 'none detected');
    console.info('Generated app', report.generatedApp ? 'present' : 'absent');
    console.info('Executable pre-commit file', report.executableHook ? 'present' : 'absent');
    for (const [harness, state] of Object.entries(report.links)) {
      console.info(harness, state);
    }
  }
} else {
  console.error('No package.json here. Change to the Worker directory and try again.');
  process.exitCode = 1;
}
