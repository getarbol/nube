/**
 * Telemetry on Cloudflare's own tools: an unexpected error reaches Workers Logs and Issues as it was thrown,
 * and a `nube.unexpected` line says which request it was. The Worker's observability settings, not Nube,
 * decide whether either is kept; durable work keeps a correlation with the request that started it.
 */
import { afterEach, describe, expect, it, vi } from 'bun:test';

import { durableCorrelation, reportUnexpected, t } from '../../src';
import { logAdmission, observeThrough } from '../../src/core/observability/telemetry';
import type { NativeRuntime } from '../../src/core/observability/telemetry';
import { refuseMismatch } from '../../src/core/schemas/issues';
import { known } from '../ids';

const REQUEST_ID = '0b6c1f9e-3d2a-4c8b-9f1e-2a7d5c4b3e10';
const TRACE_PARENT = '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01';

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

describe('reportUnexpected', () => {
  it('logs the error as it was thrown, and the line that names its request', () => {
    const { lines, errors } = logged();
    const { recorded, observed } = runtime();
    observeThrough(observed);
    const thrown = new RangeError('parcel 7 is not there');
    reportUnexpected(thrown, 'operation', REQUEST_ID);
    expect(errors[0]).toBe(thrown);
    expect(recorded[0]?.name).toBe(thrown.name);
    expect(recorded[0]?.message).toBe(thrown.name);
    expect(recorded[0]?.stack).not.toContain(thrown.message);
    expect(lines).toEqual([{ event: 'nube.unexpected', surface: 'operation', requestId: REQUEST_ID }]);
  });

  it('keeps credentials and attached data out of the error and its trace', () => {
    const { errors } = logged();
    const { recorded, observed } = runtime();
    observeThrough(observed);
    const thrown = Object.assign(new Error('refused 401', { cause: new Error('password=synthetic') }), {
      refusal: { token: 'synthetic' },
    });
    reportUnexpected(thrown);
    reportUnexpected(new TypeError('Authorization: Bearer synthetic'));
    reportUnexpected({ cookie: 'synthetic' });
    reportUnexpected('postgres://worker:synthetic@db.example.test');
    expect(errors.map(String)).toEqual([
      'Error: refused 401',
      'TypeError: [withheld]',
      'Error: A non-error value was thrown.',
      '[withheld]',
    ]);
    expect(errors[0]?.cause).toBeUndefined();
    expect(errors[0]).not.toHaveProperty('refusal');
    expect(thrown.refusal.token).toBe('synthetic');
    expect([...errors, ...recorded].map((error) => error.stack).join(' ')).not.toContain('synthetic');
    expect(recorded.map((error) => error.message)).toEqual(['Error', 'TypeError']);
  });

  it('logs the error alone under vp dev', () => {
    const { lines, errors } = logged();
    observeThrough(runtime(true).observed);
    reportUnexpected(new RangeError('parcel 7 is not there'));
    expect(errors).toHaveLength(1);
    expect(lines).toEqual([]);
  });

  it('logs what is no error too', () => {
    const { errors } = logged();
    reportUnexpected('text');
    reportUnexpected(undefined);
    expect(errors.map(String)).toEqual(['text', 'Error: nube.unexpected']);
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
  /** What the person who wrote the code reads. */
  const catchMistake = (value: unknown) => {
    try {
      refuseMismatch('It answered', LabReport, value);
    } catch (error) {
      return String(error);
    }
    return undefined;
  };

  it.each([
    ['a wrong one', { results: [{ value: 1 }, { value: 'x' }] }, '/results/1/value must be integer.'],
    ['one of a record', { signedBy: { 'dr-vega': 'yes' } }, '/signedBy/dr-vega must be boolean.'],
    ['one a rule refuses', { code: 'x' }, '/code x is no code.'],
    ['one nobody declares', { owner: 'x' }, '/owner must not be present.'],
  ])('says which field to correct: %s', (_field, wrong, said) => {
    expect(catchMistake({ ...report, ...wrong })).toBe(`ProjectError: It answered: ${said}`);
  });

  it('says it of the whole value and of a missing field, and nothing of a value that matches', () => {
    expect(catchMistake('x')).toBe('ProjectError: It answered: the whole value must be object.');
    expect(catchMistake({ results: [], signedBy: {} })).toBe(
      'ProjectError: It answered: /code must be present.',
    );
    expect(catchMistake(report)).toBeUndefined();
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
