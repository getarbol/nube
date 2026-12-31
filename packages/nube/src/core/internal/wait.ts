/**
 * Waiting on the runtime's own timer and on an `AbortSignal`, such as `AbortSignal.timeout(ms)`, in code the core
 * and the client reach: either may load where `node:timers` does not.
 */
/** What an abort listener is before it is listening. */
const ignore = () => {};

/**
 * Waits for `pending` until `signal` aborts, then rejects with its reason, a `TimeoutError` for
 * `AbortSignal.timeout`; the work itself goes on unless it reads the signal too.
 */
export const untilAborted = async <T>(pending: Promise<T>, signal: AbortSignal): Promise<T> => {
  signal.throwIfAborted();
  let abort = ignore;
  // oxlint-disable-next-line promise/avoid-new -- An abort event has no promise form of its own.
  const aborted = new Promise<never>((_resolve, reject) => {
    abort = () => reject(signal.reason as Error);
    signal.addEventListener('abort', abort, { once: true });
  });
  try {
    return await Promise.race([pending, aborted]);
  } finally {
    signal.removeEventListener('abort', abort);
  }
};

/** Runs work a few at a time, in as many lanes: each one starts once the one before it in its lane has ended. */
export const inLanes = (count: number): (<T>(work: () => Promise<T>) => Promise<T>) => {
  const lanes: Promise<unknown>[] = [];
  let turn = 0;
  return async (work) => {
    const lane = turn % count;
    turn += 1;
    const ended = (lanes[lane] ?? Promise.resolve()).then(work);
    lanes[lane] = ended.catch(ignore);
    return await ended;
  };
};

/** Resolves after `milliseconds`, or as soon as `signal` aborts. */
export const delay = (milliseconds: number, signal?: AbortSignal): Promise<void> => {
  // oxlint-disable-next-line promise/avoid-new -- Every runtime the core runs in has this timer in callback form.
  const pause = new Promise<void>((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', done);
      resolve();
    };
    const timer = setTimeout(done, milliseconds);
    signal?.addEventListener('abort', done, { once: true });
  });
  return pause;
};
