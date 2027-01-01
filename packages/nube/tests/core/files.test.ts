import { afterEach, describe, expect, it, vi } from 'bun:test';

/**
 * Private files of R2: a link opens one file until it expires, and what a browser could run is only
 * downloaded.
 */
import { SignJWT } from 'jose';

import { privateFiles } from '../../src/files';

const SECRET = 'a-secret-of-at-least-32-characters';

/**
 * A bucket in memory. As R2 does, it says which bytes it answers, of the whole file too, and throws at a
 * range it has none of.
 */
const createBucket = (stored: Record<string, { type: string; text: string; caching?: string }>) => {
  const describeFile = (key: string) => {
    const file = stored[key];
    return (
      file && {
        httpEtag: '"etag"',
        size: file.text.length,
        writeHttpMetadata: (headers: Headers) => {
          headers.set('content-type', file.type);
          if (file.caching) {
            headers.set('cache-control', file.caching);
          }
        },
      }
    );
  };
  return {
    head: (key: string) => Promise.resolve(describeFile(key) ?? null),
    get: async (key: string, { range }: { range: Headers }) => {
      const file = stored[key];
      if (!file) {
        return await Promise.resolve(null);
      }
      const size = file.text.length;
      const [asked, from = '', to = ''] = /^bytes=(\d*)-(\d*)$/v.exec(range.get('range') ?? '') ?? [];
      const offset = from ? Number(from) : Math.max(size - Number(to || size), 0);
      const end = from && to ? Math.min(Number(to) + 1, size) : size;
      if (asked && offset >= end) {
        throw new Error('get: The requested range is not satisfiable (10039)');
      }
      const { body } = new Response(file.text.slice(offset, end));
      return { ...describeFile(key), body, range: { offset, length: end - offset } };
    },
  } as unknown as R2Bucket;
};

const media = createBucket({
  'org_1/photo': { type: 'image/png', text: '0123456789' },
  'org_1/empty': { type: 'audio/mpeg', text: '' },
  'org_1/page': { type: 'text/html', text: '<script>' },
  'org_1/scan': { type: 'application/pdf', text: '%PDF', caching: 'public, max-age=31536000' },
});
const files = privateFiles<undefined>({
  buckets: () => ({ media }),
  secret: () => Promise.resolve(SECRET),
  url: () => 'https://notebook.example.com/files',
});
const open = async (url: string, init?: RequestInit) => await files.serve(new Request(url, init), undefined);

describe('privateFiles', () => {
  afterEach(() => vi.useRealTimers());

  it('opens one file until its link expires', async () => {
    const { expiresAt, url } = await files.link(
      undefined,
      { bucket: 'media', key: 'org_1/photo' },
      { expiresIn: 60 },
    );
    const answer = await open(url);
    expect([answer.status, await answer.text()]).toEqual([200, '0123456789']);
    expect(Object.fromEntries(answer.headers)).toMatchObject({
      'cache-control': 'private, max-age=60',
      'content-length': '10',
      'content-type': 'image/png',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
    });
    expect(answer.headers.get('content-disposition')).toBeNull();
    vi.useFakeTimers({ now: expiresAt.epochMilliseconds + 1000 });
    expect((await open(url)).status).toBe(404);
  });

  it('answers the part a player asks for, and only the headers of a HEAD', async () => {
    const { url } = await files.link(undefined, { bucket: 'media', key: 'org_1/photo' });
    for (const [range, status, part, text] of [
      ['bytes=2-4', 206, 'bytes 2-4/10', '234'],
      ['bytes=-3', 206, 'bytes 7-9/10', '789'],
      ['bytes=5-99', 206, 'bytes 5-9/10', '56789'],
      ['bytes=0-', 206, 'bytes 0-9/10', '0123456789'],
      ['bytes=0-1,4-5', 200, null, '0123456789'],
      ['bytes=10-', 416, 'bytes */10', ''],
      ['bytes=20-30', 416, 'bytes */10', ''],
    ] as const) {
      const answer = await open(url, { headers: { range } });
      expect([answer.status, answer.headers.get('content-range'), await answer.text()]).toEqual([
        status,
        part,
        text,
      ]);
    }
    const head = await open(url, { method: 'HEAD', headers: { range: 'bytes=2-4' } });
    expect([head.status, head.headers.get('content-length'), await head.text()]).toEqual([200, '10', '']);
    expect((await open(url, { method: 'POST' })).status).toBe(405);
  });

  it('answers the whole file to a caller that holds a part of another one', async () => {
    const { url } = await files.link(undefined, { bucket: 'media', key: 'org_1/photo' });
    for (const [held, range, status, text] of [
      ['"etag"', 'bytes=2-4', 206, '234'],
      ['"older"', 'bytes=2-4', 200, '0123456789'],
      ['"older"', 'bytes=0-', 200, '0123456789'],
      ['"older"', 'bytes=20-', 200, '0123456789'],
    ] as const) {
      const answer = await open(url, { headers: { 'if-range': held, range } });
      expect([answer.status, await answer.text()]).toEqual([status, text]);
    }
  });

  it('answers an empty file, which has no part', async () => {
    const { url } = await files.link(undefined, { bucket: 'media', key: 'org_1/empty' });
    const whole = await open(url);
    expect([whole.status, whole.headers.get('content-length')]).toEqual([200, '0']);
    const part = await open(url, { headers: { range: 'bytes=0-' } });
    expect([part.status, part.headers.get('content-range')]).toEqual([416, 'bytes */0']);
  });

  it('sends the bytes as they are stored, so workerd compresses no file twice', async () => {
    const { url } = await files.link(undefined, { bucket: 'media', key: 'org_1/photo' });
    const made = vi.spyOn(globalThis, 'Response');
    await open(url);
    expect(made).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ encodeBody: 'manual' }),
    );
    made.mockRestore();
  });

  it('fails when R2 does, and says nothing of a range', async () => {
    const broken = privateFiles<undefined>({
      buckets: () => ({
        media: { get: () => Promise.reject(new Error('get: Internal error (10001)')) } as unknown as R2Bucket,
      }),
      secret: () => SECRET,
      url: () => 'https://notebook.example.com/files',
    });
    const { url } = await broken.link(undefined, { bucket: 'media', key: 'k' });
    await expect(broken.serve(new Request(url), undefined)).rejects.toThrow('10001');
  });

  it('answers a file as private, whatever was stored with it', async () => {
    const { url } = await files.link(undefined, { bucket: 'media', key: 'org_1/scan' });
    for (const method of ['GET', 'HEAD']) {
      expect((await open(url, { method })).headers.get('cache-control')).toBe('private, max-age=60');
    }
  });

  it('answers 304 to a browser that has the file, while its link works', async () => {
    const { expiresAt, url } = await files.link(undefined, { bucket: 'media', key: 'org_1/scan' });
    const held = { 'if-none-match': 'W/"etag"' };
    for (const init of [
      { headers: held },
      { headers: held, method: 'HEAD' },
      { headers: { ...held, range: 'bytes=0-1' } },
    ]) {
      const again = await open(url, init);
      expect([again.status, again.headers.get('etag'), await again.text()]).toEqual([304, '"etag"', '']);
      expect(again.headers.get('cache-control')).toBe('private, max-age=60');
    }
    expect((await open(url, { headers: { 'if-none-match': '"older"' } })).status).toBe(200);
    vi.useFakeTimers({ now: expiresAt.epochMilliseconds + 1000 });
    expect((await open(url, { headers: held })).status).toBe(404);
  });

  it('downloads what a browser would run', async () => {
    const { url } = await files.link(undefined, { bucket: 'media', key: 'org_1/page' });
    const { headers } = await open(url);
    expect(headers.get('content-disposition')).toBe('attachment');
    expect(headers.get('content-security-policy')).toBe("default-src 'none'; sandbox");
  });

  it('opens nothing with a token of another purpose, secret, bucket or file', async () => {
    const signToken = async (secret: string, audience: string, bucket: string, key: string) =>
      await new SignJWT({ bucket })
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(key)
        .setAudience(audience)
        .setExpirationTime('5m')
        .sign(new TextEncoder().encode(secret));
    for (const token of [
      '',
      'x.y.z',
      await signToken(SECRET, 'something-else', 'media', 'org_1/photo'),
      await signToken('another-secret-of-32-characters-or-more', 'nube:files', 'media', 'org_1/photo'),
      await signToken(SECRET, 'nube:files', 'other', 'org_1/photo'),
      await signToken(SECRET, 'nube:files', 'media', 'org_1/missing'),
    ]) {
      expect((await open(`https://notebook.example.com/files?token=${token}`)).status).toBe(404);
    }
    const weak = privateFiles<undefined>({
      buckets: () => ({ media }),
      secret: () => 'short',
      url: () => 'https://a.example',
    });
    await expect(weak.link(undefined, { bucket: 'media', key: 'k' })).rejects.toThrow(TypeError);
  });
});
