/**
 * RFC 9457 problems: the `type` that names a failure across locales, and the fields to correct, the only failure
 * data that crosses the HTTP boundary beside the features an organization lacks.
 */
import { describe, expect, it } from 'vite-plus/test';

import { problem, problemType } from '../../src/core/http/problems';

describe('problemType', () => {
  it("names a service's own error under its namespace", () => {
    expect(problemType('notebook', 'NOTE_NOT_FOUND')).toBe('urn:nube:problem:notebook:note-not-found');
  });

  it('names a standard error under nube, whichever service answers it', () => {
    expect(problemType('notebook', 'INVALID_INPUT')).toBe('urn:nube:problem:nube:invalid-input');
    expect(problemType('billing', 'RATE_LIMITED')).toBe('urn:nube:problem:nube:rate-limited');
  });

  it('is a URI, as the problem schema requires', () => {
    expect(new URL(problemType('notebook', 'NOTE_NOT_FOUND')).protocol).toBe('urn:');
  });

  it('never takes a property of Object for a standard error', () => {
    expect(problemType('notebook', 'constructor')).toBe('urn:nube:problem:notebook:constructor');
  });
});

const REQUEST = { requestId: '0190f1a2-7b3c-7d4e-8f5a-6b7c8d9e0f1a', retryable: false };

describe('problem', () => {
  it('carries the type, status, title, code, retryability and request id, and no failure data', () => {
    const body = problem(
      'notebook',
      404,
      {
        code: 'NOTE_NOT_FOUND',
        message: 'The note was not found.',
        retryable: false,
        data: { noteId: 'note_1', internal: 'never sent' },
      },
      REQUEST
    );
    expect(body).toEqual({
      type: 'urn:nube:problem:notebook:note-not-found',
      status: 404,
      title: 'The note was not found.',
      code: 'NOTE_NOT_FOUND',
      retryable: false,
      requestId: REQUEST.requestId,
    });
  });

  it('tells a developer what to do next about a standard error, unless the answer names the cause', () => {
    const internal = { code: 'INTERNAL_ERROR', message: 'Failed.', retryable: false, data: {} };
    expect(problem('notebook', 500, internal, REQUEST).detail).toMatch(/requestId/);
    const named = problem('notebook', 500, internal, { ...REQUEST, detail: 'The cause.' });
    expect(named.detail).toBe('The cause.');
  });

  it('lists the corrections of an invalid input by pointer', () => {
    const body = problem(
      'notebook',
      400,
      {
        code: 'INVALID_INPUT',
        message: 'The data does not match the requested format.',
        retryable: false,
        data: {
          issues: [
            { path: '/title', message: 'Expected a string.', code: 'type' },
            { path: '/tags/0', message: 'Too long.' },
          ],
        },
      },
      { ...REQUEST, correctsFields: true }
    );
    expect(body).toMatchObject({
      code: 'INVALID_INPUT',
      errors: [
        { pointer: '/title', detail: 'Expected a string.', code: 'type' },
        { pointer: '/tags/0', detail: 'Too long.' },
      ],
    });
  });

  it('sends to the fields it lists only when it lists some', () => {
    const invalid = { code: 'INVALID_INPUT', message: 'Invalid.', retryable: false, data: {} };
    const listed = { ...invalid, data: { issues: [{ path: '/title', message: 'Too long.' }] } };
    const context = { ...REQUEST, correctsFields: true };
    expect(problem('notebook', 400, listed, context).detail).toMatch(/`errors` lists/);
    expect(problem('notebook', 400, invalid, context).detail).not.toMatch(/`errors`/);
  });

  it('sends no corrections for another failure that happens to carry issues', () => {
    const body = problem(
      'notebook',
      409,
      {
        code: 'NOTE_CONFLICT',
        message: 'The note changed.',
        retryable: false,
        data: { issues: [{ path: '/title', message: 'Stale.' }] },
      },
      REQUEST
    );
    expect(body).not.toHaveProperty('errors');
  });
});
