/** What an address that keeps presenting unknown keys costs, and when it has to wait. */
import { sha256Hex } from '../internal/identifiers';

/** A Workers rate limiting binding, as the handler asks it. */
export interface Limiter {
  limit: (input: { key: string; delta?: number }) => Promise<{ success: boolean }>;
}

/** An unknown key weighs as much as this many calls of an admitted caller. */
const WEIGHT = 20;
/** The longest period Cloudflare counts over, which is how long an address over the limit waits. */
const WAIT_MS = 60_000;
/** How many addresses an isolate remembers: past it, the oldest is asked about again. */
const CAPACITY = 1024;

/** The block one customer of a network is given: an IPv4 address, or the first 64 bits of an IPv6 one. */
const blockOf = (address: string): string => {
  const [head = ''] = address.split('::');
  return address.includes(':') ? [...head.split(':'), '', '', ''].slice(0, 4).join(':') : address;
};

/**
 * Counts the unknown keys each address presents. Only whoever issued a key can tell that it does not know it, so each
 * invented one spends a call every admitted caller needs. A key that is known never counts against its address, which
 * may be a server many organizations call from.
 */
export const createRefusedKeys = () => {
  const waiting = new Map<string, number>();
  return {
    /** Whether an address presented too many and has to wait before another one is looked at. */
    waits: (address: string): boolean => (waiting.get(blockOf(address)) ?? 0) > Date.now(),
    count: async (address: string, limiter: Limiter): Promise<void> => {
      const block = blockOf(address);
      const { success } = await limiter.limit({ key: await sha256Hex(`refused:${block}`), delta: WEIGHT });
      if (success) {
        return;
      }
      const oldest = waiting.size >= CAPACITY ? waiting.keys().next().value : undefined;
      if (oldest !== undefined) {
        waiting.delete(oldest);
      }
      waiting.set(block, Date.now() + WAIT_MS);
    },
  };
};
