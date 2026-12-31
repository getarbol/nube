/**
 * What an isolate keeps for a while, by key: a bounded number of entries, so that nothing a caller sends
 * grows it.
 */

/** Keeps an entry as the newest one, forgets the oldest past `capacity`, and answers what it kept. */
export const keepLatest = <V>(kept: Map<string, V>, capacity: number, key: string, latest: V): V => {
  kept.delete(key);
  kept.set(key, latest);
  const [oldest] = kept.keys();
  if (kept.size > capacity && oldest !== undefined) {
    kept.delete(oldest);
  }
  return latest;
};
