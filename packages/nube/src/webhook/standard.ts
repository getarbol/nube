/**
 * Standard Webhooks, the one signature scheme Nube speaks: `@arbol-ai/nube/webhook` verifies and signs deliveries
 * with these. The specification's own `standardwebhooks` package does the cryptography. A refusal carries only a
 * closed reason: never the body, a header's value or the secret.
 */
import { Webhook, WebhookVerificationError } from 'standardwebhooks';

import type { Failure } from '../core/errors/errors';
import type { Result } from '../core/errors/result';
import { ProjectError } from '../core/internal/checks';
import { nowMs } from '../core/internal/clock';

/** Why a webhook signature was refused: absent, malformed, outside the time tolerance, or not matching. */
export const WEBHOOK_SIGNATURE_FAILURES = ['missing', 'malformed', 'expired', 'mismatch'] as const;
/** Why a webhook signature was refused. */
export type WebhookSignatureFailureReason = (typeof WEBHOOK_SIGNATURE_FAILURES)[number];
/** A refused webhook signature, carrying only its reason. */
export interface WebhookSignatureFailure extends Failure<{ reason: WebhookSignatureFailureReason }> {
  /**
   * The one code of every refused signature; `data.reason` says whether it was missing, malformed, expired or
   * mismatched.
   */
  code: 'WEBHOOK_SIGNATURE_INVALID';
}

/** The failure for a refused webhook signature. */
export const webhookSignatureFailure = (reason: WebhookSignatureFailureReason): WebhookSignatureFailure => ({
  code: 'WEBHOOK_SIGNATURE_INVALID',
  message: 'Webhook signature could not be verified',
  retryable: false,
  data: { reason },
});

/** The most signatures one header may carry. */
export const MAX_SIGNATURES = 8;

/** A refusal with its reason. */
const failure = (reason: WebhookSignatureFailureReason): Result<never, WebhookSignatureFailure> => ({
  ok: false,
  error: webhookSignatureFailure(reason),
});

/** The secret given, refusing an absent or empty one: the deployment's mistake, not the sender's. */
const requireSecret = (secret: string | null | undefined): string => {
  // The key is what follows the optional prefix: `whsec_` alone is as empty as no secret.
  if (typeof secret !== 'string' || !secret.replace(/^whsec_/, '')) {
    throw new ProjectError('A webhook secret is required; check the binding that holds it.');
  }
  return secret;
};

/** The reason a `standardwebhooks` refusal stands for, by the message the package throws it with. */
const refusalReason = (error: unknown): WebhookSignatureFailureReason => {
  if (!(error instanceof WebhookVerificationError)) {
    // The package's constructor refuses a secret that is no base64 key.
    return 'malformed';
  }
  if (error.message.startsWith('Message timestamp too')) {
    return 'expired';
  }
  if (error.message === 'No matching signature found') {
    return 'mismatch';
  }
  if (error.message === 'Missing required headers') {
    return 'missing';
  }
  return 'malformed';
};

/**
 * Verifies a Standard Webhooks delivery: the signature, in constant time, and a timestamp within five minutes of
 * now either way. It reads the headers also in their `svix-` spelling, and refuses a malformed id, timestamp or
 * signature list.
 */
// oxlint-disable-next-line require-await -- a missing secret rejects, as every other failure to verify does.
export const verifyStandardWebhook = async (options: {
  /** The body as it came: parsed and written again, JSON no longer matches. */
  body: string | Uint8Array;
  /** The headers of the request, which hold the id, the time and the signatures. */
  headers: Pick<Headers, 'get'>;
  /** The secret the sender gave, `whsec_…`. An empty one rejects, so a missing binding is never a valid signature. */
  secret: string;
}): Promise<Result<{ id: string; timestamp: number }, WebhookSignatureFailure>> => {
  const secret = requireSecret(options.secret);
  /** A Standard Webhooks header, or its `svix-` spelling. */
  const header = (name: string) =>
    options.headers.get(`webhook-${name}`) ?? options.headers.get(`svix-${name}`);
  const id = header('id');
  const timestamp = header('timestamp');
  const signature = header('signature');
  if (!(id && timestamp && signature)) {
    return failure('missing');
  }
  if (!/^\d{1,12}$/.test(timestamp) || id.length > 256 || /[\s.]/.test(id)) {
    return failure('malformed');
  }
  const signatures = signature.split(' ');
  if (!signatures.some((entry) => entry.startsWith('v1,')) || signatures.length > MAX_SIGNATURES) {
    return failure('malformed');
  }
  const delivered = { 'webhook-id': id, 'webhook-timestamp': timestamp, 'webhook-signature': signature };
  try {
    new Webhook(secret).verify(options.body, delivered, { jsonParse: false });
  } catch (error) {
    return failure(refusalReason(error));
  }
  return { ok: true, value: { id, timestamp: Number(timestamp) } };
};

/** Signs a Standard Webhooks delivery: the headers to send with `payload`, exactly as given. */
export const signStandardWebhook = (options: {
  /** The id of the delivery: send the same one again, and its receiver knows it has it. */
  id: string;
  /** When it is signed, in Unix milliseconds, for a test: now, without it. */
  now?: () => number;
  /** The body, exactly as it will be sent. */
  payload: string;
  /** The secret the receiver was given, `whsec_…`. */
  secret: string;
}): Record<'webhook-id' | 'webhook-signature' | 'webhook-timestamp', string> => {
  // `standardwebhooks` takes a `Date`.
  const timestamp = new Date(options.now?.() ?? nowMs());
  const seconds = String(Math.floor(timestamp.getTime() / 1000));
  const signature = new Webhook(requireSecret(options.secret)).sign(options.id, timestamp, options.payload);
  return {
    'webhook-id': options.id,
    'webhook-timestamp': seconds,
    'webhook-signature': signature,
  };
};
