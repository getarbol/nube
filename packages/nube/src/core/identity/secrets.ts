/** Compares a secret somebody presents with the one a service holds. */

/** Encodes a secret as UTF-8 for its digest. */
const encoder = new TextEncoder();
const digestSecret = async (secret: string) => await crypto.subtle.digest('SHA-256', encoder.encode(secret));

/**
 * Whether what somebody presents is the secret, in a time that says nothing of either. An empty secret
 * matches nothing, so a binding nobody filled in admits no one.
 *
 * @example
 *   const isClinic = await matchesSecret(key, env.CLINIC_API_KEY);
 */
export const matchesSecret = async (presented: string, secret: string): Promise<boolean> => {
  if (!secret) {
    return false;
  }
  // Both hashed to one length, then compared in constant time, as Cloudflare recommends
  // (developers.cloudflare.com/workers/best-practices/): the length leaks nothing either.
  const [presentedDigest, secretDigest] = await Promise.all([digestSecret(presented), digestSecret(secret)]);
  // Workers' non-standard extension of Web Crypto (developers.cloudflare.com/workers/runtime-apis/web-crypto/).
  const subtle = crypto.subtle as SubtleCrypto & {
    timingSafeEqual?: (a: ArrayBuffer, b: ArrayBuffer) => boolean;
  };
  if (subtle.timingSafeEqual) {
    return subtle.timingSafeEqual(presentedDigest, secretDigest);
  }
  // Node, where a project's tests run, has none: two digests compared there reveal nothing of the secret.
  const expected = new Uint8Array(secretDigest);
  return new Uint8Array(presentedDigest).every((byte, index) => byte === expected[index]);
};
