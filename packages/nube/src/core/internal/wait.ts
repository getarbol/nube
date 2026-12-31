/**
 * Waiting on the runtime's own timer and on an `AbortSignal`, such as `AbortSignal.timeout(ms)`, in code the
 * core and the client reach: either may load where `node:timers` does not.
 */
const ignore = () => {};

/** Lets work end by itself, with nobody to hear that it failed. */
export const unheard = async (work: Promise<unknown> | undefined): Promise<void> => {
  try {
    await work;
  } catch {
    // Whoever needs to know waits for the work itself.
  }
};

/**
 * Waits for `pending` until `signal` aborts, then rejects with its reason, a `TimeoutError` for
 * `AbortSignal.timeout`; the work itself goes on unless it reads the signal too.
 */
export const untilAborted = async <T>(pending: Promise<T>, signal: AbortSignal): Promise<T> => {
  signal.throwIfAborted();
  let abort = ignore;
  // eslint-disable-next-line nube/no-legacy-syntax, promise/avoid-new -- a page runs this, and Chrome 116 has no `withResolvers`.
  const aborted = new Promise<never>((_resolve, reject) => {
    abort = () => reject(signal.reason as Error);
  });
  signal.addEventListener('abort', abort, { once: true });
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
    const before = lanes[lane];
    const workAfter = async () => {
      await before;
      return await work();
    };
    const ended = workAfter();
    lanes[lane] = unheard(ended);
    return await ended;
  };
};

/** Resolves after `milliseconds`, or as soon as `signal` aborts. */
export const delay = async (milliseconds: number, signal?: AbortSignal): Promise<void> => {
  if (signal?.aborted) {
    return;
  }
  const { promise: pause, resolve } = Promise.withResolvers<void>();
  const end = () => resolve();
  const timer = setTimeout(end, milliseconds);
  signal?.addEventListener('abort', end, { once: true });
  await pause;
  clearTimeout(timer);
  signal?.removeEventListener('abort', end);
};
