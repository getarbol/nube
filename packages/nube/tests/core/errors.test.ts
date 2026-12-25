/** `defineErrors`: a project's own errors, with a message in English and, when it wants, its translations. */
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { t } from '../../src';
import { defineErrors } from '../../src/core/errors/errors';

afterEach(() => {
  vi.unstubAllGlobals();
});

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

  const messageRule = 'message takes a sentence for people, or { en, … } with the same one in each language.';
  it.each([
    ['message', { message: undefined }, messageRule],
    ['message', { message: ' ' }, messageRule],
    ['message', { message: { 'en-GB': 'Gone.' } }, messageRule],
    ['message', { message: { en: 'Gone.', 'en-GB': ' ' } }, messageRule],
    ['status', { status: 200 }, 'status takes the HTTP status of a failure, from 400 to 599.'],
    ['status', { status: '410' }, 'status takes the HTTP status of a failure, from 400 to 599.'],
    [
      'retryable',
      { retryable: 'yes' },
      'retryable takes true when the same request may succeed later, or false.',
    ],
    ['retryAfter', { retryAfter: -1 }, 'retryAfter takes the seconds a client waits before it tries again.'],
    ['publicData', { publicData: 'yes' }, 'publicData takes true, to answer its data over HTTP too.'],
    ['publicData', { publicData: true }, 'publicData answers what dataSchema holds, and it has none.'],
    [
      'dataSchema',
      { dataSchema: { by: { name: t.String() } } },
      'dataSchema.by is no schema. Write a TypeBox type, such as t.String(), or t.Object({ … }) around nested fields.',
    ],
  ])('refuses a wrong %s, %j, and says what it takes', (_, wrong, sentence) => {
    const stated = { NOTE_GONE: { status: 410, message: 'The note is gone.', ...wrong } };
    expect(() => defineErrors(stated as never)).toThrow(new TypeError(`NOTE_GONE: ${sentence}`));
  });

  it('refuses a field no error has, in the editor and at build', () => {
    // @ts-expect-error -- `retriable` is misspelled.
    const misspelled = () => defineErrors({ NOTE_BUSY: { status: 409, message: 'Busy.', retriable: true } });
    expect(misspelled).toThrow(
      'NOTE_BUSY does not take retriable. It takes status, message, retryable, retryAfter, dataSchema, publicData.'
    );
  });

  it('refuses a name that is no code, and one another error or the catalog has', () => {
    const gone = { status: 404, message: 'The note is gone.' };
    expect(() => defineErrors({ noteGone: gone })).toThrow(
      'noteGone: code takes capitals joined by underscores, such as NOTE_NOT_FOUND.'
    );
    expect(() => defineErrors({ NOT_FOUND: gone })).toThrow(
      'NOT_FOUND: another error has this code, a standard one or yours. Give it one of its own, such as NOTE_NOT_FOUND.'
    );
    expect(() => defineErrors({ notFound: gone } as never)).toThrow(
      'notFound is a name of the standard errors or of the catalog itself. Use another.'
    );
  });

  it('checks nothing again in a built Worker, and still closes the data of an error', () => {
    const define = () =>
      defineErrors({
        noteLocked: { status: 409, message: 'The note is locked.', dataSchema: { minutes: t.Integer() } },
      });
    vi.stubGlobal('NUBE_APPLICATION_CHECKED', true);
    const { noteLocked, status } = define();
    expect(status('noteLocked')).toBe(409);
    expect(() => noteLocked.create({ minutes: 5, by: 'Ana' } as never)).toThrow(/by must not be present/);
    vi.unstubAllGlobals();
    expect(define).toThrow(/^noteLocked: code takes capitals/);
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
