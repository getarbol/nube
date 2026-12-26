/**
 * Agent Skills kept in an R2 bucket, where a person changes them without a deployment: each is a folder,
 * `<name>/SKILL.md` beside the files it names. They are read when a client asks for skills, never for another call, and
 * kept in the isolate for a minute.
 */
import { memorySkillFiles, SkillCatalog, SkillsExtension } from '@modelcontextprotocol/server/ext/skills';
import type { Skill, SkillReadResult } from '@modelcontextprotocol/server/ext/skills';

import type { McpSkill } from '../core/application/manifest';
import { ProjectError, isRecord } from '../core/internal/checks';
import { nowMs } from '../core/internal/clock';
import { skillDocument } from './skills';

/** How long a change in the bucket may wait: a client may keep what it read as long. */
const TTL_MS = 60_000;
/** What a bucket of skills holds at most, since an isolate keeps them all: one page of R2, and 8 MiB. */
const MAX_FILES = 500;
const MAX_BYTES = 8 * 1024 * 1024;
/** `<skill>/<path>`, each part of characters a URI keeps as they are. */
const FILE_PATH = /^[\w-][\w.-]*(?:\/[\w-][\w.-]*)+$/;
/** The frontmatter a `SKILL.md` starts with. */
const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;
const SCHEME = 'skill://';

/** What is read of an R2 bucket. */
export interface SkillsBucket {
  list: (options: { limit: number }) => Promise<{
    objects: { key: string; etag: string; size: number }[];
    truncated: boolean;
  }>;
  get: (key: string) => Promise<{ etag: string; arrayBuffer: () => Promise<ArrayBuffer> } | null>;
}

/** One file of the bucket, as it was when it had this `etag`. */
interface StoredFile {
  etag: string;
  bytes: Uint8Array;
}

/** What the bucket and the code hold together, until it is read again. */
interface Library {
  until: number;
  stored: ReadonlyMap<string, StoredFile>;
  /** What the Skills extension lists, and the content of each file it names, by URI. */
  entries: readonly Skill[];
  contents: ReadonlyMap<string, SkillReadResult>;
  /** The same skills for the tool, which answers the instructions alone. */
  skills: readonly McpSkill[];
}

/** Where the skills come from, and who hears of one that cannot be served. */
export interface LibrarySource {
  bucket: SkillsBucket;
  /** The skills of the code. One in the bucket takes the place of the one with its name. */
  skills: readonly McpSkill[];
  report: (error: Error) => void;
}

/** The library each bucket last answered. */
const libraries = new WeakMap<SkillsBucket, Library>();

/** The R2 binding `mcp.skillsBucket` names. */
export const skillsBucketOf = (name: string, binding: unknown): SkillsBucket => {
  if (!isRecord(binding) || typeof binding.list !== 'function' || typeof binding.get !== 'function') {
    throw new ProjectError(`mcp.skillsBucket names an R2 binding of env, and ${name} is none.`);
  }
  return binding as unknown as SkillsBucket;
};

/** The files of the bucket. One that has not changed since `known` is not read again. */
const readStored = async (
  bucket: SkillsBucket,
  known: Library['stored'] | undefined
): Promise<Library['stored']> => {
  const { objects, truncated } = await bucket.list({ limit: MAX_FILES });
  const size = objects.reduce((total, listed) => total + listed.size, 0);
  if (truncated || size > MAX_BYTES) {
    throw new ProjectError(
      `The bucket of mcp.skillsBucket holds more than ${MAX_FILES} files or ${MAX_BYTES / 1024 / 1024} MiB: keep nothing but skills in it.`
    );
  }
  const files = await Promise.all(
    objects
      .filter(({ key }) => FILE_PATH.test(key))
      .map(async ({ key, etag }): Promise<[string, StoredFile] | undefined> => {
        const same = known?.get(key);
        if (same?.etag === etag) {
          return [key, same];
        }
        const body = await bucket.get(key);
        // One deleted since the list is no longer there to serve.
        return body ? [key, { etag: body.etag, bytes: new Uint8Array(await body.arrayBuffer()) }] : undefined;
      })
  );
  return new Map(files.filter((file) => file !== undefined));
};

/** A file as the extension sends it: its text, or its bytes when it is none. */
const contentOf = (path: string, bytes: Uint8Array): SkillReadResult => {
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    return path.endsWith('.md') ? { text, mimeType: 'text/markdown' } : { text };
  } catch {
    return { bytes };
  }
};

/** Reads the bucket and checks each skill as hosts do. One they would refuse is reported and left out. */
const readLibrary = async (
  { bucket, skills, report }: LibrarySource,
  known: Library | undefined
): Promise<Library> => {
  const stored = await readStored(bucket, known?.stored);
  const encoder = new TextEncoder();
  const files = Object.fromEntries([
    ...skills
      .filter(({ name }) => !stored.has(`${name}/SKILL.md`))
      .map((skill) => [`${skill.name}/SKILL.md`, encoder.encode(skillDocument(skill))] as const),
    ...[...stored].map(([path, { bytes }]) => [path, bytes] as const),
  ]);
  const { entries } = await SkillCatalog.load(memorySkillFiles(files), {
    onWarning: ({ path, message }) => {
      // The root is named when there is no skill at all, as in a new bucket.
      if (path !== '.') {
        report(new ProjectError(`The skill file ${path} of mcp.skillsBucket: ${message}.`));
      }
    },
  });
  const contents = new Map(
    entries
      // Only a catalog without a list of its files is `dynamic`, and this one was read whole.
      .flatMap(({ resources }) => (resources === 'dynamic' ? [] : resources))
      .flatMap(({ uri }) => {
        const path = uri.slice(SCHEME.length);
        const bytes = files[path];
        return bytes ? [[uri, contentOf(path, bytes)] as const] : [];
      })
  );
  const instructionsOf = (uri: string): string => {
    const content = contents.get(uri);
    return content && 'text' in content ? content.text.replace(FRONTMATTER, '') : '';
  };
  return {
    until: nowMs() + TTL_MS,
    stored,
    entries,
    contents,
    skills: entries.map(({ uri, frontmatter: { name, description } }) => ({
      name,
      description,
      text: instructionsOf(uri),
    })),
  };
};

/** The skills of the bucket and the code. While the bucket cannot be read, those of the last time still stand. */
export const skillLibrary = async (source: LibrarySource): Promise<Library> => {
  const known = libraries.get(source.bucket);
  if (known && known.until > nowMs()) {
    return known;
  }
  let library: Library;
  try {
    library = await readLibrary(source, known);
  } catch (error) {
    if (!known) {
      throw error;
    }
    source.report(error instanceof Error ? error : new Error('The skills bucket was not read.'));
    library = { ...known, until: nowMs() + TTL_MS };
  }
  libraries.set(source.bucket, library);
  return library;
};

/** The Skills extension over a library, which it asks for only when a client asks for skills. */
export const librarySkills = (library: () => Promise<Library>): SkillsExtension =>
  new SkillsExtension({
    cacheHint: { ttlMs: TTL_MS, cacheScope: 'public' },
    source: {
      async list() {
        const { entries } = await library();
        return { skills: [...entries] };
      },
      async get(uri) {
        const { entries } = await library();
        return entries.find((skill) => skill.uri === uri);
      },
      async read(uri) {
        const { contents } = await library();
        return contents.get(uri);
      },
      async listResources() {
        const { entries } = await library();
        return entries.map(({ uri, frontmatter: { name, description } }) => ({
          uri,
          name,
          description,
          mimeType: 'text/markdown',
        }));
      },
    },
  });
