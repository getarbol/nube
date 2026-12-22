/** `defineErrors`: a project's own errors, with a message in English and, when it wants, its translations. */
import { describe, expect, it } from 'vite-plus/test';

import { defineErrors } from '../../src/core/errors/errors';

describe('defineErrors', () => {
  it('takes a plain English message', () => {
    const errors = defineErrors({ NOTE_NOT_FOUND: { status: 404, message: 'The note does not exist.' } });
    expect(errors.NOTE_NOT_FOUND.create()).toMatchObject({
      code: 'NOTE_NOT_FOUND',
      message: 'The note does not exist.',
      retryable: false,
    });
    expect(errors.definitions.NOTE_NOT_FOUND?.messages).toEqual({ en: 'The note does not exist.' });
  });

  it('keeps translations beside the English message the API answers with', () => {
    const errors = defineErrors({
      NOTE_LOCKED: {
        status: 409,
        message: { en: 'The note is locked.', 'en-GB': 'The note is locked, please wait.' },
      },
    });
    expect(errors.NOTE_LOCKED.create().message).toBe('The note is locked.');
    expect(errors.definitions.NOTE_LOCKED?.messages).toEqual({
      en: 'The note is locked.',
      'en-GB': 'The note is locked, please wait.',
    });
  });

  it('refuses a lowercase code, a missing English message or an empty translation', () => {
    expect(() => defineErrors({ noteMissing: { status: 404, message: 'Missing.' } })).toThrow(TypeError);
    expect(() =>
      defineErrors({ NOTE_GONE: { status: 410, message: { 'en-GB': 'Gone.' } as never } })
    ).toThrow(TypeError);
    expect(() =>
      defineErrors({ NOTE_GONE: { status: 410, message: { en: 'Gone.', 'en-GB': ' ' } } })
    ).toThrow(TypeError);
  });

  it('refuses to replace a standard error', () => {
    expect(() => defineErrors({ notFound: { status: 404, message: 'Mine.' } } as never)).toThrow(TypeError);
  });
});
