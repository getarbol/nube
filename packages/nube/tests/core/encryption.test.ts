/** Credentials kept in a database: what `encrypt` writes only the project's key opens, and only for its owner. */
import { describe, expect, it } from 'bun:test';

import { decrypt, encrypt } from '../../src/encryption';

const KEY = 'a-key-of-at-least-32-random-characters';
const FORMER = 'another-key-of-at-least-32-characters';
const owner = 'org_1';
const TOKEN = 'token-of-a-customer';

describe('encrypt and decrypt', () => {
  it('gives back what was encrypted, and never shows it', async () => {
    const [first, second] = await Promise.all([
      encrypt(TOKEN, { key: KEY, owner }),
      encrypt(TOKEN, { key: KEY, owner }),
    ]);
    expect(await decrypt(first, { key: KEY, owner })).toBe(TOKEN);
    expect(second).not.toBe(first);
    const parts = first
      .split('.')
      .map((part) => new TextDecoder().decode(Uint8Array.fromBase64(part, { alphabet: 'base64url' })));
    expect(parts.join('\n')).not.toMatch(/token-of-a-customer|org_1/v);
    expect(JSON.parse(parts[0] ?? '')).toEqual({ alg: 'dir', enc: 'A256GCM' });
  });

  it('opens for its owner alone', async () => {
    const encrypted = await encrypt(TOKEN, { key: KEY, owner });
    await expect(decrypt(encrypted, { key: KEY, owner: 'org_2' })).rejects.toThrow(
      'No key of encryption opens this text',
    );
  });

  it('refuses a text that somebody changed, another key and what is no encrypted text', async () => {
    const encrypted = await encrypt(TOKEN, { key: KEY, owner });
    const [header, , iv, text, tag] = encrypted.split('.');
    const changed = [header, '', iv, `${text?.startsWith('A') ? 'B' : 'A'}${text?.slice(1)}`, tag].join('.');
    for (const [text_, key] of [
      [changed, KEY],
      [encrypted, FORMER],
      [TOKEN, KEY],
    ] as const) {
      await expect(decrypt(text_, { key, owner })).rejects.toThrow('No key of encryption opens this text');
    }
  });

  it('opens what a former key encrypted while the key changes', async () => {
    const before = await encrypt(TOKEN, { key: FORMER, owner });
    expect(await decrypt(before, { key: KEY, formerKeys: [FORMER], owner })).toBe(TOKEN);
  });

  it('reads its key from a Secrets Store binding, and refuses one that is missing or short', async () => {
    const key = { get: () => Promise.resolve(KEY) };
    expect(await decrypt(await encrypt(TOKEN, { key, owner }), { key: KEY, owner })).toBe(TOKEN);
    await expect(encrypt(TOKEN, { key: '', owner })).rejects.toThrow('answered no secret');
    await expect(encrypt(TOKEN, { key: 'short', owner })).rejects.toThrow('at least 32 characters');
  });
});
