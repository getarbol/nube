/**
 * `@arbol-ai/nube/files`: private files of R2, read through links that expire. `privateFiles` signs a link to one file and
 * serves it: whoever holds the link reads that file until it stops working, without a token, as a browser's `<img>`, a
 * download or another service's fetch needs.
 */
import { jwtVerify, SignJWT } from 'jose';

import type { RegisteredEnv } from '../core/application/handler';
import { hasCurrentCopy } from '../core/http/entity-tags';
import { mediaType } from '../core/http/json';
import { ProjectError } from '../core/internal/checks';
import { nowMs } from '../core/internal/clock';
import type { SignedUrl } from '../core/schemas/fields';

/** What a link's token is for: a token signed with the same secret for anything else opens no file. */
const AUDIENCE = 'nube:files';
/** How long a link works unless it says otherwise, in seconds. */
const DEFAULT_EXPIRES_IN = 300;
/** What a browser may show in the page's place. Anything else is downloaded: HTML or SVG would run on this origin. */
const SHOWN = /^(?:application\/pdf|audio\/.+|video\/.+|image\/(?:avif|bmp|gif|jpeg|png|webp))$/;

/** Where the private files are and what signs their links. */
export interface PrivateFilesOptions<E> {
  /** The buckets a link may name, such as `(env) => ({ media: env.MEDIA })`. */
  buckets: (env: E) => Readonly<Record<string, R2Bucket>>;
  /** What signs the links: 32 random bytes or more, from a secret binding. */
  secret: (env: E) => string | Promise<string>;
  /** The address of the route that serves them, `https://notebook.example.com/files`. */
  url: (env: E) => string | URL;
}

/** One file: its bucket, by the name `buckets` gives it, and its key. */
export interface FileLocation {
  /** The name `buckets` gives it, not the one Cloudflare knows it by. */
  bucket: string;
  /** The object's key. The link shows it, so it holds nothing private. */
  key: string;
}

/** What a link that still works opens. */
interface OpenedLink {
  bucket: R2Bucket;
  key: string;
}

/** The links to private files, and the route that serves them. */
export interface PrivateFiles<E> {
  /** A link to one file, which whoever holds it can open until it expires. */
  link: (
    env: E,
    file: FileLocation,
    options?: {
      /**
       * How long it works, in seconds.
       *
       * @default 300
       */
      expiresIn?: number;
    }
  ) => Promise<SignedUrl>;
  /** Answers a link. Export it as the default of a route outside a version, `routes/files.get.ts`. */
  serve: (request: Request, env: E) => Promise<Response>;
}

/** The range a caller asks for, or null for the whole file: also when the part it already holds is of another one. */
const rangeOf = async ({ headers }: Request, { bucket, key }: OpenedLink): Promise<string | null> => {
  const held = headers.get('if-range');
  const current = held === null ? null : await bucket.head(key);
  return held === null || held === current?.httpEtag ? headers.get('range') : null;
};

/**
 * The file with the bytes of a range, or undefined when it has none of them:
 * https://developers.cloudflare.com/r2/api/workers/workers-api-usage/#handle-range-requests
 */
const readBytes = async ({ bucket, key }: OpenedLink, range: string | null) =>
  await bucket.get(key, { range: new Headers(range === null ? {} : { range }) }).catch((error: unknown) => {
    if (error instanceof Error && error.message.endsWith('(10039)')) {
      return undefined;
    }
    throw error;
  });

/** How many bytes an answer holds, and which, when it is a part. R2 says the same of a range it did not follow as of no range. */
const extentOf = ({ range, size }: R2Object, asked: string | null): { length: number; part?: string } => {
  const { length = size, offset = 0 }: { length?: number; offset?: number; suffix?: number } = range ?? {};
  // A player that asks for a file from its first byte expects a part, though it is the whole.
  const isPart = length < size || (size > 0 && /^bytes=0+-\d*$/.test(asked ?? ''));
  return { length, ...(isPart && { part: `bytes ${offset}-${offset + length - 1}/${size}` }) };
};

/**
 * The headers of a file: those stored with it, and over them the ones that keep it from running, being cached by others or
 * leaking its link.
 */
const headersOf = (stored: R2Object): Headers => {
  const headers = new Headers();
  stored.writeHttpMetadata(headers);
  headers.set('accept-ranges', 'bytes');
  headers.set('cache-control', 'private, max-age=60');
  headers.set('etag', stored.httpEtag);
  headers.set('referrer-policy', 'no-referrer');
  headers.set('x-content-type-options', 'nosniff');
  if (!SHOWN.test(mediaType(headers.get('content-type')) ?? '')) {
    headers.set('content-disposition', 'attachment');
    headers.set('content-security-policy', "default-src 'none'; sandbox");
  }
  return headers;
};

/**
 * Private files read through links that expire.
 *
 * @see [docs/guides/files.md](https://github.com/getarbol/nube/blob/main/docs/guides/files.md)
 * @example
 * // lib/files.ts
 * export const files = privateFiles({
 *   buckets: (env) => ({ attachments: env.ATTACHMENTS }),
 *   secret: (env) => env.FILES_SECRET,
 *   url: (env) => `${env.ORIGIN}/files`,
 * });
 * // routes/files.get.ts
 * export default files.serve;
 * // In a handler that has checked who asks:
 * const link = await files.link(env, { bucket: 'attachments', key: note.fileKey }, { expiresIn: 60 });
 */
export const privateFiles = <E = RegisteredEnv>({
  buckets,
  secret,
  url,
}: PrivateFilesOptions<E>): PrivateFiles<E> => {
  const keyOf = async (env: E): Promise<Uint8Array> => {
    const text = await secret(env);
    if (text.length < 32) {
      throw new ProjectError(
        'The secret of privateFiles has at least 32 characters; check the binding that holds it.'
      );
    }
    return new TextEncoder().encode(text);
  };
  /** The file a link names, when it is one of ours and still works. */
  const located = async (env: E, token: string): Promise<OpenedLink | undefined> => {
    const verified = await jwtVerify(token, await keyOf(env), {
      algorithms: ['HS256'],
      audience: AUDIENCE,
    }).catch(() => undefined);
    const { bucket: name, sub: key } = verified?.payload ?? {};
    const bucket = typeof name === 'string' ? buckets(env)[name] : undefined;
    return bucket && key ? { bucket, key } : undefined;
  };
  return {
    link: async (env, { bucket, key }, { expiresIn = DEFAULT_EXPIRES_IN } = {}) => {
      const expires = Math.floor(nowMs() / 1000) + expiresIn;
      const token = await new SignJWT({ bucket })
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(key)
        .setAudience(AUDIENCE)
        .setExpirationTime(expires)
        .sign(await keyOf(env));
      const address = new URL(url(env));
      address.searchParams.set('token', token);
      return { url: address.href, expiresAt: Temporal.Instant.fromEpochMilliseconds(expires * 1000) };
    },
    serve: async (request, env) => {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
      }
      const file = await located(env, new URL(request.url).searchParams.get('token') ?? '');
      if (!file) {
        return new Response(null, { status: 404 });
      }
      const isRead = request.method === 'GET';
      const asked = isRead ? await rangeOf(request, file) : null;
      const opened = isRead ? await readBytes(file, asked) : undefined;
      const stored = opened === undefined ? await file.bucket.head(file.key) : opened;
      if (!stored) {
        return new Response(null, { status: 404 });
      }
      const headers = headersOf(stored);
      if (hasCurrentCopy(request, stored.httpEtag)) {
        await opened?.body.cancel();
        return new Response(null, { headers, status: 304 });
      }
      if (isRead && !opened) {
        headers.set('content-range', `bytes */${stored.size}`);
        return new Response(null, { headers, status: 416 });
      }
      const { length, part } = extentOf(stored, asked);
      headers.set('content-length', String(length));
      if (part) {
        headers.set('content-range', part);
      }
      // The bytes go as they are stored: a file kept compressed is not compressed again.
      return new Response(opened?.body ?? null, { encodeBody: 'manual', headers, status: part ? 206 : 200 });
    },
  };
};
