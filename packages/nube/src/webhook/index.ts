/**
 * `@arbol-ai/nube/webhook`: a POST route that verifies the exact bytes of a delivery before your code reads
 * them, by Standard Webhooks or by a `verify` of your own.
 */
import type { TSchema } from 'typebox';

import type { RegisteredEnv } from '../core/application/handler';
import type { RouteContext } from '../core/http/dispatcher';
import { readBodyBytes } from '../core/http/read-body';
import { ProjectError } from '../core/internal/checks';
import { logEvent, logFailure } from '../core/observability/telemetry';
import { schemaMistake } from '../core/schemas/issues';
import type { StaticDecode } from '../core/schemas/json-schema';
import { checkSchema } from '../core/schemas/validation';
import { verifyStandardWebhook } from './standard';
import type { WebhookSignatureFailureReason } from './standard';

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
  /** The bytes as they came: a signature covers them, not the JSON they hold. */
  readonly body: Uint8Array<ArrayBuffer>;
  /** Where the sender puts its signature. */
  readonly headers: Headers;
}

/** A delivery whose signature was verified. */
export interface VerifiedWebhook<Event = unknown> extends SignedDelivery {
  /** The sender's id for the delivery, the same when it is sent again: Standard Webhooks' `webhook-id`. */
  readonly id: string | null;
  /**
   * What the body says: what `event` describes, or without it any JSON, `undefined` for a body that holds
   * none.
   */
  readonly event: Event;
}

/** What a webhook is made of. */
interface WebhookBase<E, S extends TSchema> {
  /**
   * What an event is. A body that is not one answers 400 and never reaches `handle`; other fields are
   * dropped.
   */
  event?: S;
  /**
   * The largest body it reads, in bytes: 1 MiB.
   *
   * @default 1_048_576
   */
  maxBytes?: number;
  /** Answers a verified delivery. */
  handle: (
    delivery: VerifiedWebhook<StaticDecode<S>>,
    env: E,
    context: RouteContext,
  ) => Response | Promise<Response>;
}

/** How a delivery proves who sent it: a Standard Webhooks secret, or the project's own check. */
export type WebhookOptions<E, S extends TSchema = TSchema> = WebhookBase<E, S> &
  (
    | {
        /**
         * The signing secret, `whsec_…`, or every active one during a rotation; `context.params` has the
         * path's values.
         */
        secret: (
          env: E,
          context: RouteContext,
        ) => string | readonly string[] | Promise<string | readonly string[]>;
        verify?: never;
      }
    | {
        /** Whether the sender signed it, for one that signs its own way: see `verifyHmacSignature`. */
        verify: (delivery: SignedDelivery, env: E, context: RouteContext) => boolean | Promise<boolean>;
        secret?: never;
      }
  );

/** Why no active Standard Webhooks secret signed the delivery, or undefined when one did. */
const standardRefusal = async (
  delivery: SignedDelivery,
  given: string | readonly string[],
): Promise<WebhookSignatureFailureReason | undefined> => {
  const secrets = typeof given === 'string' ? [given] : given;
  if (secrets.length === 0 || secrets.some((key) => !key)) {
    throw new ProjectError('A webhook answered no signing secret: check the binding that holds it.');
  }
  const verdicts = await Promise.all(secrets.map((secret) => verifyStandardWebhook({ ...delivery, secret })));
  const reasons = verdicts.flatMap((verdict) => (verdict.ok ? [] : [verdict.error.data.reason]));
  return reasons.length < verdicts.length ? undefined : reasons[0];
};

/** The JSON a body holds, or undefined when it holds none. */
const parseJson = (body: Uint8Array): unknown => {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body));
  } catch {
    return undefined;
  }
};

/**
 * Receives the events of another service, as the default export of a route outside a version:
 * `routes/hooks/notes.post.ts` answers `/hooks/notes`. The sender has no token of yours, and signs what it
 * sends instead.
 *
 * @example
 *   // routes/hooks/notes.post.ts
 *   export default webhook({
 *     secret: (env) => env.NOTES_WEBHOOK_SECRET,
 *     event: t.Object({ type: t.String(), noteId: NoteId.schema }),
 *     async handle({ event, id }, env) {
 *       await acceptDelivery(env, id, event);
 *       return new Response(null, { status: 204 });
 *     },
 *   });
 *
 * @see [docs/guides/webhooks.md](https://github.com/getarbol/nube/blob/main/docs/guides/webhooks.md)
 */
export const webhook =
  <E = RegisteredEnv, S extends TSchema = TSchema>(options: WebhookOptions<E, S>) =>
  async (request: Request, env: E, context: RouteContext): Promise<Response> => {
    const { requestId } = context;
    /** The answer to a delivery refused: its sender learns the status alone, and the log says why. */
    const refused = (status: 400 | 401 | 413, reason: string): Response => {
      logEvent('nube.webhook.rejected', { requestId, reason });
      return new Response(null, { status });
    };
    if (request.method !== 'POST') {
      return new Response(null, { status: 405, headers: { allow: 'POST' } });
    }
    const { signal } = request;
    const incoming = await readBodyBytes(request, {
      maxBytes: options.maxBytes ?? DEFAULT_MAX_BYTES,
      signal,
    });
    if (!incoming.ok) {
      const { reason } = incoming.error.data;
      return refused(reason === 'too_large' ? 413 : 400, reason);
    }
    const delivery = { body: incoming.value, headers: request.headers };
    const unsigned = options.verify
      ? !(await options.verify(delivery, env, context)) && 'mismatch'
      : await standardRefusal(delivery, await options.secret(env, context));
    if (unsigned) {
      return refused(401, unsigned);
    }
    const sent = parseJson(delivery.body);
    const checked = options.event ? checkSchema(options.event, sent) : { success: true as const, data: sent };
    if (options.event && !checked.success) {
      const fault = schemaMistake(
        'A webhook was sent what its event does not declare',
        options.event,
        checked.error.issues,
      );
      logFailure('nube.webhook.rejected', { requestId, reason: 'event' }, fault);
      return new Response(null, { status: 400 });
    }
    const id = request.headers.get('webhook-id') ?? request.headers.get('svix-id');
    const event = checked.data as StaticDecode<S>;
    return await options.handle({ ...delivery, event, id }, env, context);
  };
