/** Private files of R2: a link opens one file until it expires, and what a browser could run is only downloaded. */
import { SignJWT } from 'jose';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { privateFiles } from '../../src/files';

const SECRET = 'a-secret-of-at-least-32-characters';

/** A bucket in memory, answering a range as the runtime does: with every field, those it does not use as `undefined`. */
const bucketOf = (stored: Record<string, { type: string; text: string; caching?: string }>) => {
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
    get: (key: string, { range }: { range: Headers }) => {
      const file = stored[key];
      const [, from = '', to = ''] = /^bytes=(\d*)-(\d*)$/.exec(range.get('range') ?? '') ?? [];
      const size = file?.text.length ?? 0;
      const last = to ? Math.min(Number(to), size - 1) : size - 1;
      const asked = from
        ? { offset: Number(from), length: last - Number(from) + 1, suffix: undefined }
        : { offset: undefined, length: undefined, suffix: Number(to) };
      const part = from || to ? asked : { offset: 0, length: size, suffix: undefined };
      const start = from || !to ? Number(from) : size - Number(to);
      const { body } = new Response(file?.text.slice(start, from && to ? last + 1 : size));
      return Promise.resolve(file ? { ...describeFile(key), body, range: part } : null);
    },
  } as unknown as R2Bucket;
};

const media = bucketOf({
  'org_1/photo': { type: 'image/png', text: '0123456789' },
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
      { expiresIn: 60 }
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
    vi.useFakeTimers({ now: new Date(expiresAt).getTime() + 1000 });
    expect((await open(url)).status).toBe(404);
  });

  it('answers the part a player asks for, and only the headers of a HEAD', async () => {
    const { url } = await files.link(undefined, { bucket: 'media', key: 'org_1/photo' });
    const part = await open(url, { headers: { range: 'bytes=2-4' } });
    expect([part.status, part.headers.get('content-range'), await part.text()]).toEqual([
      206,
      'bytes 2-4/10',
      '234',
    ]);
    const tail = await open(url, { headers: { range: 'bytes=-3' } });
    expect([tail.headers.get('content-range'), await tail.text()]).toEqual(['bytes 7-9/10', '789']);
    const head = await open(url, { method: 'HEAD' });
    expect([head.status, head.headers.get('content-length'), await head.text()]).toEqual([200, '10', '']);
    expect((await open(url, { method: 'POST' })).status).toBe(405);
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
    vi.useFakeTimers({ now: new Date(expiresAt).getTime() + 1000 });
    expect((await open(url, { headers: held })).status).toBe(404);
  });

  it('downloads what a browser would run', async () => {
    const { url } = await files.link(undefined, { bucket: 'media', key: 'org_1/page' });
    const { headers } = await open(url);
    expect(headers.get('content-disposition')).toBe('attachment');
    expect(headers.get('content-security-policy')).toBe("default-src 'none'; sandbox");
  });

  it('opens nothing with a token of another purpose, secret, bucket or file', async () => {
    const tokenOf = async (secret: string, audience: string, bucket: string, key: string) =>
      await new SignJWT({ bucket })
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(key)
        .setAudience(audience)
        .setExpirationTime('5m')
        .sign(new TextEncoder().encode(secret));
    for (const token of [
      '',
      'x.y.z',
      await tokenOf(SECRET, 'something-else', 'media', 'org_1/photo'),
      await tokenOf('another-secret-of-32-characters-or-more', 'nube:files', 'media', 'org_1/photo'),
      await tokenOf(SECRET, 'nube:files', 'other', 'org_1/photo'),
      await tokenOf(SECRET, 'nube:files', 'media', 'org_1/missing'),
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
