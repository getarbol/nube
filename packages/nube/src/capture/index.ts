/**
 * `@arbol-ai/nube/capture`: one complete record of every operation call and every refusal, on every
 * transport, handed to the project's own `send`, such as a Pipelines binding. A field whose schema says
 * `secret: true` never reaches it, and neither does a token, a raw request body or an attachment's bytes.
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
 * Declares, as `capture.ts`'s default export, whether calls are captured (`enabled`), where the records go
 * (`send`), whether they carry each input and output (`payloads`) and what each call is about (`dimensions`).
 * `C` names the context `dimensions` reads, `PreparedContext<typeof context>`, importing the type alone. Any
 * other field throws a TypeError.
 *
 * @see [docs/guides/capture.md](https://github.com/getarbol/nube/blob/main/docs/guides/capture.md)
 * @example
 * // capture.ts
 * export default defineCapture({
 *   payloads: 'all',
 *   send: (records, env) => env.CALLS.send(records),
 * });
 */
export const defineCapture = <C = AnyContext>(
  capture: CaptureConfig<RegisteredEnv, C>
): CaptureConfig<RegisteredEnv, C> => {
  refuseUnknownFields('capture.ts', capture, CAPTURE_FIELDS);
  return Object.freeze(capture);
};
