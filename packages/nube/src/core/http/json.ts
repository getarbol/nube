/**
 * Bounded JSON readers for request and response bodies, media type parsing, and a bounded Retry-After hint.
 */
import type { Result } from '../errors/result';
import { httpBodyFailure, readBodyText } from './read-body';
import type { BodyReadOptions, HttpBodyFailure } from './read-body';

/** The media type of a Content-Type value, lowercased and without its parameters. */
export const mediaType = (contentType: string | null): string | undefined =>
  contentType?.split(';', 1)[0]?.trim().toLowerCase();

/**
 * Whether a Content-Type value is `application/json` or a structured `+json` type such as
 * `application/problem+json`, whatever its parameters and case.
 */
export const isJsonMediaType = (contentType: string | null): boolean => {
  const type = mediaType(contentType);
  return type === 'application/json' || /^application\/[a-z0-9!#$&^_.+-]+\+json$/.test(type ?? '');
};

/** Reads a JSON body within `maxBytes` and parses it, as `unknown` for a schema to check. */
export const readJsonBody = async (
  /** A request or a response, with its `content-type`. */
  source: Pick<Request, 'body' | 'headers'>,
  /** How much to read, and until when. */
  options: BodyReadOptions & {
    /**
     * Whether a `+json` type is read too, such as `application/fhir+json`. Any other fails as `unexpected_content_type`.
     *
     * @default false
     */
    allowJsonSuffix?: boolean;
  }
): Promise<Result<unknown, HttpBodyFailure>> => {
  const contentType = source.headers.get('content-type');
  const accepted = options.allowJsonSuffix
    ? isJsonMediaType(contentType)
    : mediaType(contentType) === 'application/json';
  if (!accepted) {
    void source.body?.cancel().catch(() => {});
    const failure = httpBodyFailure('unexpected_content_type');
    return { ok: false, error: failure };
  }
  const text = await readBodyText(source, options);
  if (!text.ok) {
    return text;
  }
  try {
    const parsed: unknown = JSON.parse(text.value);
    return { ok: true, value: parsed };
  } catch {
    const failure = httpBodyFailure('invalid_json');
    return { ok: false, error: failure };
  }
};

/**
 * Reads a response's JSON body as `readJsonBody` does, accepting any `+json` type: a 204 or 205 reads as
 * `null`, and a signal already aborted fails as `aborted` without reading.
 */
export const readJsonResponse = async (
  /** The answer of another service. */
  response: Response,
  /** How much to read, and until when. */
  options: BodyReadOptions & Required<Pick<BodyReadOptions, 'signal'>>
): Promise<Result<unknown, HttpBodyFailure>> => {
  if (options.signal.aborted) {
    void response.body?.cancel().catch(() => {});
    const failure = httpBodyFailure('aborted');
    return { ok: false, error: failure };
  }
  if (response.status === 204 || response.status === 205) {
    return { ok: true, value: null };
  }
  return await readJsonBody(response, { ...options, allowJsonSuffix: true });
};

/**
 * The seconds a `Retry-After` value asks a client to wait, as delta seconds or as an HTTP date relative to
 * `nowMs`, rounded up and held between 0 and `maximum` (an hour by default); undefined when the value is
 * absent or unreadable. It is a hint: it never makes repeating a write safe.
 */
export const retryAfterSeconds = (
  header: string | null,
  nowMs: number,
  maximum = 3600
): number | undefined => {
  if (!header || !Number.isFinite(nowMs) || !Number.isSafeInteger(maximum) || maximum < 0) {
    return;
  }
  // `Date.parse` reads the date of HTTP, `Sun, 27 Dec 2026 10:00:00 GMT`, and `Temporal` does not.
  const seconds = /^\d+$/.test(header.trim()) ? Number(header.trim()) : (Date.parse(header) - nowMs) / 1000;
  if (!Number.isFinite(seconds)) {
    return;
  }
  return Math.min(maximum, Math.max(0, Math.ceil(seconds)));
};
