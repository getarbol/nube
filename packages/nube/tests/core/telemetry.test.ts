/**
 * Telemetry on Cloudflare's own tools: an unexpected error reaches Workers Logs and Issues as an error with
 * its class and stack, without a message that may hold data, and a `nube.unexpected` line says which request
 * it was. A mistake of the project says what to correct, in names of code alone. The Worker's observability
 * settings, not Nube, decide whether either is kept; durable work keeps a correlation with the request that
 * started it.
 */
import { afterEach, describe, expect, it, vi } from 'bun:test';

import { describeError, durableCorrelation, reportUnexpected, t } from '../../src';
import { ProjectError } from '../../src/core/internal/checks';
import { logAdmission, observeThrough } from '../../src/core/observability/telemetry';
import type { NativeRuntime } from '../../src/core/observability/telemetry';
import { refuseMismatch } from '../../src/core/schemas/issues';
import { checkSchema } from '../../src/schemas';
import { known } from '../ids';
import { v8Error } from '../v8-error';

const REQUEST_ID = '0b6c1f9e-3d2a-4c8b-9f1e-2a7d5c4b3e10';
const TRACE_PARENT = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01';

/** What a project's class sets after `super()`, whose stack still opens with its parent's name. */
class CarrierError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CarrierError';
  }
}

/** The JSON lines `console.warn` received and the errors `console.error` did. */
const logged = () => {
  const lines: Record<string, unknown>[] = [];
  const errors: Error[] = [];
  vi.spyOn(console, 'warn').mockImplementation((line: string) => {
    lines.push(JSON.parse(line) as Record<string, unknown>);
  });
  vi.spyOn(console, 'error').mockImplementation((thrown: Error) => {
    errors.push(thrown);
  });
  return { lines, errors };
};
/** A runtime that keeps the errors its active span records. */
const runtime = (development = false) => {
  const recorded: Error[] = [];
  const observed: NativeRuntime = {
    development,
    enterSpan: (_name, work) => work(),
    annotateSpan: () => {},
    recordException: (error) => {
      recorded.push(error);
    },
  };
  return { recorded, observed };
};

afterEach(() => {
  vi.restoreAllMocks();
  observeThrough(undefined);
});

describe('describeError', () => {
  it('keeps built-in and known names, never the message', () => {
    expect(describeError(new TypeError(`${known.note(42)} is private`)).name).toBe('TypeError');
    expect(describeError(new Error('secret')).name).toBe('Error');
    // An error class is code, unlike a name set to something else.
    expect(describeError(new CarrierError('token abc')).name).toBe('CarrierError');
    const renamed = Object.assign(new Error('refused'), { name: known.note(42) });
    expect(describeError(renamed).name).toBe('UnknownError');
    expect(describeError(renamed, [known.note(42)]).name).toBe(known.note(42));
    expect(describeError('thrown text')).toEqual({ name: 'NonError' });
    expect(JSON.stringify(describeError(new RangeError(known.note(42))))).not.toContain(known.note(42));
  });

  it('names up to three causes and counts the issues of a schema refusal', () => {
    const refusal = Object.assign(new Error('refused'), { issues: [{}, {}] });
    const error = new TypeError('outer', { cause: new RangeError('inner', { cause: refusal }) });
    const described = describeError(error);
    expect(described.causes).toEqual(['RangeError', 'Error']);
    expect(describeError(new Error('wrapped', { cause: refusal })).issueCount).toBe(2);
  });

  it('says the code and the status of the nearest error that has one, and never a text in their place', () => {
    const refused = Object.assign(new Error('Key (name)=(Ana) already exists.'), { code: '23505' });
    expect(describeError(new Error('Failed query', { cause: refused }))).toMatchObject({
      causes: ['Error'],
      code: '23505',
    });
    const limited = Object.assign(new Error('slow down, Ana'), { code: 'rate limit of Ana', status: 429 });
    const described = describeError(limited);
    expect(described).toMatchObject({ status: 429 });
    expect(described).not.toHaveProperty('code');
    expect(JSON.stringify(described)).not.toContain('Ana');
  });

  it('names the declared fields a stored record breaks, and no key that may be data', () => {
    const Stored = t.Object({ title: t.String(), readers: t.Record(t.String(), t.Boolean()) });
    const { error } = checkSchema(Stored, { title: 7, readers: { 'ana@example.test': 'yes' } });
    expect(describeError(error).fields).toEqual(['/title', '/readers/*']);
    expect(describeError(new Error('unread', { cause: error })).fields).toEqual(['/title', '/readers/*']);
  });
});

describe('reportUnexpected', () => {
  it('logs one error Issues can group, and the line that names its request', () => {
    const { lines, errors } = logged();
    const { recorded, observed } = runtime();
    observeThrough(observed);
    reportUnexpected(
      new CarrierError('parcel of ana@example.test\n    at secret:1:1'),
      'operation',
      REQUEST_ID,
    );
    const [error] = errors;
    expect(error).toBeInstanceOf(Error);
    expect(`${error}`).toBe(
      'CarrierError: Unexpected in operation. Its message is withheld, since it may hold data.',
    );
    // The same frames as the one thrown, so a source map points at the line that threw it.
    expect(error?.stack).toMatch(/\n {4}at .*telemetry\.test\.ts:\d+:\d+/v);
    expect(`${error?.stack}`).not.toMatch(/ana@example|secret/v);
    expect(recorded).toEqual<unknown>([error]);
    expect(lines).toEqual([
      expect.objectContaining({
        event: 'nube.unexpected',
        surface: 'operation',
        requestId: REQUEST_ID,
        name: 'CarrierError',
      }),
    ]);
    expect(lines[0]?.locations).not.toHaveLength(0);
  });

  it("keeps the engine's message when it names only code", () => {
    const { errors } = logged();
    for (const expression of [
      'const note = undefined; note.owner',
      "JSON.parse('ana@example.test')",
      'new Date(NaN).toISOString()',
    ]) {
      reportUnexpected(v8Error(expression), 'queue');
    }
    expect(errors.map(({ message }) => message)).toEqual([
      "Cannot read properties of undefined (reading 'owner')",
      'Unexpected in queue. Its message is withheld, since it may hold data.',
      'Invalid time value',
    ]);
  });

  it('keeps the message of a mistake of the project, which names only code', () => {
    const { lines, errors } = logged();
    reportUnexpected(new ProjectError('Usage feature sms is not one meter.ts lists in features.'));
    expect(`${errors[0]}`).toBe('ProjectError: Usage feature sms is not one meter.ts lists in features.');
    expect(lines[0]).toMatchObject({ event: 'nube.unexpected', name: 'ProjectError' });
  });

  it('shows the error whole under vp dev, and survives what is no error', () => {
    const { errors } = logged();
    observeThrough(runtime(true).observed);
    const thrown = new RangeError('parcel of ana@example.test');
    reportUnexpected(thrown);
    expect(errors).toEqual([thrown]);
    expect(() => {
      reportUnexpected('text');
      reportUnexpected(undefined);
    }).not.toThrow();
  });
});

describe('refuseMismatch', () => {
  const strict = { additionalProperties: false };
  const LabReport = t.Object(
    {
      results: t.Array(t.Object({ value: t.Integer() }, strict)),
      signedBy: t.Record(t.String(), t.Boolean()),
      code: t.Refine(
        t.String(),
        (code) => code.startsWith('LAB-'),
        (code) => `${String(code)} is no code`,
      ),
    },
    strict,
  );
  const report = { results: [{ value: 1 }], signedBy: {}, code: 'LAB-1' };
  /** What the person who wrote the code reads, and what a deployed Worker logs. */
  const catchMistake = (value: unknown) => {
    try {
      refuseMismatch('It answered', LabReport, value);
    } catch (error) {
      return error instanceof ProjectError ? [error.message, error.logged] : [String(error)];
    }
    return [];
  };

  it('says which field to correct, and logs no key, index or text of the data', () => {
    expect(catchMistake(report)).toEqual([]);
    expect(catchMistake({ ...report, results: [{ value: 1 }, { value: 'ana' }] })).toEqual([
      'It answered: /results/1/value must be integer.',
      'It answered: /results/*/value must be integer.',
    ]);
    expect(catchMistake({ ...report, signedBy: { 'ana@example.test': 'yes' } })).toEqual([
      'It answered: /signedBy/ana@example.test must be boolean.',
      'It answered: /signedBy/* must be boolean.',
    ]);
    expect(catchMistake({ ...report, code: 'ana' })).toEqual([
      'It answered: /code ana is no code.',
      'It answered: /code breaks a rule of its own.',
    ]);
    expect(catchMistake('ana')).toEqual(
      Array.from({ length: 2 }, () => 'It answered: the whole value must be object.'),
    );
  });

  it('names a missing field, and one the schema does not declare', () => {
    const missing = 'It answered: /code must be present.';
    expect(catchMistake({ results: [], signedBy: {} })).toEqual([missing, missing]);
    expect(catchMistake({ ...report, owner: 'ana' })).toEqual([
      'It answered: /owner must not be present.',
      'It answered: /* must not be present.',
    ]);
  });
});

describe('logAdmission', () => {
  it('writes the refusal with its code and timing, never a caller', () => {
    const { lines } = logged();
    const refusal = { operation: 'getNote', requestId: REQUEST_ID, surface: 'http' as const, started: 0 };
    logAdmission({ name: 'notes' }, { ...refusal, errorCode: 'FORBIDDEN' });
    expect(lines[0]).toMatchObject({
      event: 'nube.admission.rejected',
      service: 'notes',
      operation: 'getNote',
      errorCode: 'FORBIDDEN',
      traceId: null,
    });
    expect(lines[0]).not.toHaveProperty('organizationId');
  });
});

describe('durableCorrelation', () => {
  it('keeps the request id and a traceparent that parses', () => {
    expect(durableCorrelation(REQUEST_ID, TRACE_PARENT)).toEqual({
      requestId: REQUEST_ID,
      originTraceParent: TRACE_PARENT,
    });
    expect(durableCorrelation(REQUEST_ID, '00-00000000000000000000000000000000-00f067aa0ba902b7-01')).toEqual(
      {
        requestId: REQUEST_ID,
      },
    );
    expect(() => durableCorrelation(known.note(42))).toThrow(TypeError);
  });
});
