/**
 * Template files as `nube init` lays them out: read by layer, filled in, and joined over the layers below, JSON
 * field by field and in the form the project's formatter writes.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

import { isRecord } from '../core/internal/checks';

/** A layer's JSON over the one below it: objects merged field by field, lists joined without repeats. */
export const mergeJson = (base: unknown, layer: unknown): unknown => {
  if (Array.isArray(base) && Array.isArray(layer)) {
    return [...new Set([...base, ...layer])];
  }
  if (isRecord(base) && isRecord(layer)) {
    const merged: Record<string, unknown> = { ...base };
    for (const [key, value] of Object.entries(layer)) {
      merged[key] = Object.hasOwn(base, key) ? mergeJson(base[key], value) : value;
    }
    return merged;
  }
  return layer;
};

/** The fields of a package.json whose keys are package names, which formatters keep sorted. */
const DEPENDENCIES = new Set(['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']);

/**
 * JSON as the project's formatter writes it: objects one field per line, a list of scalars on one line when
 * it fits in 110 columns, and dependency maps in name order.
 */
export const formatJson = (value: unknown, indent = '', key = ''): string => {
  if (Array.isArray(value)) {
    const elements = value.map((element) => formatJson(element, `${indent}  `));
    const inline = `[${elements.join(', ')}]`;
    const scalarsOnly = value.every((element) => typeof element !== 'object' || element === null);
    // The formatter breaks a package.json's workspaces whatever their length.
    if (scalarsOnly && key !== 'workspaces' && indent.length + key.length + inline.length <= 106) {
      return inline;
    }
    const itemLines = elements.map((element) => `${indent}  ${element}`).join(',\n');
    return `[\n${itemLines}\n${indent}]`;
  }
  if (isRecord(value)) {
    const entries = DEPENDENCIES.has(key)
      ? Object.entries(value).toSorted(([a], [b]) => (a < b ? -1 : Number(a > b)))
      : Object.entries(value);
    if (!entries.length) {
      return '{}';
    }
    const fields = entries.map(
      ([name, child]) => `${indent}  ${JSON.stringify(name)}: ${formatJson(child, `${indent}  `, name)}`
    );
    const fieldLines = fields.join(',\n');
    return `{\n${fieldLines}\n${indent}}`;
  }
  return JSON.stringify(value);
};

/** Every template file of a layer, by the path it takes in the project. */
const templateFiles = (template: string): Map<string, string> => {
  const files = new Map<string, string>();
  for (const file of readdirSync(template, { recursive: true, withFileTypes: true })) {
    if (file.isFile() && file.name.endsWith('.template')) {
      const source = resolve(file.parentPath, file.name);
      files.set(relative(template, source).replace(/\.template$/, ''), source);
    }
  }
  return files;
};

/** A template's text with each placeholder replaced by what it stands for. */
const filledTemplate = (text: string, placeholders: Readonly<Record<string, string>>): string => {
  let filled = text;
  for (const [placeholder, value] of Object.entries(placeholders)) {
    filled = filled.replaceAll(placeholder, value);
  }
  return filled;
};

/** A file over the one a lower layer wrote: a JSON file joins it, any other replaces it. */
const layered = (path: string, below: string | undefined, text: string): string => {
  if (below === undefined || !path.endsWith('.json')) {
    return text;
  }
  return `${formatJson(mergeJson(JSON.parse(below), JSON.parse(text)))}\n`;
};

/** Lays a template over `files`, by the path each of its files takes, with its placeholders filled in. */
export const layTemplate = (
  files: Map<string, string>,
  template: string,
  placeholders: Readonly<Record<string, string>>
): void => {
  for (const [path, source] of templateFiles(template)) {
    const text = filledTemplate(readFileSync(source, 'utf-8'), placeholders);
    files.set(path, layered(path, files.get(path), text));
  }
};
