/**
 * `@arbol-ai/nube/webhook`: a POST route that verifies the exact bytes of a Standard Webhooks delivery before handing
 * them to application code.
 */
import type { RegisteredEnv } from '../core/application/handler';
import { readBodyBytes } from '../core/http/read-body';
import { verifyStandardWebhook } from './standard';

export {
  MAX_SIGNATURES,
  signStandardWebhook,
  verifyStandardWebhook,
  WEBHOOK_SIGNATURE_FAILURES,
  webhookSignatureFailure,
} from './standard';
export type { WebhookSignatureFailure, WebhookSignatureFailureReason } from './standard';

/** The largest body a delivery has, unless it sets `maxBytes`: 1 MiB. */
const DEFAULT_MAX_BYTES = 1_048_576;

/** A delivery whose signature was verified. */
export interface VerifiedWebhook {
  /** The sender's id for the delivery, the same when it is sent again. */
  readonly id: string;
  /** When it was signed, in Unix seconds. */
  readonly timestamp: number;
  /** UTF-8 decoded on demand after verification. */
  readonly text: string;
  readonly rawBody: Uint8Array;
  readonly headers: Headers;
  json: () => unknown;
}

/** What a webhook is made of. */
export interface WebhookOptions<E> {
  /** The signing secret, `whsec_…`, or every active one during a rotation. */
  secret: (env: E) => string | readonly string[];
  /** The largest body it reads, in bytes: 1 MiB by default. */
  maxBytes?: number;
  /** Answers a verified delivery. */
  handle: (delivery: VerifiedWebhook, env: E) => Response | Promise<Response>;
}

/**
 * Export it as the default of a route outside a version, `routes/hooks/payments.post.ts` for `/hooks/payments`: its
 * sender has no token of yours, and signs what it sends instead.
 */
export const webhook =
  <E = RegisteredEnv>(options: WebhookOptions<E>) =>
  async (request: Request, env: E): Promise<Response> => {
    if (request.method !== 'POST') {
      return new Response(null, { status: 405, headers: { allow: 'POST' } });
    }
    const incoming = await readBodyBytes(request, {
      maxBytes: options.maxBytes ?? DEFAULT_MAX_BYTES,
      signal: request.signal,
    });
    if (!incoming.ok) {
      return new Response(null, { status: incoming.error.data.reason === 'too_large' ? 413 : 400 });
    }
    const given = options.secret(env);
    const secrets = typeof given === 'string' ? [given] : given;
    if (!secrets.length || secrets.some((key) => !key)) {
      throw new TypeError('Configure a webhook signing secret.');
    }
    const { headers } = request;
    const rawBody = incoming.value;
    for (const secret of secrets) {
      const verification = await verifyStandardWebhook({ body: rawBody, headers, secret });
      if (verification.ok) {
        let decoded: string | undefined;
        const decode = () => {
          decoded ??= new TextDecoder('utf-8', { fatal: true }).decode(rawBody);
          return decoded;
        };
        const delivery: VerifiedWebhook = {
          ...verification.value,
          get text() {
            return decode();
          },
          rawBody,
          headers,
          json() {
            const payload: unknown = JSON.parse(decode());
            return payload;
          },
        };
        return await options.handle(delivery, env);
      }
    }
    return new Response(null, { status: 401 });
  };
