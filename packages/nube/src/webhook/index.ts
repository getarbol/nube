/**
 * `@arbol-ai/nube/webhook`: a POST route that verifies the exact bytes of a delivery before handing them to application
 * code. Standard Webhooks is the scheme it speaks by itself; a sender that signs its own way is checked with `verify`.
 */
import type { TSchema } from 'typebox';

import type { RegisteredEnv } from '../core/application/handler';
import type { RouteContext } from '../core/http/dispatcher';
import { readBodyBytes } from '../core/http/read-body';
import type { StaticDecode } from '../core/schemas/json-schema';
import { checkSchema } from '../core/schemas/validation';
import { verifyStandardWebhook } from './standard';

export { verifyHmacSignature, verifyTimestampedSignature } from './hmac';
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

/** What a sender signed: its bytes and its headers. */
export interface SignedDelivery {
  readonly body: Uint8Array<ArrayBuffer>;
  readonly headers: Headers;
}

/** A delivery whose signature was verified. */
export interface VerifiedWebhook<Event = unknown> extends SignedDelivery {
  /** The sender's id for the delivery, the same when it is sent again: Standard Webhooks' `webhook-id`. */
  readonly id: string | null;
  /** What the body says: what `event` describes, or without it any JSON, `undefined` for a body that holds none. */
  readonly event: Event;
}

/** What a webhook is made of. */
interface WebhookBase<E, S extends TSchema> {
  /** What an event is. A body that is not one answers 400 and never reaches `handle`; other fields are dropped. */
  event?: S;
  /** The largest body it reads, in bytes: 1 MiB by default. */
  maxBytes?: number;
  /** Answers a verified delivery. */
  handle: (
    delivery: VerifiedWebhook<StaticDecode<S>>,
    env: E,
    context: RouteContext
  ) => Response | Promise<Response>;
}

/** How a delivery proves who sent it: a Standard Webhooks secret, or the project's own check. */
export type WebhookOptions<E, S extends TSchema = TSchema> = WebhookBase<E, S> &
  (
    | {
        /** The signing secret, `whsec_…`, or every active one during a rotation; `context.params` has the path's values. */
        secret: (
          env: E,
          context: RouteContext
        ) => string | readonly string[] | Promise<string | readonly string[]>;
        verify?: never;
      }
    | {
        /** Whether the sender signed it, for one that signs its own way: see `verifyHmacSignature`. */
        verify: (delivery: SignedDelivery, env: E, context: RouteContext) => boolean | Promise<boolean>;
        secret?: never;
      }
  );

/** Whether one of the active Standard Webhooks secrets signed the delivery. */
const isStandard = async (delivery: SignedDelivery, given: string | readonly string[]): Promise<boolean> => {
  const secrets = typeof given === 'string' ? [given] : given;
  if (!secrets.length || secrets.some((key) => !key)) {
    throw new TypeError('Configure a webhook signing secret.');
  }
  const checks = await Promise.all(secrets.map((secret) => verifyStandardWebhook({ ...delivery, secret })));
  return checks.some(({ ok }) => ok);
};

/** The JSON a body holds, or undefined when it holds none. */
const jsonOf = (body: Uint8Array): unknown => {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body));
  } catch {
    return undefined;
  }
};

/**
 * Export it as the default of a route outside a version, `routes/hooks/payments.post.ts` for `/hooks/payments`: its
 * sender has no token of yours, and signs what it sends instead.
 */
export const webhook =
  <E = RegisteredEnv, S extends TSchema = TSchema>(options: WebhookOptions<E, S>) =>
  async (request: Request, env: E, context: RouteContext): Promise<Response> => {
    if (request.method !== 'POST') {
      return new Response(null, { status: 405, headers: { allow: 'POST' } });
    }
    const { signal } = request;
    const incoming = await readBodyBytes(request, {
      maxBytes: options.maxBytes ?? DEFAULT_MAX_BYTES,
      signal,
    });
    if (!incoming.ok) {
      return new Response(null, { status: incoming.error.data.reason === 'too_large' ? 413 : 400 });
    }
    const delivery = { body: incoming.value, headers: request.headers };
    const isSigned = options.verify
      ? await options.verify(delivery, env, context)
      : await isStandard(delivery, await options.secret(env, context));
    if (!isSigned) {
      return new Response(null, { status: 401 });
    }
    const sent = jsonOf(delivery.body);
    const checked = options.event ? checkSchema(options.event, sent) : { success: true as const, data: sent };
    if (!checked.success) {
      return new Response(null, { status: 400 });
    }
    const id = request.headers.get('webhook-id') ?? request.headers.get('svix-id');
    const event = checked.data as StaticDecode<S>;
    return await options.handle({ ...delivery, event, id }, env, context);
  };
