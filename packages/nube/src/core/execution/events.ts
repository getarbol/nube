/**
 * Streamed answers. An operation that declares `events` may send events while it works; a caller that asks for
 * them over HTTP (`Accept: text/event-stream`) reads them as Server-Sent Events, and the call's ordinary answer
 * arrives as the last one. The call is admitted, checked, recorded and captured exactly as any other: the
 * stream is only how its answer travels.
 */
import type { TSchema } from 'typebox';

import { mediaType } from '../http/json';
import { refuseMistake } from '../internal/checks';
import type { BackgroundContext } from '../observability/telemetry';
import { refuseMismatch } from '../schemas/issues';
import { inJson } from '../schemas/typebox';

/** Where a handler sends the events of a call whose caller asked for them, each as its contract's `events` describes it. */
export interface EventSink<Event = unknown> {
  /**
   * Sends one event to the caller. It is checked against the operation's `events` schema and its size limit, and
   * one the schema refuses throws, as an invalid output does. Once the caller has gone it does nothing.
   */
  // oxlint-disable-next-line typescript/method-signature-style -- a method's parameters are bivariant, so a helper that takes any call takes this one.
  send(event: Event): void;
  /** Aborted when the caller stops reading, for work that need not finish without a reader. */
  readonly signal: AbortSignal;
}

/** The media type of Server-Sent Events. */
const EVENT_STREAM = 'text/event-stream';

/** Whether a request asks for its answer as events: `Accept` names `text/event-stream`. */
export const acceptsEvents = (request: Request): boolean => {
  const accept = request.headers.get('accept') ?? '';
  return accept.split(',').some((type) => mediaType(type) === EVENT_STREAM);
};

/** One Server-Sent Event: its name, when it is not a plain message, and its data as one line of JSON. */
const frame = (data: unknown, name?: string): Uint8Array => {
  const event = name ? `event: ${name}\n` : '';
  return new TextEncoder().encode(`${event}data: ${JSON.stringify(data)}\n\n`);
};

/** How a call that may send events is answered. */
export interface EventAnswer<Outcome> {
  /** The operation's name, which a mistake in an event is told by. */
  operation: string;
  /** The schema of one event. */
  schema: TSchema;
  /** The most bytes one event may be, serialized. */
  maxEventBytes: number;
  /** The request's signal, aborted when the caller goes. */
  signal: AbortSignal;
  /** Keeps the call running after the response has started, and after the caller has gone. */
  background?: BackgroundContext;
  /** Runs the call with the sink its handler writes to. */
  run: (events: EventSink) => Promise<Outcome>;
  /** The ordinary response, for a call that ended before it sent any event: a refusal keeps its status. */
  respond: (outcome: Outcome) => Response;
  /** The last event of a call that sent some: `result` with the answer's envelope, or `error` with the failure's. */
  last: (outcome: Outcome) => { name: 'result' | 'error'; data: unknown };
}

/**
 * Answers a call that may send events. Until its first event the call has no response: one that ends first is
 * answered as any other, so a refusal or a missing record keeps its HTTP status. Its first event starts a
 * `200 text/event-stream` response; each event is a message whose data is the event as JSON, and the stream ends
 * with one named event, `result` or `error`, carrying the envelope a JSON answer would have had.
 */
export const answerWithEvents = <Outcome>(answer: EventAnswer<Outcome>): Promise<Response> => {
  const { operation, schema, maxEventBytes, signal, background, run, respond, last } = answer;
  let answerWith!: (response: Response) => void;
  let failWith!: (reason: unknown) => void;
  // The response starts at the call's first event or at its end, whichever comes first: the sink settles it.
  // oxlint-disable-next-line promise/avoid-new
  const started = new Promise<Response>((resolve, reject) => {
    answerWith = resolve;
    failWith = reject;
  });
  let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
  let gone = false;
  const reader = new AbortController();
  const leave = () => {
    gone = true;
    reader.abort();
  };
  signal.addEventListener('abort', leave, { once: true });
  const write = (chunk: Uint8Array) => {
    if (gone) {
      return;
    }
    if (!controller) {
      const body = new ReadableStream<Uint8Array>({
        start: (opened) => {
          controller = opened;
        },
        cancel: leave,
      });
      answerWith(
        new Response(body, {
          headers: { 'content-type': EVENT_STREAM, 'cache-control': 'private, no-store' },
        })
      );
    }
    controller?.enqueue(chunk);
  };
  const events: EventSink = {
    send: (sent) => {
      const event = inJson(schema, sent);
      refuseMismatch(`Operation "${operation}" sent an event its events do not declare`, schema, event);
      const chunk = frame(event);
      refuseMistake(
        chunk.byteLength > maxEventBytes,
        `Operation "${operation}" sent an event of ${chunk.byteLength} bytes, over its limit of ${maxEventBytes}. Send it in parts, or raise its maxOutputBytes.`
      );
      write(chunk);
    },
    signal: reader.signal,
  };
  /** Runs the call to its end, then answers it: whole when it sent no event, else as the stream's last event. */
  const finish = async () => {
    try {
      const outcome = await run(events);
      if (!controller) {
        answerWith(respond(outcome));
        return;
      }
      const { name, data } = last(outcome);
      write(frame(data, name));
      if (!gone) {
        controller.close();
      }
    } catch (error) {
      // The shared execution path answers failures as results; a throw here is the framework's own.
      if (controller && !gone) {
        controller.error(error);
      }
      failWith(error);
    }
  };
  // The response has started before the call ends, and the call ends even if its reader leaves.
  const finished = finish();
  background?.waitUntil(finished);
  return started;
};
