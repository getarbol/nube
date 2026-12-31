/** What identifies a request or some content: UUIDs, Cloudflare ray ids and SHA-256 digests. */

/** The SHA-256 digest of text or bytes, in lowercase hexadecimal. */
export const sha256Hex = async (message: string | Uint8Array<ArrayBuffer>): Promise<string> => {
  const bytes = typeof message === 'string' ? new TextEncoder().encode(message) : message;
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
};

/** A UUID in its canonical text form. */
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iv;
/** A Cloudflare ray id, with its optional data center suffix. */
const RAY_PATTERN = /^[0-9a-f]{16}(?:-[A-Z]{3})?$/v;

/** Whether a value is a request id: a UUID or a Cloudflare ray id. */
export const isRequestId = (value: unknown): value is string =>
  typeof value === 'string' && (UUID_PATTERN.test(value) || RAY_PATTERN.test(value));
