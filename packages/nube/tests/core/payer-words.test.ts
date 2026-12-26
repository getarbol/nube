/** The words of one payer: what each status means, the fields it names, and what nobody has named yet. */
import { Value } from 'typebox/value';
import { describe, expect, expectTypeOf, it } from 'vite-plus/test';

import { Authorization, payerFields, payerStatuses, t } from '../../src/schemas/index';

const statuses = payerStatuses({
  GENERADA: { status: 'approved', meaning: 'issued for the person, and not delivered yet.' },
  ENTREGADA: { status: 'approved', meaning: 'delivered. It does not say that the care was given.' },
  'EN PROCESO DE AUDITORÍA': { status: 'pending', meaning: 'still under review.' },
  ANULADA: { status: 'cancelled', meaning: 'no longer good, often because another took its place.' },
  TRAMITADO: { status: null, meaning: 'processed. It settles nothing.' },
});
const fields = payerFields({
  copayMinor: {
    title: 'Copago',
    description: 'What the person pays, in cents.',
    schema: t.Integer({ minimum: 0 }),
    read: (text) => (/^\d+$/u.test(text) ? Number(text) * 100 : text),
  },
  branchName: { title: 'Sucursal', description: 'The branch that issued it.' },
});

describe('the statuses of a payer', () => {
  it('answers the status of a word and keeps the word, whatever its capitals, accents and spaces', () => {
    expect(statuses.read('GENERADA')).toStrictEqual({ status: 'approved', payerStatus: 'GENERADA' });
    expect(statuses.read(' En proceso  de auditoria ')).toStrictEqual({
      status: 'pending',
      payerStatus: 'En proceso  de auditoria',
    });
  });

  it('takes a word it does not know for no other, and says so', () => {
    expect(statuses.read('REACTIVADA')).toStrictEqual({ status: null, payerStatus: 'REACTIVADA' });
    expect([
      statuses.has('REACTIVADA'),
      statuses.has('Tramitado'),
      statuses.has('constructor'),
    ]).toStrictEqual([false, true, false]);
    expect(statuses.read('TRAMITADO').status).toBeNull();
    for (const blank of [null, undefined, '', '  ']) {
      expect(statuses.read(blank)).toStrictEqual({ status: null, payerStatus: null });
    }
  });

  it('publishes every word with what it means', () => {
    const published = JSON.stringify(statuses.schema);
    expect(published).toContain('GENERADA: issued for the person, and not delivered yet.');
    expect(published).toContain('TRAMITADO: processed. It settles nothing.');
    expectTypeOf(statuses.read('')).toEqualTypeOf<{
      status: 'approved' | 'pending' | 'cancelled' | null;
      payerStatus: string | null;
    }>();
  });
});

describe('the fields of a payer', () => {
  it('names what the service knows, and leaves the rest under its own title', () => {
    const shown = {
      Copago: '4500',
      Sucursal: ' ',
      Estado: 'GENERADA',
      'Zona de atención': 'Urbana',
      Red: null,
    };
    const answered = fields.read(shown, ['Estado']);
    expect(answered).toStrictEqual({
      details: { copayMinor: 450_000, branchName: null },
      otherFields: { 'Zona de atención': 'Urbana', Red: null },
    });
    expect(Value.Check(fields.schema, answered.details)).toBe(true);
    expectTypeOf(answered.details).toEqualTypeOf<{ copayMinor: number | null; branchName: string | null }>();
  });

  it('loses no value that is not what its field says, and none that is not text', () => {
    expect(fields.read({ Copago: 'EXENTO', Topes: { year: 2 }, Cuotas: 3 })).toStrictEqual({
      details: { copayMinor: null, branchName: null },
      otherFields: { Copago: 'EXENTO', Topes: '{"year":2}', Cuotas: '3' },
    });
  });

  it('keeps every title apart, also one that an object has of its own', () => {
    const shown = JSON.parse('{"__proto__":"a","constructor":"b","Sucursal":"c"}') as Record<string, unknown>;
    const { details, otherFields } = fields.read(shown);
    expect(details.branchName).toBe('c');
    expect(Object.entries(otherFields)).toStrictEqual([
      ['__proto__', 'a'],
      ['constructor', 'b'],
    ]);
  });
});

it('makes the answer of one payer, with its own code apart from the one of the country', () => {
  const SuraAuthorization = t.Object(
    { ...Authorization.properties, payerStatus: statuses.schema, details: fields.schema },
    { $id: 'Authorization', additionalProperties: false }
  );
  const answer: t.Static<typeof SuraAuthorization> = {
    id: '158203344',
    object: 'authorization',
    ...statuses.read('ENTREGADA'),
    payerCode: 'EPS010',
    payerName: 'EPS SURA',
    authorizationNumber: '158203344',
    issuedOn: '2026-12-20',
    expiresOn: '2027-03-20',
    services: [
      {
        serviceCode: null,
        serviceCodeSystem: null,
        payerServiceCode: 'CE-01',
        serviceName: 'Consulta de neurología',
        quantity: 1,
      },
    ],
    patient: null,
    checkedAt: '2026-12-26T15:00:00Z',
    ...fields.read({ Copago: '4500', 'Zona de atención': 'Urbana' }),
  };
  expect(Value.Errors(SuraAuthorization, answer)).toStrictEqual([]);
  expect(Value.Errors(Authorization, answer)).toStrictEqual([]);
  expectTypeOf(answer).toExtend<Authorization>();
});
