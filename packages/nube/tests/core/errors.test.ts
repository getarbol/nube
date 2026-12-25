/** `defineErrors`: a project's own errors, with a message in English and, when it wants, its translations. */
import { describe, expect, it } from 'vite-plus/test';

import { t } from '../../src';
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

  it('takes the fields of its data as a route takes those of its output, and admits no other', () => {
    const errors = defineErrors({
      NOTE_LOCKED: {
        status: 409,
        message: 'The note is locked.',
        dataSchema: { minutes: t.Integer(), by: t.Optional(t.Object({ name: t.String() })) },
      },
      NOTE_BUSY: {
        status: 409,
        message: 'Somebody edits the note.',
        dataSchema: t.Object({ minutes: t.Integer() }),
      },
    });
    expect(errors.NOTE_LOCKED.create({ minutes: 5, by: { name: 'Ana' } }).data).toEqual({
      minutes: 5,
      by: { name: 'Ana' },
    });
    // @ts-expect-error -- `minutes` is a number.
    expect(() => errors.NOTE_LOCKED.create({ minutes: 'five' })).toThrow(/minutes must be integer/);
    const person = { name: 'Ana', email: 'ana@example.test' };
    expect(() => errors.NOTE_LOCKED.create({ minutes: 5, by: person })).toThrow(
      'NOTE_LOCKED was given data its dataSchema does not declare: /by/email must not be present.'
    );
    expect(() => errors.NOTE_BUSY.create({ minutes: 5, ...person })).toThrow(/name must not be present/);
    const list = { status: 409, message: 'Busy.', dataSchema: t.Array(t.String()) };
    expect(() => defineErrors({ NOTE_BUSY: list as never })).toThrow(
      'NOTE_BUSY: dataSchema is an object that admits the fields it declares alone, such as { minutes: t.Integer() }.'
    );
  });

  it('says which field of its data an error was given wrong, and which answer it does not define', () => {
    const errors = defineErrors({
      NOTE_LOCKED: {
        status: 409,
        message: 'The note is locked.',
        dataSchema: t.Object({ minutes: t.Integer() }, { additionalProperties: false }),
      },
    });
    const locked = errors.NOTE_LOCKED.create({ minutes: 5 });
    expect(errors.validate(locked)).toBe(locked);
    expect(() => errors.NOTE_LOCKED.create({ minutes: 'five' } as never)).toThrow(
      'NOTE_LOCKED was given data its dataSchema does not declare: /minutes must be integer.'
    );
    expect(() => errors.validate({ ...locked, retryable: true })).toThrow(
      'NOTE_LOCKED is not as errors.ts defines it: /retryable must be equal to constant.'
    );
    expect(() => errors.validate({ ...locked, code: 'NOTE_GONE' })).toThrow(
      'errors.ts defines no NOTE_GONE, which a call answered.'
    );
    expect(() => errors.validate('The note is locked.')).toThrow(
      'errors.ts defines no failure without a code, which a call answered.'
    );
  });
});
