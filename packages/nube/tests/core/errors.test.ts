/** `defineErrors`: a project's own errors, by their code, beside those Nube already has. */
import { afterEach, describe, expect, it, vi } from 'bun:test';

import { t } from '../../src';
import { defineErrors } from '../../src/core/errors/errors';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('defineErrors', () => {
  it('takes the status of an error alone, or its fields', () => {
    const errors = defineErrors({ NOTE_NOT_FOUND: 404, NOTE_LOCKED: { status: 409, retryable: true } });
    expect(errors.NOTE_NOT_FOUND.create()).toEqual({ code: 'NOTE_NOT_FOUND', retryable: false, data: {} });
    expect(errors.NOTE_LOCKED.create()).toEqual({ code: 'NOTE_LOCKED', retryable: true, data: {} });
    expect([errors.status('NOTE_NOT_FOUND'), errors.status('NOTE_LOCKED')]).toEqual([404, 409]);
  });

  it('has the errors that services share, which no project declares', () => {
    const errors = defineErrors({});
    expect(errors.CONNECTION_NOT_FOUND.create().code).toBe('CONNECTION_NOT_FOUND');
    expect(errors.VERSION_CONFLICT.create()).toEqual({
      code: 'VERSION_CONFLICT',
      retryable: false,
      data: {},
    });
    expect(errors.status('VERSION_CONFLICT')).toBe(409);
  });

  it('refuses a message: the code says what happened', () => {
    const worded = { NOTE_GONE: { status: 410, message: 'The note is gone.' } };
    expect(() => defineErrors(worded as never)).toThrow(
      'NOTE_GONE does not take message. It takes status, retryable, retryAfter, dataSchema.',
    );
  });

  it.each([
    ['status', { status: 200 }, 'status takes the HTTP status of a failure, such as 404 or 409.'],
    ['status', { status: '410' }, 'status takes the HTTP status of a failure, such as 404 or 409.'],
    ['status', { status: 499 }, 'status takes the HTTP status of a failure, such as 404 or 409.'],
    [
      'retryable',
      { retryable: 'yes' },
      'retryable takes true when the same request may succeed later, or false.',
    ],
    ['retryAfter', { retryAfter: -1 }, 'retryAfter takes the seconds a client waits before it tries again.'],
    [
      'a secret in its data',
      { dataSchema: { key: t.String({ secret: true }) } },
      'whoever calls receives its data, so leave out what is secret: true.',
    ],
    [
      'dataSchema',
      { dataSchema: { by: { name: t.String() } } },
      'dataSchema.by is no schema. Write a TypeBox type, such as t.String(), or t.Object({ … }) around nested fields.',
    ],
  ])('refuses a wrong %s, %j, and says what it takes', (_, wrong, sentence) => {
    const stated = { NOTE_GONE: { status: 410, ...wrong } };
    expect(() => defineErrors(stated as never)).toThrow(new TypeError(`NOTE_GONE: ${sentence}`));
  });

  it('refuses a field no error has, in the editor and at build', () => {
    // @ts-expect-error -- `retriable` is misspelled.
    const misspelled = () => defineErrors({ NOTE_BUSY: { status: 409, retriable: true } });
    expect(misspelled).toThrow(
      'NOTE_BUSY does not take retriable. It takes status, retryable, retryAfter, dataSchema.',
    );
  });

  it('takes in the editor a status of HTTP alone, and only one the compiler knows', () => {
    // @ts-expect-error -- 200 is no failure.
    expect(() => defineErrors({ NOTE_GONE: 200 })).toThrow('NOTE_GONE: status');
    const gone = { status: 410 };
    // @ts-expect-error -- the compiler reads any number there: `as const` keeps the 410.
    expect(defineErrors({ NOTE_GONE: gone }).NOTE_GONE).toBeDefined();
    expect(defineErrors({ NOTE_GONE: { ...gone, status: 410 } }).status('NOTE_GONE')).toBe(410);
  });

  it('refuses a name that is no code, and one another error or the catalog has', () => {
    const gone = 404 as const;
    expect(() => defineErrors({ noteGone: gone })).toThrow(
      'noteGone: code takes capitals joined by underscores, such as NOTE_NOT_FOUND.',
    );
    // @ts-expect-error -- a standard error has this code.
    expect(() => defineErrors({ NOT_FOUND: gone })).toThrow(
      'NOT_FOUND: another error has this code, a standard one or yours. Give it one of its own, such as NOTE_NOT_FOUND.',
    );
    expect(() => defineErrors({ notFound: gone } as never)).toThrow(
      'notFound is a name of the standard errors or of the catalog itself. Use another.',
    );
  });

  describe('an error that is Nube’s in every service', () => {
    /** What the build says of the errors that a project declares. */
    const refusal = (stated: object): string => {
      try {
        defineErrors(stated as never);
      } catch (error) {
        return (error as TypeError).message;
      }
      return 'builds';
    };

    it.each([
      ['another meaning', { status: 429, retryable: true, retryAfter: 900 }],
      ['the same meaning', { status: 429, retryable: true, retryAfter: 120 }],
    ])('is refused when a project declares it again with %s', (_, stated) => {
      expect(refusal({ LOGIN_COOLING_DOWN: stated })).toBe(
        [
          'errors.ts declares errors that Nube has, which mean the same in every service:',
          "- LOGIN_COOLING_DOWN is Nube's, 429 and retryable. Delete it here and list it in each route that answers it: errors: ['LOGIN_COOLING_DOWN']. The seconds that are really left go with the failure: errors.LOGIN_COOLING_DOWN({ retryAfter: 840 }).",
          'One that says something else has a name that says it, such as SLOT_TAKEN.',
          'The reference of standard errors covers this under "Errors of integrations".',
        ].join('\n'),
      );
    });

    it('is refused for each one at once, a conflict of versions included', () => {
      const said = refusal({
        VERSION_CONFLICT: 409,
        CREDENTIALS_REJECTED: 401,
        PORTAL_UNAVAILABLE: 503,
        NOTE_NOT_FOUND: 404,
      });
      expect(said).toContain("- VERSION_CONFLICT is Nube's, 409. Delete it here");
      expect(said).toContain("- CREDENTIALS_REJECTED is Nube's, 422. Delete it here");
      expect(said).toContain('- PORTAL_UNAVAILABLE says that another system did not answer.');
      expect(said).not.toContain('NOTE_NOT_FOUND');
    });

    it.each([
      ['PORTAL_UNAVAILABLE', 502, 'UPSTREAM_UNAVAILABLE'],
      ['PROVIDER_UNAVAILABLE', 503, 'UPSTREAM_UNAVAILABLE'],
      ['BRIDGE_UNREACHABLE', 503, 'UPSTREAM_UNAVAILABLE'],
      ['PORTAL_DOWN', 502, 'UPSTREAM_UNAVAILABLE'],
      ['LOGIN_TIMEOUT', 504, 'UPSTREAM_TIMEOUT'],
      ['PORTAL_TIMED_OUT', 503, 'UPSTREAM_TIMEOUT'],
      ['PORTAL_UNAVAILABLE', 504, 'UPSTREAM_TIMEOUT'],
    ])('takes the place of %s with %i, which is %s', (code, status, standard) => {
      expect(refusal({ [code]: { status, retryable: true } })).toContain(
        `- ${code} says that another system did not answer. Delete it here and throw errors.${standard}(), which no route lists. The log says which system it was: console.error('The portal did not answer.', error).`,
      );
    });

    it('leaves to the project a code that says something else', () => {
      const own = { SLOT_TAKEN: 409, SLOT_UNAVAILABLE: 409, PORTAL_BREAKDOWN: 502, NOTE_LOST: 503 };
      expect(refusal(own)).toBe('builds');
    });

    it('is refused in the editor too', () => {
      // @ts-expect-error -- Nube has it.
      expect(() => defineErrors({ SESSION_EXPIRED: 503 })).toThrow("SESSION_EXPIRED is Nube's");
      // @ts-expect-error -- it says that another system did not answer.
      expect(() => defineErrors({ PORTAL_UNAVAILABLE: 503 })).toThrow('UPSTREAM_UNAVAILABLE()');
      const stated = { status: 504, retryable: true } as const;
      // @ts-expect-error -- the same, with its fields.
      expect(() => defineErrors({ PORTAL_TIMEOUT: stated })).toThrow('UPSTREAM_TIMEOUT()');
    });
  });

  it('checks nothing again in a built Worker, and still closes the data of an error', () => {
    const define = () =>
      defineErrors({
        noteLocked: { status: 409, dataSchema: { minutes: t.Integer() } },
      });
    vi.stubGlobal('NUBE_APPLICATION_CHECKED', true);
    const { noteLocked, status } = define();
    expect(status('noteLocked')).toBe(409);
    expect(() => noteLocked.create({ minutes: 5, by: 'Ana' } as never)).toThrow(/by must not be present/v);
    vi.unstubAllGlobals();
    expect(define).toThrow(/^noteLocked: code takes capitals/v);
  });

  it('takes the fields of its data as a route takes those of its output, and admits no other', () => {
    const errors = defineErrors({
      NOTE_LOCKED: {
        status: 409,
        dataSchema: { minutes: t.Integer(), by: t.Optional(t.Object({ name: t.String() })) },
      },
      NOTE_BUSY: {
        status: 409,
        dataSchema: t.Object({ minutes: t.Integer() }),
      },
    });
    expect(errors.NOTE_LOCKED.create({ minutes: 5, by: { name: 'Ana' } }).data).toEqual({
      minutes: 5,
      by: { name: 'Ana' },
    });
    // @ts-expect-error -- `minutes` is a number.
    expect(() => errors.NOTE_LOCKED.create({ minutes: 'five' })).toThrow(/minutes must be integer/v);
    const person = { name: 'Ana', email: 'ana@example.test' };
    expect(() => errors.NOTE_LOCKED.create({ minutes: 5, by: person })).toThrow(
      'NOTE_LOCKED was given data its dataSchema does not declare: /by/email must not be present.',
    );
    expect(() => errors.NOTE_BUSY.create({ minutes: 5, ...person })).toThrow(/name must not be present/v);
    const list = { status: 409, dataSchema: t.Array(t.String()) };
    expect(() => defineErrors({ NOTE_BUSY: list as never })).toThrow(
      'NOTE_BUSY: dataSchema is an object that admits the fields it declares alone, such as { minutes: t.Integer() }.',
    );
  });

  it('says which field of its data an error was given wrong, and which answer it does not define', () => {
    const errors = defineErrors({
      NOTE_LOCKED: {
        status: 409,
        dataSchema: t.Object({ minutes: t.Integer() }, { additionalProperties: false }),
      },
    });
    const locked = errors.NOTE_LOCKED.create({ minutes: 5 });
    expect(errors.validate(locked)).toBe(locked);
    expect(() => errors.NOTE_LOCKED.create({ minutes: 'five' } as never)).toThrow(
      'NOTE_LOCKED was given data its dataSchema does not declare: /minutes must be integer.',
    );
    expect(() => errors.validate({ ...locked, retryable: true })).toThrow(
      'NOTE_LOCKED is not as errors.ts defines it: /retryable must be false.',
    );
    expect(() => errors.validate({ ...locked, code: 'NOTE_GONE' })).toThrow(
      'errors.ts defines no NOTE_GONE, which a call answered.',
    );
    expect(() => errors.validate('The note is locked.')).toThrow(
      'errors.ts defines no failure without a code, which a call answered.',
    );
  });
});
