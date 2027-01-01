import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

import type { RouteContext } from '../../src';
/**
 * Standard Webhooks: what the specification's package signs is admitted, and anything else is refused with a
 * closed reason and nothing else, by the verifier alone and by a POST page.
 */
import { nowMs } from '../../src/core/internal/clock';
import { t } from '../../src/schemas';
import {
  MAX_SIGNATURES,
  signStandardWebhook,
  verifyHmacSignature,
  verifyStandardWebhook,
  verifyTimestampedSignature,
  webhook,
} from '../../src/webhook';
import { known } from '../ids';

const BODY = `{"event":"note.created","id":"${known.note(1)}"}`;
const NOW = 1_800_000_000_000;
const now = () => NOW;

/** A signing secret in the specification's spelling. */
const createSecret = (key: string) => `whsec_${new TextEncoder().encode(key).toBase64()}`;
const reason = (verification: { ok: boolean; error?: { data: { reason: string } } }) =>
  verification.ok ? 'ok' : verification.error?.data.reason;

describe('verifyStandardWebhook', () => {
  const secret = createSecret('standard-webhooks-secret');
  const delivery = () => new Headers(signStandardWebhook({ id: 'msg_1', now, payload: BODY, secret }));
  // The package checks the timestamp against the clock, so the clock is the delivery's.
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date', 'Temporal'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('admits what signStandardWebhook signed, and answers its id and timestamp', async () => {
    const verification = await verifyStandardWebhook({ body: BODY, headers: delivery(), secret });
    expect(verification).toEqual({ ok: true, value: { id: 'msg_1', timestamp: NOW / 1000 } });
  });

  it('admits the secret without its prefix and the svix spelling of the headers', async () => {
    const headers = new Headers(
      [...delivery()].map(([name, value]) => [name.replace('webhook-', 'svix-'), value] as [string, string]),
    );
    expect((await verifyStandardWebhook({ body: BODY, headers, secret: secret.slice(6) })).ok).toBe(true);
  });

  it('refuses another body, another id, another secret and an old delivery', async () => {
    const other = createSecret('another-secret');
    expect(reason(await verifyStandardWebhook({ body: `${BODY} `, headers: delivery(), secret }))).toBe(
      'mismatch',
    );
    const renamed = delivery();
    renamed.set('webhook-id', 'msg_2');
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: renamed, secret }))).toBe('mismatch');
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: delivery(), secret: other }))).toBe(
      'mismatch',
    );
    const headers = delivery();
    vi.setSystemTime(NOW + 301_000);
    expect(reason(await verifyStandardWebhook({ body: BODY, headers, secret }))).toBe('expired');
  });

  it('refuses a delivery without its headers, or with ones it cannot read', async () => {
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: new Headers(), secret }))).toBe(
      'missing',
    );
    const unsigned = delivery();
    unsigned.set('webhook-signature', 'v2,AAAA');
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: unsigned, secret }))).toBe('malformed');
    const dotted = delivery();
    dotted.set('webhook-id', 'msg.1');
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: dotted, secret }))).toBe('malformed');
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: delivery(), secret: 'whsec_!!' }))).toBe(
      'malformed',
    );
  });

  it('refuses more signatures than a rotation sends, before computing any', async () => {
    const headers = delivery();
    const signature = headers.get('webhook-signature') ?? '';
    headers.set('webhook-signature', Array.from({ length: MAX_SIGNATURES }, () => signature).join(' '));
    expect((await verifyStandardWebhook({ body: BODY, headers, secret })).ok).toBe(true);
    headers.set('webhook-signature', Array.from({ length: MAX_SIGNATURES + 1 }, () => signature).join(' '));
    expect(reason(await verifyStandardWebhook({ body: BODY, headers, secret }))).toBe('malformed');
  });

  it('never echoes what it was given', async () => {
    const headers = delivery();
    const refused = JSON.stringify(await verifyStandardWebhook({ body: 'tampered', headers, secret }));
    expect(refused).toContain('mismatch');
    for (const given of ['tampered', secret, headers.get('webhook-signature') ?? '']) {
      expect(refused).not.toContain(given);
    }
  });

  it('refuses a delivery from the future beyond five minutes', async () => {
    const headers = delivery();
    vi.setSystemTime(NOW - 301_000);
    expect(reason(await verifyStandardWebhook({ body: BODY, headers, secret }))).toBe('expired');
  });

  it('throws for a missing secret, or only its prefix: the deployment is wrong, not the sender', async () => {
    await expect(
      verifyStandardWebhook({ body: BODY, headers: delivery(), secret: 'whsec_' }),
    ).rejects.toThrow(TypeError);
    await expect(
      verifyStandardWebhook({ body: BODY, headers: delivery(), secret: undefined as never }),
    ).rejects.toThrow(TypeError);
  });
});

/** The HMAC-SHA256 of a text, in hexadecimal. */
const signHmac = async (secret: string, text: string): Promise<string> => {
  const algorithm = { name: 'HMAC', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), algorithm, false, [
    'sign',
  ]);
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return new Uint8Array(digest).toHex();
};

describe('senders with a signature of their own', () => {
  const body = new TextEncoder().encode(BODY);
  const secret = 'a-shared-secret';

  it('checks an HMAC of the body, alone or after its algorithm', async () => {
    const signature = await signHmac(secret, BODY);
    expect(await verifyHmacSignature({ body, secret, signature })).toBe(true);
    expect(await verifyHmacSignature({ body, secret, signature: `sha256=${signature}` })).toBe(true);
    expect(await verifyHmacSignature({ body, secret: 'another', signature })).toBe(false);
    expect(await verifyHmacSignature({ body, secret, signature: 'zz' })).toBe(false);
    expect(await verifyHmacSignature({ body, secret, signature: null })).toBe(false);
    await expect(verifyHmacSignature({ body, secret: '', signature })).rejects.toThrow(TypeError);
  });

  it('checks a signature of a timestamp and the body, while it is fresh', async () => {
    const at = Math.floor(nowMs() / 1000);
    const signature = `t=${at},v1=${await signHmac('the-old-secret', `${at}.${BODY}`)},v1=${await signHmac(secret, `${at}.${BODY}`)}`;
    const signedNow = { body, label: 'v1', secret, signature };
    expect(await verifyTimestampedSignature(signedNow)).toBe(true);
    expect(await verifyTimestampedSignature({ ...signedNow, label: 'v0' })).toBe(false);
    expect(await verifyTimestampedSignature({ ...signedNow, signature: null })).toBe(false);
    const late = at - 400;
    const old = { ...signedNow, signature: `t=${late},v1=${await signHmac(secret, `${late}.${BODY}`)}` };
    expect(await verifyTimestampedSignature(old)).toBe(false);
    expect(await verifyTimestampedSignature({ ...old, toleranceSeconds: 600 })).toBe(true);
  });
});

describe('webhook POST pages', () => {
  const payload = '{"note":"✓"}\n';
  const env = { secret: createSecret('the-current-secret') };
  const context = { requestId: 'request_1' } as RouteContext;
  const lines: string[] = [];
  beforeEach(() => {
    lines.length = 0;
    vi.spyOn(console, 'warn').mockImplementation((line: string) => {
      lines.push(line);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  /** The reasons the log gives, one for each delivery refused. */
  const reasons = () => lines.map((line) => (JSON.parse(line) as { reason: string }).reason);
  const signed = (id = 'delivery_1') => signStandardWebhook({ id, payload, secret: env.secret });
  const request = (headers: HeadersInit, body: BodyInit = payload) =>
    new Request('https://notes.example.test/hook', { method: 'POST', headers, body });

  it('authenticates the original bytes with a rotated secret before parsing JSON', async () => {
    const onDelivery = vi.fn(({ event }: { event: unknown }) => Response.json(event));
    const receive = webhook<typeof env>({
      secret: ({ secret }) => Promise.resolve([createSecret('the-old-secret'), secret]),
      handle: onDelivery,
    });
    const readStatus = async (sent: Request) => (await receive(sent, env, context)).status;
    expect(await readStatus(request({}))).toBe(401);
    expect(await readStatus(request(signed(), payload.trim()))).toBe(401);
    expect(await readStatus(request(signed(), '{'))).toBe(401);
    expect(await readStatus(request({ ...signed(), 'webhook-id': 'delivery_2' }))).toBe(401);
    expect(onDelivery).not.toHaveBeenCalled();
    expect(JSON.parse(lines[0] ?? '')).toEqual({
      event: 'nube.webhook.rejected',
      requestId: 'request_1',
      reason: 'missing',
    });
    expect(reasons()).toEqual(['missing', 'mismatch', 'mismatch', 'mismatch']);
    const answer = await receive(request(signed()), env, context);
    expect(await answer.json()).toEqual({ note: '✓' });
    expect(onDelivery).toHaveBeenCalledTimes(1);
  });

  it('hands over the signed id and bytes, and bounds bodies before verification', async () => {
    const receive = webhook<typeof env>({
      secret: ({ secret }) => secret,
      maxBytes: 64,
      handle: ({ body, id }) => Response.json({ id, text: new TextDecoder().decode(body) }),
    });
    const answer = await receive(request(signed()), env, context);
    expect(await answer.json()).toEqual({ id: 'delivery_1', text: payload });
    expect((await receive(request(signed(), 'a'.repeat(65)), env, context)).status).toBe(413);
    expect((await receive(new Request('https://notes.example.test/hook'), env, context)).status).toBe(405);
    expect(reasons()).toEqual(['too_large']);
  });

  it('checks a sender of another scheme and the event it says, dropping what the event does not name', async () => {
    const receive = webhook({
      event: t.Object({ note: t.String() }),
      verify: ({ body, headers }) =>
        verifyHmacSignature({ body, secret: 'shared', signature: headers.get('x-signature') }),
      handle: ({ event }) => Response.json({ event }),
    });
    const send = async (text: string) =>
      await receive(request({ 'x-signature': await signHmac('shared', text) }, text), undefined, context);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await (await send('{"note":"a","extra":1}')).json()).toEqual({ event: { note: 'a' } });
    expect((await send('{"note":1}')).status).toBe(400);
    expect((await send('not JSON')).status).toBe(400);
    expect((await receive(request({ 'x-signature': '00' }), undefined, context)).status).toBe(401);
    expect(reasons()).toEqual(['event', 'event', 'mismatch']);
    // The sender is who it says, so an event refused is the project's to correct: its log says what.
    expect(errors.mock.calls.map(([error]) => String(error))).toEqual([
      'ProjectError: A webhook was sent what its event does not declare: /note must be string.',
      'ProjectError: A webhook was sent what its event does not declare: the whole value must be object.',
    ]);
  });

  it('throws without a signing secret: the deployment is wrong, not the sender', async () => {
    const receive = webhook<typeof env>({ secret: () => [], handle: () => new Response(null) });
    await expect(receive(request(signed()), env, context)).rejects.toThrow(
      'A webhook answered no signing secret: check the binding that holds it.',
    );
  });
});
