import { ProjectError } from '../core/internal/checks';
/**
 * The two ways senders that do not speak Standard Webhooks sign: an HMAC-SHA256 of the body, or of a
 * timestamp and the body. Each compares in constant time, over the exact bytes received.
 */
import { nowMs } from '../core/internal/clock';

/** The most signatures one header may carry: a sender sends two while it rotates a secret. */
const MAX_SIGNATURES = 8;
/** How old a timestamped delivery may be, in seconds, either way. */
const DEFAULT_TOLERANCE_SECONDS = 300;

/** The bytes a hexadecimal text spells, or undefined when it spells none. */
const bytesOfHex = (hex: string): Uint8Array<ArrayBuffer> | undefined =>
  /^(?:[0-9a-f]{2})+$/iv.test(hex)
    ? Uint8Array.from(hex.match(/../gv) ?? [], (pair) => Number.parseInt(pair, 16))
    : undefined;

/** Whether `signature`, in hexadecimal, is the HMAC-SHA256 of `message`. */
const isSignedBy = async (secret: string, message: BufferSource, signature: string): Promise<boolean> => {
  if (!secret) {
    throw new ProjectError('A webhook secret is required; check the binding that holds it.');
  }
  const digest = bytesOfHex(signature.trim());
  if (!digest) {
    return false;
  }
  const algorithm = { name: 'HMAC', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), algorithm, false, [
    'verify',
  ]);
  return await crypto.subtle.verify('HMAC', key, digest, message);
};

/** What a sender signed and how it says so. */
interface HmacSignature {
  /** The bytes as they came: parsed and written again, JSON no longer matches. */
  body: Uint8Array<ArrayBuffer>;
  /** The secret shared with the sender. An empty one throws, so a missing binding is never a valid signature. */
  secret: string;
  /** The header as `headers.get()` answers it; null, for a request without it, is refused. */
  signature: string | null;
}

/**
 * Whether a header holds the HMAC-SHA256 of the body in hexadecimal, alone or after `sha256=`: how GitHub,
 * Meta and Shopify-like senders sign. Nothing in it says when it was signed, so keep the ids you have
 * handled.
 *
 * @example
 *   export default webhook({
 *     verify: ({ body, headers }, env) =>
 *       verifyHmacSignature({
 *         body,
 *         secret: env.HOOK_SECRET,
 *         signature: headers.get('x-hub-signature-256'),
 *       }),
 *     handle: () => new Response(null, { status: 204 }),
 *   });
 *
 * @see [docs/guides/webhooks.md](https://github.com/getarbol/nube/blob/main/docs/guides/webhooks.md#senders-with-a-signature-of-their-own)
 */
export const verifyHmacSignature = async ({ body, secret, signature }: HmacSignature): Promise<boolean> =>
  signature !== null && (await isSignedBy(secret, body, signature.replace(/^sha256=/v, '')));

/**
 * Whether a header such as `t=1767225600,v1=5257a8…` holds the HMAC-SHA256 of `<t>.<body>` under `label`,
 * signed a short while ago. It is how Stripe signs, and others with a label of their own.
 *
 * @example
 *   export default webhook({
 *     verify: ({ body, headers }, env) =>
 *       verifyTimestampedSignature({
 *         body,
 *         label: 'v1',
 *         secret: env.HOOK_SECRET,
 *         signature: headers.get('stripe-signature'),
 *       }),
 *     handle: () => new Response(null, { status: 204 }),
 *   });
 *
 * @see [docs/guides/webhooks.md](https://github.com/getarbol/nube/blob/main/docs/guides/webhooks.md#senders-with-a-signature-of-their-own)
 */
export const verifyTimestampedSignature = async ({
  body,
  label,
  secret,
  signature,
  toleranceSeconds = DEFAULT_TOLERANCE_SECONDS,
}: HmacSignature & {
  /** What names the signature in the header: `v1` in Stripe's. */
  label: string;
  /**
   * How long ago it may have been signed, in seconds: what stops a copied delivery from being sent again
   * later.
   *
   * @default 300
   */
  toleranceSeconds?: number;
}): Promise<boolean> => {
  const parts = (signature ?? '').split(',').map((part) => part.trim().split('='));
  const timestamp = Number(parts.find(([name]) => name === 't')?.[1]);
  if (!timestamp || Math.abs(nowMs() / 1000 - timestamp) > toleranceSeconds) {
    return false;
  }
  const message = await new Blob([`${timestamp}.`, body]).arrayBuffer();
  const signed = parts.filter(([name]) => name === label).slice(0, MAX_SIGNATURES);
  const checks = await Promise.all(signed.map(([, value = '']) => isSignedBy(secret, message, value)));
  return checks.includes(true);
};
