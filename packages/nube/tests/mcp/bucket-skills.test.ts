import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

import { ok, t } from '../../src';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
/**
 * The skills of `mcp.skillsBucket`: folders `<name>/SKILL.md` in R2, served beside those of the code through
 * the Skills extension and the skill tool. They are read when a client asks for skills, kept for a minute,
 * and left as they were while the bucket cannot be read.
 */
import { nowMs } from '../../src/core/internal/clock';
import { mcp } from '../../src/mcp';
import type { SkillsBucket } from '../../src/mcp/bucket-skills';
import { createTestHandler } from '../../src/testing';

const ORIGIN = 'https://notes.example.test';
const NOTES_READ = 'notes:notes:read';

/** A `SKILL.md` as a person writes it. */
const skill = (name: string, description: string, instructions: string) =>
  `---\nname: ${name}\ndescription: ${description}\n---\n\n${instructions}\n`;

/** A bucket of these files, as R2 answers it, which counts what is read. */
const createBucket = (files: Record<string, string>) => {
  const list = vi.fn(async ({ limit }: { limit: number }) => {
    const keys = Object.keys(files).toSorted();
    const stored = keys
      .slice(0, limit)
      .map((key) => ({ key, etag: String(files[key]), size: files[key]?.length ?? 0 }));
    return { objects: stored, truncated: keys.length > limit };
  });
  const download = vi.fn(async (key: string) => {
    const text = files[key];
    return text === undefined ? null : { etag: text, arrayBuffer: () => new Response(text).arrayBuffer() };
  });
  return { files, bucket: { list, get: download } satisfies SkillsBucket, list, download };
};

/** A notes service with one tool, one skill of its own and the skills of a bucket. */
const service = (stated: { skillsBucket?: 'SKILLS'; skillTool?: string } = { skillsBucket: 'SKILLS' }) =>
  createTestHandler(
    registerOperation(
      nube<{ SKILLS: SkillsBucket }>({
        name: 'notes',
        namespace: 'notes',
        title: 'Notes',
        version: '7',
        origin: ORIGIN,
        tokens: { audience: `${ORIGIN}/mcp` },
        errors: defineErrors({}),
        mcp: {
          skills: [{ name: 'find-notes', description: 'Find notes.', text: 'Search first.' }],
          ...stated,
        },
      }),
      'listNotes',
      {
        scope: NOTES_READ,
        title: 'List notes',
        description: 'List the notes of the organization.',
        effect: 'read',
        input: t.Object({}, { additionalProperties: false }),
        output: t.Object({ count: t.Integer() }, { additionalProperties: false }),
        mcp: { name: 'list_notes', idempotent: true },
      },
      async () => ok({ count: 0 }),
    ).build(),
    {
      transports: [mcp()],
      verify: async () => ({
        sub: 'user_1',
        client_id: 'client_app',
        org_id: 'org_1',
        scope: `notes:mcp:use ${NOTES_READ}`,
      }),
    },
  );

/** Sends one message and answers its result, or its error. */
const send = async (
  handler: ReturnType<typeof service>,
  bucket: unknown,
  method: string,
  params: Record<string, unknown> = {},
) => {
  const response = await handler(
    new Request(`${ORIGIN}/mcp`, {
      method: 'POST',
      headers: {
        authorization: 'Bearer reader',
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }),
    { SKILLS: bucket as SkillsBucket },
  );
  const text = await response.text();
  const event = text.split('\n').findLast((line) => line.startsWith('data:'));
  const message = JSON.parse(event ? event.slice('data:'.length) : text);
  return (message.result ?? message.error) as Record<string, never>;
};

/** The names and descriptions a client lists. */
const listed = async (handler: ReturnType<typeof service>, bucket: unknown) => {
  const { skills } = (await send(handler, bucket, 'skills/list')) as unknown as {
    skills: { frontmatter: { name: string; description: string } }[];
  };
  return skills.map(({ frontmatter: { name, description } }) => [name, description]);
};

let logged = '';
beforeEach(() => {
  logged = '';
  vi.useFakeTimers({ toFake: ['Date', 'Temporal'] });
  vi.spyOn(console, 'error').mockImplementation((...parts) => {
    logged += parts.map(String).join(' ');
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const request = skill('request-lab-test', 'Request a lab test.', 'Read references/limits.md first.');

describe('mcp.skillsBucket', () => {
  it('serves the skills of the bucket beside those of the code, each with its files', async () => {
    const handler = service();
    const { bucket } = createBucket({
      'request-lab-test/SKILL.md': request,
      'request-lab-test/references/limits.md': '# Limits\n',
    });
    expect(await listed(handler, bucket)).toEqual([
      ['find-notes', 'Find notes.'],
      ['request-lab-test', 'Request a lab test.'],
    ]);
    const limits = await send(handler, bucket, 'resources/read', {
      uri: 'skill://request-lab-test/references/limits.md',
    });
    expect(limits.contents).toEqual<unknown>([
      { uri: 'skill://request-lab-test/references/limits.md', mimeType: 'text/markdown', text: '# Limits\n' },
    ]);
    const { resources } = (await send(handler, bucket, 'resources/list')) as unknown as {
      resources: { uri: string }[];
    };
    expect(resources.map(({ uri }) => uri)).toContain('skill://request-lab-test/SKILL.md');
  });

  it('reads the bucket for no call that asks for no skill', async () => {
    const handler = service();
    const { bucket, list } = createBucket({ 'request-lab-test/SKILL.md': request });
    expect(await send(handler, bucket, 'tools/call', { name: 'list_notes', arguments: {} })).toMatchObject({
      structuredContent: { count: 0 },
    });
    await send(handler, bucket, 'tools/list');
    expect(list).not.toHaveBeenCalled();
  });

  it('serves a change within a minute, and reads again only what changed', async () => {
    const handler = service();
    const { bucket, files, list, download } = createBucket({
      'request-lab-test/SKILL.md': request,
      'cancel-visit/SKILL.md': skill('cancel-visit', 'Cancel a visit.', 'Ask why.'),
    });
    await listed(handler, bucket);
    files['request-lab-test/SKILL.md'] = skill(
      'request-lab-test',
      'Request a covered lab test.',
      'Check the coverage.',
    );
    await listed(handler, bucket);
    expect(list).toHaveBeenCalledTimes(1);
    expect(download).toHaveBeenCalledTimes(2);
    vi.setSystemTime(nowMs() + 60_000);
    expect(await listed(handler, bucket)).toContainEqual(['request-lab-test', 'Request a covered lab test.']);
    expect(download).toHaveBeenCalledTimes(3);
  });

  it('gives a skill of the bucket the place of the one with its name in the code', async () => {
    const { bucket } = createBucket({
      'find-notes/SKILL.md': skill('find-notes', 'Find notes by date.', 'Use the date.'),
    });
    expect(await listed(service(), bucket)).toEqual([['find-notes', 'Find notes by date.']]);
  });

  it('leaves out a skill that hosts would refuse, says so in the log and serves the rest', async () => {
    const { bucket } = createBucket({
      'broken/SKILL.md': 'No frontmatter.',
      'request-lab-test/SKILL.md': request,
      'request-lab-test/': '',
    });
    expect(await listed(service(), bucket)).toEqual([
      ['find-notes', 'Find notes.'],
      ['request-lab-test', 'Request a lab test.'],
    ]);
    expect(logged).toContain('broken/SKILL.md');
  });

  it('keeps the skills it read while the bucket does not answer, and fails when it never did', async () => {
    const handler = service({ skillsBucket: 'SKILLS', skillTool: 'read_skill' });
    const { bucket, list } = createBucket({ 'request-lab-test/SKILL.md': request });
    const before = await listed(handler, bucket);
    list.mockRejectedValue(new Error('R2 is away'));
    vi.setSystemTime(nowMs() + 60_000);
    expect(await listed(handler, bucket)).toEqual(before);

    const { bucket: away, list: never } = createBucket({});
    never.mockRejectedValue(new Error('R2 is away'));
    expect(await send(handler, away, 'skills/list')).toMatchObject({ message: 'Internal error' });
    // No other tool is taken away, and the skill tool still has those of the code.
    const { tools } = (await send(handler, away, 'tools/list')) as unknown as { tools: { name: string }[] };
    expect(tools.map(({ name }) => name)).toEqual(['read_skill', 'list_notes']);
  });

  it('reads a skill of the bucket with the skill tool', async () => {
    const handler = service({ skillsBucket: 'SKILLS', skillTool: 'read_skill' });
    const { bucket } = createBucket({ 'request-lab-test/SKILL.md': request });
    const { tools } = (await send(handler, bucket, 'tools/list')) as unknown as {
      tools: { name: string; description: string }[];
    };
    expect(tools[0]?.description).toContain('- request-lab-test: Request a lab test.');
    expect(
      await send(handler, bucket, 'tools/call', {
        name: 'read_skill',
        arguments: { name: 'request-lab-test' },
      }),
    ).toMatchObject({
      structuredContent: {
        name: 'request-lab-test',
        description: 'Request a lab test.',
        instructions: 'Read references/limits.md first.',
      },
    });
  });

  it('refuses a bucket that holds more than skills would, and a binding that is no bucket', async () => {
    const crowded = Object.fromEntries(
      Array.from({ length: 501 }, (_, index) => [`exports/${index}.csv`, 'a']),
    );
    expect(await send(service(), createBucket(crowded).bucket, 'skills/list')).toMatchObject({
      message: 'Internal error',
    });
    expect(logged).toContain('keep nothing but skills in it');
    expect(await send(service(), 'text', 'skills/list')).toMatchObject({ message: 'Internal error' });
    expect(logged).toContain('mcp.skillsBucket names an R2 binding of env, and SKILLS is none.');
  });
});
