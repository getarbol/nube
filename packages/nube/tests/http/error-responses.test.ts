/**
 * The failures a caller meets before or around an operation, as a developer and a front end read them: one
 * problem+json shape with the code to branch on, whether to retry, the request id the logs carry, and a detail
 * that says what to do next, without ever echoing a server error.
 */
import { describe, expect, it } from 'vite-plus/test';

import { defineErrors, err, nube, ok, t } from '../../src';
import { registerOperation } from '../../src/core/application/builder';
import { attachmentProblem } from '../../src/core/http/binary';
import { createTestHandler } from '../../src/testing';

const ORIGIN = 'https://records.example.test';
const RECORDS_READ = 'records:records:read';
const WRITE = 'records:records:write';
const errors = defineErrors({
  RECORD_NOT_FOUND: {
    status: 404,
    message: 'The record does not exist.',
  },
});

const base = nube<Record<string, string>>({
  name: 'records',
  namespace: 'records',
  title: 'Records',
  version: '1',
  origin: ORIGIN,
  tokens: { audience: `${ORIGIN}/mcp` },
  errors,
});
const withGetRecord = registerOperation(
  base,
  'getRecord',
  {
    scope: RECORDS_READ,
    title: 'Get a record',
    description: 'Get one record.',
    effect: 'read',
    input: t.Object({ recordId: t.String({ maxLength: 8 }) }, { additionalProperties: false }),
    output: t.Object({ id: t.String() }, { additionalProperties: false }),
    errors: ['RECORD_NOT_FOUND'],
    http: { method: 'GET', path: '/v1/records/{recordId}' },
  },
  async (_context, input) => {
    if (input.recordId === 'boom') {
      throw new Error('connection string with a password');
    }
    return input.recordId === 'missing' ? err(errors.RECORD_NOT_FOUND.create()) : ok({ id: input.recordId });
  }
);
const withArchiveRecord = registerOperation(
  withGetRecord,
  'archiveRecord',
  {
    scope: WRITE,
    title: 'Archive a record',
    description: 'Archive one record.',
    effect: 'write',
    input: t.Object(
      { recordId: t.String({ maxLength: 8 }), reason: t.Optional(t.String({ maxLength: 80 })) },
      { additionalProperties: false }
    ),
    output: t.Object({ id: t.String(), archived: t.Boolean() }, { additionalProperties: false }),
    http: { method: 'POST', path: '/v1/records/{recordId}/archive' },
  },
  async (_context, input) => ok({ id: input.recordId, archived: true })
);
const app = withArchiveRecord.build();

const reader = { sub: 'user_1', client_id: 'client_web', org_id: 'org_1', scope: RECORDS_READ };
const dispatch = createTestHandler(app, {
  basePath: '/api',
  verify: async (token) => {
    if (token === 'reader') {
      return reader;
    }
    return token === 'writer' ? { ...reader, scope: WRITE } : null;
  },
});

const call = async (path: string, token?: string, method = 'GET') => {
  const response = await dispatch(
    new Request(`${ORIGIN}${path}`, { method, headers: token ? { authorization: `Bearer ${token}` } : {} }),
    {}
  );
  return { response, body: (await response.json()) as Record<string, unknown> };
};

describe('failures over HTTP', () => {
  it('answers every failure as problem+json with its request id in the body and the header', async () => {
    const { response, body } = await call('/api/v1/records/1');
    expect(response.headers.get('content-type')).toBe('application/problem+json');
    expect(body.requestId).toBe(response.headers.get('x-request-id'));
    expect(body).toMatchObject({ status: 401, code: 'UNAUTHORIZED', retryable: false });
  });

  it('tells a caller without a token to send one, and one with a refused token that it was refused', async () => {
    const missing = await call('/api/v1/records/1');
    expect(missing.body.detail).toMatch(/Authorization: Bearer/);
    expect(missing.response.headers.get('www-authenticate')).not.toMatch(/invalid_token/);
    const refused = await call('/api/v1/records/1', 'forged');
    expect(refused.body.detail).toMatch(/refused/);
    expect(refused.response.headers.get('www-authenticate')).toMatch(/^Bearer error="invalid_token"/);
  });

  it('names the scope a token lacks', async () => {
    const { response, body } = await call('/api/v1/records/1', 'writer');
    expect(response.status).toBe(403);
    expect(body.detail).toContain(RECORDS_READ);
  });

  it('answers a route with another method 405 and the methods it allows', async () => {
    const { response, body } = await call('/api/v1/records/1', 'reader', 'DELETE');
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET');
    expect(body).toMatchObject({ code: 'HTTP_METHOD_NOT_ALLOWED' });
  });

  it('answers an unknown route 404 and says no operation answers it', async () => {
    const { response, body } = await call('/api/v1/nothing', 'reader');
    expect(response.status).toBe(404);
    expect(body.detail).toMatch(/No operation answers GET \/api\/v1\/nothing/);
  });

  it("answers a domain error with the service's own type and code", async () => {
    const { response, body } = await call('/api/v1/records/missing', 'reader');
    expect(response.status).toBe(404);
    expect(body).toMatchObject({
      type: 'urn:nube:problem:records:record-not-found',
      code: 'RECORD_NOT_FOUND',
      title: 'The record does not exist.',
    });
  });

  it('lists the fields to correct for an invalid input', async () => {
    const { response, body } = await call('/api/v1/records/far-too-long', 'reader');
    expect(response.status).toBe(400);
    expect(body.errors).toEqual([expect.objectContaining({ pointer: '/recordId' })]);
    const twice = await call('/api/v1/records/1?page=1&page=2', 'reader');
    expect(twice.response.status).toBe(400);
    expect(twice.body.errors).toEqual([{ pointer: '/page', detail: 'must be sent once' }]);
  });

  it('reads a POST without a body as the empty input', async () => {
    const { response, body } = await call('/api/v1/records/1/archive', 'writer', 'POST');
    expect(response.status).toBe(200);
    expect(body).toEqual({ id: '1', archived: true });
  });

  it('refuses a body of another type or of none, and reads an empty stream as no body', async () => {
    const archive = async (text: string, type: Record<string, string>) => {
      const response = await dispatch(
        new Request(`${ORIGIN}/api/v1/records/1/archive`, {
          method: 'POST',
          headers: { authorization: 'Bearer writer', ...type },
          // Bytes, unlike text, state no content type of their own.
          body: new TextEncoder().encode(text),
        }),
        {}
      );
      const { code } = (await response.json()) as { code?: string };
      return [response.status, code];
    };
    await expect(archive('archive', { 'content-type': 'text/plain' })).resolves.toEqual([
      415,
      'UNSUPPORTED_MEDIA_TYPE',
    ]);
    await expect(archive('{}', {})).resolves.toEqual([415, 'UNSUPPORTED_MEDIA_TYPE']);
    await expect(archive('', {})).resolves.toEqual([200, undefined]);
  });

  it('never echoes an unexpected error, and points at the logs with the request id', async () => {
    const { response, body } = await call('/api/v1/records/boom', 'reader');
    expect(response.status).toBe(500);
    expect(JSON.stringify(body)).not.toMatch(/password/);
    expect(body).toMatchObject({ code: 'INTERNAL_ERROR', retryable: false });
    expect(body.detail).toMatch(/requestId/);
  });
});

describe('an output its schema refuses', () => {
  it('names the field at fault to the developer, in the error it throws', () => {
    const file = {
      body: new Uint8Array(3),
      contentType: 'text/plain',
      filename: 'receipt.txt',
      byteLength: 3,
    };
    expect(attachmentProblem(file, 10)).toBeUndefined();
    expect(attachmentProblem({ ...file, extra: 1 }, 10)).toMatch(/body, contentType, filename, byteLength/);
    expect(attachmentProblem({ ...file, byteLength: 4 }, 10)).toMatch(
      /byteLength is its body's exact length/
    );
    expect(attachmentProblem(file, 2)).toMatch(/at most 2/);
    expect(attachmentProblem({ ...file, contentType: 'text/plain; charset=utf-8' }, 10)).toMatch(
      /contentType/
    );
    expect(attachmentProblem({ ...file, filename: 'a/b' }, 10)).toMatch(/filename/);
  });
});
