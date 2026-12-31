/**
 * `@arbol-ai/nube/capture`: one record of every call and every refusal, handed to the project's own `send`.
 * It never holds a `secret: true` field, a token, a raw body or a file's bytes.
 */
import type { RegisteredEnv } from '../core/application/handler';
import { refuseUnknownFields } from '../core/internal/checks';
import type { AnyContext, CaptureConfig } from '../core/observability/capture';

export type { CaptureConfig, CaptureDimensions, CaptureInvocation } from '../core/observability/capture';
export { CaptureRecord } from '../core/observability/capture-record';
export { withoutSecrets } from '../core/schemas/secrets';

/** The fields `capture.ts` states. */
const CAPTURE_FIELDS: ReadonlySet<string> = new Set(['enabled', 'send', 'payloads', 'dimensions']);

/**
 * Declares, as `capture.ts`'s default export, whether calls are captured, where the records go, whether they
 * carry `payloads` and what each call is about (`dimensions`). `C` types the context: `PreparedContext<typeof
 * context>`.
 *
 * @example
 *   // capture.ts
 *   export default defineCapture({
 *     payloads: 'all',
 *     send: (records, env) => env.CALLS.send(records),
 *   });
 *
 * @see [docs/guides/capture.md](https://github.com/getarbol/nube/blob/main/docs/guides/capture.md)
 */
export const defineCapture = <C = AnyContext>(
  capture: CaptureConfig<RegisteredEnv, C>,
): CaptureConfig<RegisteredEnv, C> => {
  refuseUnknownFields('capture.ts', capture, CAPTURE_FIELDS);
  return Object.freeze(capture);
};
