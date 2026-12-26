/** What a payer answers of a person, in the same plain shape for every payer. */
import { Value } from 'typebox/value';
import { describe, expect, expectTypeOf, it } from 'vite-plus/test';

import { toolInputSchema } from '../../src/core/tools/input';
import { toolOutputFaults, toolOutputSchema } from '../../src/core/tools/output';
import { ColombianDocument } from '../../src/fhir/index';
import { Affiliation, Authorization, List, ListQuery, sliceList, t } from '../../src/schemas/index';
import type { PatientSummary } from '../../src/schemas/index';

const patient: PatientSummary = {
  documentType: 'CC',
  documentNumber: '1020304050',
  givenName: 'Ana María',
  familyName: 'Rojas Díaz',
  fullName: null,
  birthDate: '1985-03-21',
  sex: 'female',
  phone: '+573001234567',
  email: null,
  address: { line: ['Calle 1 # 2-3'], city: 'Bogotá', countryCode: 'CO' },
};
const affiliation: Affiliation = {
  object: 'affiliation',
  status: 'active',
  payerCode: 'EPS017',
  payerName: 'EPS Famisanar',
  payerStatus: 'ACTIVO',
  regime: 'Contributivo',
  affiliateType: 'Cotizante',
  category: 'A',
  plan: null,
  contractNumber: null,
  primaryProviderName: 'IPS Norte',
  validFrom: '2020-01-01',
  validTo: null,
  patient,
  checkedAt: '2026-12-26T15:00:00Z',
  details: { contributedWeeks: 412, specialAgreement: null },
  otherFields: { 'Zona de atención': 'Urbana' },
};
const authorization: Authorization = {
  id: '158203344',
  object: 'authorization',
  status: 'approved',
  payerCode: 'EPS010',
  payerName: 'EPS SURA',
  payerStatus: 'GENERADA',
  authorizationNumber: '158203344',
  issuedOn: '2026-12-20',
  expiresOn: '2027-03-20',
  services: [
    {
      serviceCode: '890201',
      serviceCodeSystem: 'cups',
      payerServiceCode: '8902011',
      serviceName: 'Consulta',
      quantity: 1,
    },
    {
      serviceCode: null,
      serviceCodeSystem: null,
      payerServiceCode: 'A7',
      serviceName: null,
      quantity: null,
    },
  ],
  patient,
  checkedAt: '2026-12-26T15:00:00Z',
  details: { copayMinor: 450_000, currency: 'COP' },
  otherFields: {},
};
/** Every field that may be null, as null: what a payer that says the least answers. */
const blank = (answer: Affiliation | Authorization) => ({
  ...Object.fromEntries(Object.keys(answer).map((name) => [name, null])),
  object: answer.object,
  payerName: answer.payerName,
  checkedAt: answer.checkedAt,
  details: {},
  otherFields: {},
});

describe('what a payer answers', () => {
  it('has one shape, whatever the payer says and whatever it leaves blank', () => {
    expect(Value.Errors(Affiliation, affiliation)).toStrictEqual([]);
    expect(Value.Errors(Affiliation, { ...blank(affiliation), status: 'not_found' })).toStrictEqual([]);
    expect(Value.Errors(Authorization, authorization)).toStrictEqual([]);
    expect(Value.Errors(Authorization, { ...blank(authorization), id: '8841', services: [] })).toStrictEqual(
      []
    );
  });

  it('always says each field, and takes none it does not know outside of details', () => {
    const { regime: _regime, ...missing } = affiliation;
    expect(Value.Check(Affiliation, missing)).toBe(false);
    expect(Value.Check(Affiliation, { ...affiliation, contributedWeeks: 412 })).toBe(false);
    expect(Value.Check(Affiliation, { ...affiliation, status: 'ACTIVO' })).toBe(false);
    expect(Value.Check(Authorization, { ...authorization, status: 'GENERADA' })).toBe(false);
  });

  it('holds a plan of the United States in the same fields', () => {
    const covered: Affiliation = {
      ...affiliation,
      payerCode: '60054',
      payerName: 'Aetna',
      payerStatus: 'Active Coverage',
      regime: null,
      affiliateType: 'Subscriber',
      plan: 'PPO',
      contractNumber: 'W123456789',
      patient: { ...patient, documentType: 'MC', documentNumber: '1EG4TE5MK73' },
    };
    expect(Value.Errors(Affiliation, covered)).toStrictEqual([]);
  });

  it('takes the details a service names, and publishes them', () => {
    const FamisanarAffiliation = t.Object(
      { ...Affiliation.properties, details: t.Object({ contributedWeeks: t.Integer() }) },
      { $id: 'Affiliation', additionalProperties: false }
    );
    expectTypeOf<t.Static<typeof FamisanarAffiliation>>().toExtend<Affiliation>();
    expect(Value.Check(FamisanarAffiliation, { ...affiliation, details: { contributedWeeks: 412 } })).toBe(
      true
    );
    expect(Value.Check(FamisanarAffiliation, { ...affiliation, details: {} })).toBe(false);
  });

  it('answers an agent in full: one person’s affiliation, and their authorizations page by page', () => {
    const list = ListQuery(Authorization.properties.id, ColombianDocument.properties);
    expect(toolOutputFaults(toolOutputSchema(Affiliation), toolInputSchema(ColombianDocument))).toStrictEqual(
      []
    );
    expect(toolOutputFaults(toolOutputSchema(List(Authorization)), toolInputSchema(list))).toStrictEqual([]);
  });

  it('pages what a portal answers whole', () => {
    const held = ['3', '1', '2'].map((id) => ({ ...authorization, id }));
    const first = sliceList(held, { limit: 2 });
    expect([first.data.map(({ id }) => id), first.hasMore]).toStrictEqual([['3', '2'], true]);
    expect(sliceList(held, { limit: 2, startingAfter: '2' }).data.map(({ id }) => id)).toStrictEqual(['1']);
  });
});
