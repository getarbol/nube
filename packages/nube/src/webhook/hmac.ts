/**
 * The two ways senders that do not speak Standard Webhooks sign: an HMAC-SHA256 of the body, or of a timestamp and the
 * body. Each compares in constant time, over the exact bytes received.
 */
import { ProjectError } from '../core/internal/checks';

/** The most signatures one header may carry: a sender sends two while it rotates a secret. */
const MAX_SIGNATURES = 8;
/** How old a timestamped delivery may be, in seconds, either way. */
const DEFAULT_TOLERANCE_SECONDS = 300;

/** The bytes a hexadecimal text spells, or undefined when it spells none. */
const bytesOfHex = (hex: string): Uint8Array<ArrayBuffer> | undefined =>
  /^(?:[0-9a-f]{2})+$/i.test(hex)
    ? Uint8Array.from(hex.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16))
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

/**
 * Whether a header holds the HMAC-SHA256 of the body in hexadecimal, alone or after `sha256=`: how GitHub, Meta and
 * Shopify-like senders sign. Nothing in it says when it was signed, so keep the ids you have handled.
 *
 * @example
 * verify: ({ body, headers }, env) =>
 *   verifyHmacSignature({ body, secret: env.GITHUB_SECRET, signature: headers.get('x-hub-signature-256') }),
 */
export const verifyHmacSignature = async ({
  body,
  secret,
  signature,
}: {
  body: Uint8Array<ArrayBuffer>;
  secret: string;
  signature: string | null;
}): Promise<boolean> =>
  signature !== null && (await isSignedBy(secret, body, signature.replace(/^sha256=/, '')));

/**
 * Whether a header such as `t=1767225600,v1=5257a8…` holds the HMAC-SHA256 of `<t>.<body>` under `label`, signed at most
 * `toleranceSeconds` ago: 300 by default. It is how Stripe signs, and others with a label of their own.
 *
 * @example
 * verify: ({ body, headers }, env) =>
 *   verifyTimestampedSignature({ body, label: 'v1', secret: env.STRIPE_SECRET, signature: headers.get('stripe-signature') }),
 */
export const verifyTimestampedSignature = async ({
  body,
  label,
  secret,
  signature,
  toleranceSeconds = DEFAULT_TOLERANCE_SECONDS,
}: {
  body: Uint8Array<ArrayBuffer>;
  label: string;
  secret: string;
  signature: string | null;
  toleranceSeconds?: number;
}): Promise<boolean> => {
  const parts = (signature ?? '').split(',').map((part) => part.trim().split('='));
  const timestamp = Number(parts.find(([name]) => name === 't')?.[1]);
  if (!timestamp || Math.abs(Date.now() / 1000 - timestamp) > toleranceSeconds) {
    return false;
  }
  const message = await new Blob([`${timestamp}.`, body]).arrayBuffer();
  const signed = parts.filter(([name]) => name === label).slice(0, MAX_SIGNATURES);
  const checks = await Promise.all(signed.map(([, value = '']) => isSignedBy(secret, message, value)));
  return checks.includes(true);
};
