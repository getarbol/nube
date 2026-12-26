/**
 * Byte bodies and file attachments over HTTP: the on-demand reader of a declared byte body, the checks an
 * attachment output passes before anything is sent, and the exact-length response that serves it.
 */
import { IsKind } from 'typebox';
import type { TSchema } from 'typebox';

import { standardErrors } from '../errors/errors';
import type { Failure } from '../errors/errors';
import type { Result } from '../errors/result';
import { isRecord } from '../internal/checks';
import type { Attachment } from './attachment';
import { readBodyBytes } from './read-body';

/** Why a byte body could not be read: it exceeds the limit, it is compressed, or it broke off. */
export type BodyFailure = Failure & {
  /** Too large, compressed, or cut short, in that order. */
  code: 'REQUEST_TOO_LARGE' | 'UNSUPPORTED_MEDIA_TYPE' | 'INVALID_INPUT';
};

/** The raw body of an operation declared with `http.body: 'bytes'`, read on demand. */
export interface BinaryBody {
  /**
   * Reads the body within the operation's byte limit, once: every call answers the first read's result.
   * `UNSUPPORTED_MEDIA_TYPE` for a compressed body, `REQUEST_TOO_LARGE` beyond the limit and `INVALID_INPUT`
   * for a malformed length or a body that broke off or was aborted. Call it once the handler has admitted the
   * resource the body is for.
   */
  read: () => Promise<Result<Uint8Array<ArrayBuffer>, BodyFailure>>;
}

/**
 * The on-demand reader of a request's byte body, held to `maxBytes`. Creating it reads nothing and records
 * nothing of the request.
 */
export const binaryBody = (request: Request, maxBytes: number): BinaryBody => {
  let reading: Promise<Result<Uint8Array<ArrayBuffer>, BodyFailure>> | undefined;
  return {
    read() {
      reading ??= (async () => {
        const encoding = request.headers.get('content-encoding');
        if (encoding && encoding.toLowerCase() !== 'identity') {
          return { ok: false, error: standardErrors.unsupportedMedia.create() };
        }
        const incoming = await readBodyBytes(request, { maxBytes, signal: request.signal });
        if (incoming.ok) {
          return incoming;
        }
        if (incoming.error.data.reason === 'too_large') {
          return { ok: false, error: standardErrors.tooLarge.create() };
        }
        return { ok: false, error: standardErrors.invalidInput.create() };
      })();
      return reading;
    },
  };
};

/** Whether an output schema is `Attachment`. */
export const isAttachmentSchema = (schema: TSchema): boolean => IsKind(schema, 'HttpAttachment');

/** Whether an attachment's bytes are what it says: exactly `byteLength` of them, or a stream nobody reads. */
const validBytes = ({ body, byteLength }: Attachment, maxBytes: number): boolean => {
  if (!Number.isSafeInteger(byteLength) || byteLength < 0 || byteLength > maxBytes) {
    return false;
  }
  if (body instanceof ReadableStream) {
    return !body.locked;
  }
  return body instanceof Uint8Array && body.byteLength === byteLength;
};

/** Whether a media type is a `type/subtype` a header may carry. */
const validMediaType = (contentType: unknown): boolean =>
  typeof contentType === 'string' &&
  contentType.length <= 255 &&
  /^[A-Za-z0-9!#$&^_.+-]+\/[A-Za-z0-9!#$&^_.+-]+$/u.test(contentType);

/** Whether a filename is one a header may carry, without a path or a control character. */
const validFilename = (filename: unknown): boolean => {
  if (typeof filename !== 'string' || !filename || filename.length > 512) {
    return false;
  }
  // A lone surrogate has no UTF-8, which RFC 8187 encodes.
  return filename.isWellFormed() && !/[\p{Cc}/\\]/u.test(filename);
};

/** The fields of an `Attachment`, and no other. */
const ATTACHMENT_FIELDS = ['body', 'contentType', 'filename', 'byteLength'];

/**
 * What keeps an output from being an `Attachment` within `maxBytes`, by the field at fault, or undefined: exactly its
 * four fields, bytes of exactly `byteLength` or an unlocked stream, a media type of at most 255 characters, and a
 * filename of 1 to 512 without control characters, slashes or backslashes. Execution checks it before sending any.
 */
export const attachmentProblem = (output: unknown, maxBytes: number): string | undefined => {
  const keys = isRecord(output) ? Object.keys(output) : [];
  if (keys.length !== ATTACHMENT_FIELDS.length || !keys.every((key) => ATTACHMENT_FIELDS.includes(key))) {
    return `An attachment is { ${ATTACHMENT_FIELDS.join(', ')} }.`;
  }
  const file = output as unknown as Attachment;
  if (!validBytes(file, maxBytes)) {
    return `An attachment's byteLength is its body's exact length, at most ${maxBytes}, and nobody read its stream.`;
  }
  if (!validMediaType(file.contentType)) {
    return "An attachment's contentType is a media type without parameters, such as text/plain.";
  }
  return validFilename(file.filename)
    ? undefined
    : "An attachment's filename has 1 to 512 characters, with no slash or control character.";
};

/**
 * The response that serves an attachment: its bytes with `content-type`, `content-length`, an RFC 8187
 * `content-disposition`, `cache-control: private, no-store`, a sandboxing `content-security-policy` and
 * `x-content-type-options: nosniff`. A stream is held to exactly `byteLength` bytes, so a handler can send
 * neither more nor fewer than it declared.
 */
export const attachmentResponse = (file: Attachment, status = 200): Response => {
  // RFC 8187 excludes these characters even though encodeURIComponent leaves them unchanged.
  const encodedFilename = encodeURIComponent(file.filename).replaceAll(
    /[!'()*]/gu,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
  const body: BodyInit =
    file.body instanceof Uint8Array
      ? (file.body as Uint8Array<ArrayBuffer>)
      : attachmentStream(file.body, file.byteLength);
  const response = new Response(body, {
    status,
    headers: {
      'cache-control': 'private, no-store',
      'content-type': file.contentType,
      'content-length': String(file.byteLength),
      'content-disposition': `attachment; filename="${file.filename.replaceAll(/[^\u0020-\u007E]|["\\]/gu, '_')}"; filename*=UTF-8''${encodedFilename}`,
      'content-security-policy': "default-src 'none'; sandbox",
      'x-content-type-options': 'nosniff',
    },
  });
  return response;
};

/**
 * The body held to its declared length by Workers' `FixedLengthStream`, which errors on too many or too few
 * bytes and makes the runtime send that Content-Length instead of a chunked body
 * (developers.cloudflare.com/workers/runtime-apis/streams/transformstream/#fixedlengthstream). A runtime
 * without it, such as Node in tests, sends the body with the explicit header.
 */
const attachmentStream = (
  body: ReadableStream<Uint8Array>,
  byteLength: number
): ReadableStream<Uint8Array> => {
  if (typeof FixedLengthStream !== 'function') {
    return body;
  }
  return body.pipeThrough(new FixedLengthStream(byteLength));
};
