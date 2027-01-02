/**
 * The MCP server's own description, written as Markdown in `mcp/`: `instructions.md` for every client that
 * connects, `guides/<name>.md` served as resources and prompts, and `skills/<name>.md` served as Agent
 * Skills.
 */
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { checkMcpResourceNames } from '../../core/application/define-app';
import type { McpConfiguration, McpGuide, McpSkill } from '../../core/application/manifest';
import { isKebabCase, refuse } from '../../core/internal/checks';
import { conventionFolder } from './files';

/** One Markdown file of an `mcp/` folder: its name and its text. */
interface MarkdownFile {
  name: string;
  path: string;
  text: string;
}

/** The Markdown files of a folder of `mcp/`, by name. Symlinks and other names are refused. */
const markdownFiles = (root: string, folder: string): MarkdownFile[] => {
  const directory = conventionFolder(root, folder);
  const entries = directory ? readdirSync(directory, { withFileTypes: true }) : [];
  return entries
    .filter((entry) => entry.name.endsWith('.md') && !entry.name.startsWith('.'))
    .map((entry) => {
      const file = join(entry.parentPath, entry.name);
      const path = relative(root, file);
      const name = entry.name.slice(0, -'.md'.length);
      refuse(!entry.isFile(), `MCP Markdown must be an ordinary file: ${path}`);
      refuse(
        !isKebabCase(name, { max: 64 }),
        `Name MCP Markdown in kebab-case, at most 64 characters: ${path}`,
      );
      return { name, path, text: readFileSync(file, 'utf-8') };
    })
    .toSorted((one, other) => (one.name < other.name ? -1 : 1));
};

/** A guide: its title is the `# heading` it starts with, and its text the whole Markdown. */
const guide = ({ name, path, text }: MarkdownFile): McpGuide => {
  const title = /^# (.+)$/v.exec(text.split(/\r?\n/v, 1)[0] ?? '')?.[1]?.trim();
  if (!title) {
    throw new TypeError(`Start the guide with its # title: ${path}`);
  }
  return { name, title, text };
};

/**
 * A skill: frontmatter states its one-line `description` (and `name`, which must be its file's), as an Agent
 * Skill's `SKILL.md` does; the Markdown after it is the instructions.
 */
const skill = ({ name, path, text }: MarkdownFile): McpSkill => {
  const document = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/v.exec(text);
  if (!document) {
    throw new TypeError(`Start the skill with frontmatter, ---, description: …, ---: ${path}`);
  }
  const lines = (document[1] ?? '').split(/\r?\n/v).filter((line) => line.trim());
  const fields = lines.map((line): [key: string, stated: string] => {
    const [, key = '', raw = ''] = /^([a-z\-]+):\s*(.*?)\s*$/v.exec(line) ?? [];
    // A quoted value is the text between its quotes.
    return [key, /^(["'])(.*)\1$/v.exec(raw)?.[2] ?? raw];
  });
  refuse(
    fields.some(([key, stated]) => key !== 'description' && (key !== 'name' || stated !== name)),
    `A skill's frontmatter states its one-line description, and its name only as its file does: ${path}`,
  );
  const { description } = Object.fromEntries(fields);
  if (!description) {
    throw new TypeError(`State the skill's one-line description in its frontmatter: ${path}`);
  }
  return { name, description, text: document[2] ?? '' };
};

/** What `mcp/` describes of the MCP server, or nothing when it holds none of its Markdown. */
export const mcpMarkdown = (root: string): McpConfiguration | undefined => {
  const instructions = join(root, 'mcp/instructions.md');
  refuse(
    existsSync(instructions) && !lstatSync(instructions).isFile(),
    'MCP Markdown must be an ordinary file: mcp/instructions.md',
  );
  const guides = markdownFiles(root, 'mcp/guides').map(guide);
  const skills = markdownFiles(root, 'mcp/skills').map(skill);
  checkMcpResourceNames({ guides, skills });
  const configuration: McpConfiguration = {
    ...(existsSync(instructions) ? { instructions: readFileSync(instructions, 'utf-8') } : {}),
    ...(guides.length > 0 ? { guides } : {}),
    ...(skills.length > 0 ? { skills } : {}),
  };
  return Object.keys(configuration).length > 0 ? configuration : undefined;
};
