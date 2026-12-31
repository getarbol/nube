/**
 * The other tabs of the app, for a test: every test runs in one process, where a real `BroadcastChannel`
 * would join them all.
 */
import { vi } from 'bun:test';

/**
 * Stands in for `BroadcastChannel` until `vi.unstubAllGlobals`: what this tab said, and how another says
 * something.
 */
export const stubTabs = () => {
  const said: unknown[] = [];
  let channel = new EventTarget();
  class Channel {
    readonly postMessage = (data: unknown) => {
      said.push(data);
    };
    readonly addEventListener = channel.addEventListener.bind(channel);
    readonly close = () => {
      channel = new EventTarget();
    };
  }
  vi.stubGlobal('BroadcastChannel', Channel);
  return { said, say: (data: unknown) => channel.dispatchEvent(new MessageEvent('message', { data })) };
};
