/**
 * Standard Webhooks: what the specification's package signs is admitted, and anything else is refused with a closed
 * reason and nothing else, by the verifier alone and by a POST page.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { MAX_SIGNATURES, signStandardWebhook, verifyStandardWebhook, webhook } from '../../src/webhook';

const BODY = '{"event":"note.created","id":"note_1"}';
const NOW = 1_800_000_000_000;
const now = () => NOW;

/** A signing secret in the specification's spelling. */
const secretOf = (key: string) => `whsec_${btoa(key)}`;
const reason = (verification: { ok: boolean; error?: { data: { reason: string } } }) =>
  verification.ok ? 'ok' : verification.error?.data.reason;

describe('verifyStandardWebhook', () => {
  const secret = secretOf('standard-webhooks-secret');
  const delivery = () => new Headers(signStandardWebhook({ id: 'msg_1', now, payload: BODY, secret }));
  // The package checks the timestamp against the clock, so the clock is the delivery's.
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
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
      [...delivery()].map(([name, value]) => [name.replace('webhook-', 'svix-'), value] as [string, string])
    );
    expect((await verifyStandardWebhook({ body: BODY, headers, secret: secret.slice(6) })).ok).toBe(true);
  });

  it('refuses another body, another id, another secret and an old delivery', async () => {
    const other = secretOf('another-secret');
    expect(reason(await verifyStandardWebhook({ body: `${BODY} `, headers: delivery(), secret }))).toBe(
      'mismatch'
    );
    const renamed = delivery();
    renamed.set('webhook-id', 'msg_2');
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: renamed, secret }))).toBe('mismatch');
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: delivery(), secret: other }))).toBe(
      'mismatch'
    );
    const headers = delivery();
    vi.setSystemTime(NOW + 301_000);
    expect(reason(await verifyStandardWebhook({ body: BODY, headers, secret }))).toBe('expired');
  });

  it('refuses a delivery without its headers, or with ones it cannot read', async () => {
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: new Headers(), secret }))).toBe(
      'missing'
    );
    const unsigned = delivery();
    unsigned.set('webhook-signature', 'v2,AAAA');
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: unsigned, secret }))).toBe('malformed');
    const dotted = delivery();
    dotted.set('webhook-id', 'msg.1');
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: dotted, secret }))).toBe('malformed');
    expect(reason(await verifyStandardWebhook({ body: BODY, headers: delivery(), secret: 'whsec_!!' }))).toBe(
      'malformed'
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
      verifyStandardWebhook({ body: BODY, headers: delivery(), secret: 'whsec_' })
    ).rejects.toThrow(TypeError);
    await expect(
      verifyStandardWebhook({ body: BODY, headers: delivery(), secret: undefined as never })
    ).rejects.toThrow(TypeError);
  });
});

describe('webhook POST pages', () => {
  const payload = '{"note":"✓"}\n';
  const env = { secret: secretOf('the-current-secret') };
  const signed = (id = 'delivery_1') => signStandardWebhook({ id, payload, secret: env.secret });
  const request = (headers: HeadersInit, body: BodyInit = payload) =>
    new Request('https://notes.example.test/hook', { method: 'POST', headers, body });

  it('authenticates the original bytes with a rotated secret before parsing JSON', async () => {
    const onDelivery = vi.fn(({ json }: { json: () => unknown }) => Response.json(json()));
    const receive = webhook<typeof env>({
      secret: ({ secret }) => [secretOf('the-old-secret'), secret],
      handle: onDelivery,
    });
    expect((await receive(request({}), env)).status).toBe(401);
    expect((await receive(request(signed(), payload.trim()), env)).status).toBe(401);
    expect((await receive(request(signed(), '{'), env)).status).toBe(401);
    expect((await receive(request({ ...signed(), 'webhook-id': 'delivery_2' }), env)).status).toBe(401);
    expect(onDelivery).not.toHaveBeenCalled();
    const answer = await receive(request(signed()), env);
    expect(await answer.json()).toEqual({ note: '✓' });
    expect(onDelivery).toHaveBeenCalledTimes(1);
  });

  it('hands over the signed id and timestamp, and bounds bodies before verification', async () => {
    const receive = webhook<typeof env>({
      secret: ({ secret }) => secret,
      maxBytes: 64,
      handle: ({ id, text, timestamp }) => Response.json({ id, text, timestamp }),
    });
    const headers = signed();
    const answer = await receive(request(headers), env);
    expect(await answer.json()).toEqual({
      id: 'delivery_1',
      text: payload,
      timestamp: Number(headers['webhook-timestamp']),
    });
    expect((await receive(request(headers, 'a'.repeat(65)), env)).status).toBe(413);
    expect((await receive(new Request('https://notes.example.test/hook'), env)).status).toBe(405);
  });

  it('throws without a signing secret: the deployment is wrong, not the sender', async () => {
    const receive = webhook<typeof env>({ secret: () => [], handle: () => new Response(null) });
    await expect(receive(request(signed()), env)).rejects.toThrow('Configure a webhook signing secret.');
  });
});
