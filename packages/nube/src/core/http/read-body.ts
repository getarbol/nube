import type { Failure } from '../errors/errors';
import type { Result } from '../errors/result';
/**
 * Bounded readers of Web bodies: bytes or UTF-8 text up to a byte limit, chunked bodies included, with every
 * expected failure returned as a Result.
 */
import { unheard } from '../internal/wait';

/** Every reason a bounded read can fail with: the values of a body failure's `data.reason`. */
const HTTP_BODY_FAILURES = [
  'too_large',
  'invalid_length',
  'invalid_json',
  'invalid_utf8',
  'unexpected_content_type',
  'aborted',
  'read_failed',
] as const;
/** Why a body could not be read. */
export type HttpBodyFailureReason = (typeof HTTP_BODY_FAILURES)[number];
/** A body that could not be read, with its reason. */
export interface HttpBodyFailure extends Failure<{ reason: HttpBodyFailureReason }> {
  /** The one code every body read failure carries; `data.reason` says why the body could not be read. */
  code: 'HTTP_BODY_INVALID';
}

/**
 * The body failure for a reason: `HTTP_BODY_INVALID`, with the reason as its only data and nothing of the
 * body. A reason outside `HTTP_BODY_FAILURES` throws a TypeError.
 */
export const httpBodyFailure = (reason: HttpBodyFailureReason): HttpBodyFailure => {
  if (!HTTP_BODY_FAILURES.includes(reason)) {
    throw new TypeError('Invalid HTTP body reason');
  }
  return {
    code: 'HTTP_BODY_INVALID',
    retryable: false,
    data: { reason },
  };
};

/** How much of a body to read, and until when. */
export interface BodyReadOptions {
  /**
   * The most body bytes to read, a positive safe integer; a longer body fails as `too_large`, and any other
   * value throws a RangeError.
   */
  maxBytes: number;
  /** Aborts the read, which then fails as `aborted`. */
  signal?: AbortSignal;
}
/** What a body is read from: a request or a response. */
type BodySource = Pick<Request, 'body' | 'headers'>;

/** Why a body is refused before any of it is read, or undefined when it may be. */
const refusedUnread = (source: BodySource, options: BodyReadOptions): HttpBodyFailureReason | undefined => {
  if (options.signal?.aborted) {
    return 'aborted';
  }
  const length = source.headers.get('content-length');
  if (length !== null && !/^\d+$/v.test(length)) {
    return 'invalid_length';
  }
  return length !== null && Number(length) > options.maxBytes ? 'too_large' : undefined;
};

/** A body's chunks, or why the read stopped. */
const readChunks = async (
  reader: ReadableStreamDefaultReader<Uint8Array>,
  { maxBytes, signal }: BodyReadOptions,
): Promise<Uint8Array[] | HttpBodyFailureReason> => {
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    // A deadline before the first read was refused already; one that fires while a read waits cancels it.
    const chunk = await reader.read();
    if (signal?.aborted) {
      return 'aborted';
    }
    if (chunk.done) {
      return chunks;
    }
    size += chunk.value.byteLength;
    if (size > maxBytes) {
      return 'too_large';
    }
    chunks.push(chunk.value);
  }
};

/**
 * Reads a request's or a response's body as bytes, at most `maxBytes` of them, chunked bodies included, and
 * answers them unchanged, as a signature check needs them; an absent body is no bytes.
 */
export const readBodyBytes = async (
  /** A request or a response. */
  source: BodySource,
  /** How much to read, and until when. */
  options: BodyReadOptions,
): Promise<Result<Uint8Array<ArrayBuffer>, HttpBodyFailure>> => {
  const { maxBytes, signal } = options;
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError('Invalid body byte limit');
  }
  const refused = refusedUnread(source, options);
  if (refused) {
    // Cancelled without waiting for it.
    void unheard(source.body?.cancel());
    return { ok: false, error: httpBodyFailure(refused) };
  }
  const reader: ReadableStreamDefaultReader<Uint8Array> | undefined = source.body?.getReader();
  if (!reader) {
    const empty = new Uint8Array(0);
    return { ok: true, value: empty };
  }
  /** Cancels the read, without waiting for the remote side. */
  const cancel = () => {
    void unheard(reader.cancel());
  };
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    const chunks = await readChunks(reader, options);
    if (typeof chunks === 'string') {
      cancel();
      return { ok: false, error: httpBodyFailure(chunks) };
    }
    const bytes = new Uint8Array(await new Blob(chunks as Uint8Array<ArrayBuffer>[]).arrayBuffer());
    return { ok: true, value: bytes };
  } catch {
    cancel();
    return { ok: false, error: httpBodyFailure(signal?.aborted ? 'aborted' : 'read_failed') };
  } finally {
    signal?.removeEventListener('abort', cancel);
    reader.releaseLock();
  }
};

/** Reads a body as `readBodyBytes` does and decodes it as UTF-8. */
export const readBodyText = async (
  /** A request or a response. */
  source: BodySource,
  /** How much to read, and until when. */
  options: BodyReadOptions & {
    /**
     * Whether bytes that are no UTF-8 fail as `invalid_utf8`, in place of reading as U+FFFD.
     *
     * @default true
     */
    fatalUtf8?: boolean;
  },
): Promise<Result<string, HttpBodyFailure>> => {
  const bytes = await readBodyBytes(source, options);
  if (!bytes.ok) {
    return bytes;
  }
  try {
    const text = new TextDecoder('utf-8', {
      fatal: options.fatalUtf8 ?? true,
    }).decode(bytes.value);
    return { ok: true, value: text };
  } catch {
    const failure = httpBodyFailure('invalid_utf8');
    return { ok: false, error: failure };
  }
};
