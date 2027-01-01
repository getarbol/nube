import { describe, expect, expectTypeOf, it } from 'bun:test';

/** What a payer answers of a person, in the same plain shape for every payer. */
import { Value } from 'typebox/value';

import { toolInputSchema } from '../../src/core/tools/input';
import { toolOutputFaults, toolOutputSchema } from '../../src/core/tools/output';
import { ColombianDocument } from '../../src/fhir/index';
import type { PatientSummary } from '../../src/schemas/index';
import {
  Affiliation,
  Authorization,
  checkSchema,
  List,
  ListQuery,
  PayerDocument,
  sliceList,
  t,
} from '../../src/schemas/index';

const patient: t.Static<typeof PatientSummary> = {
  documentType: 'CC',
  documentNumber: '1020304050',
  givenName: 'Ana María',
  familyName: 'Rojas Díaz',
  birthDate: '1985-03-21',
  sex: 'female',
  phone: '+573001234567',
  address: { line: ['Calle 1 # 2-3'], city: 'Bogotá', countryCode: 'CO' },
};
const affiliation: t.Static<typeof Affiliation> = {
  object: 'affiliation',
  status: 'active',
  payerCode: 'EPS017',
  payerName: 'EPS Famisanar',
  payerStatus: 'ACTIVO',
  regime: 'contributory',
  payerRegime: 'CONTRIBUTIVO',
  affiliateType: 'contributor',
  payerAffiliateType: 'COTIZANTE',
  category: 'A',
  primaryProviderName: 'IPS Norte',
  validFrom: '2020-01-01',
  patient,
  timeZone: 'America/Bogota',
  checkedAt: '2026-12-26T15:00:00Z',
  details: { contributedWeeks: 412 },
  customFields: { 'Zona de atención': 'Urbana' },
  blankFields: ['specialAgreement'],
};
const authorization: t.Static<typeof Authorization> = {
  id: '158203344',
  object: 'authorization',
  status: 'issued',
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
    { payerServiceCode: 'A7', status: 'used', payerStatus: 'ATENDIDO' },
  ],
  patient,
  timeZone: 'America/Bogota',
  checkedAt: '2026-12-26T15:00:00Z',
  details: { copayMinor: 450_000, currency: 'COP' },
};
/** What a payer that says the least answers. */
const least = {
  payerName: 'EPS Norte',
  status: 'not_reported',
  timeZone: 'America/Bogota',
  checkedAt: '2026-12-26T15:00:00Z',
};

describe('what a payer answers', () => {
  it('has one shape, whatever the payer says and whatever it does not', () => {
    expect(Value.Errors(Affiliation, affiliation)).toStrictEqual([]);
    expect(Value.Errors(Affiliation, { ...least, object: 'affiliation' })).toStrictEqual([]);
    expect(Value.Errors(Authorization, authorization)).toStrictEqual([]);
    expect(
      Value.Errors(Authorization, { ...least, object: 'authorization', id: '8841', services: [] }),
    ).toStrictEqual([]);
  });

  it('always has a status, never a null, and no field it does not know outside of details', () => {
    const { status: _status, ...missing } = affiliation;
    expect(Value.Check(Affiliation, missing)).toBe(false);
    for (const name of Object.keys(Affiliation.properties)) {
      expect(Value.Check(Affiliation, { ...affiliation, [name]: null })).toBe(false);
    }
    expect(Value.Check(Affiliation, { ...affiliation, contributedWeeks: 412 })).toBe(false);
    expect(Value.Check(Affiliation, { ...affiliation, status: 'ACTIVO' })).toBe(false);
    expect(Value.Check(Affiliation, { ...affiliation, timeZone: 'GMT-5 Bogotá' })).toBe(false);
    expect(Value.Check(Authorization, { ...authorization, status: 'GENERADA' })).toBe(false);
  });

  it('holds a plan of the United States in the same fields', () => {
    const covered: t.Static<typeof Affiliation> = {
      object: 'affiliation',
      status: 'active',
      payerCode: '60054',
      payerName: 'Aetna',
      payerStatus: 'Active Coverage',
      affiliateType: 'subscriber',
      payerAffiliateType: 'Subscriber',
      plan: 'PPO',
      contractNumber: 'W123456789',
      patient: { ...patient, documentType: 'MC', documentNumber: '1EG4TE5MK73' },
      timeZone: 'America/New_York',
      checkedAt: '2026-12-26T15:00:00Z',
    };
    expect(Value.Errors(Affiliation, covered)).toStrictEqual([]);
  });

  it('takes the details a service names, and publishes them', () => {
    const FamisanarAffiliation = t.Object(
      { ...Affiliation.properties, details: t.Object({ contributedWeeks: t.Integer() }) },
      { $id: 'Affiliation', additionalProperties: false },
    );
    expectTypeOf<t.StaticDecode<typeof FamisanarAffiliation>>().toExtend<Affiliation>();
    expect(Value.Check(FamisanarAffiliation, { ...affiliation, details: { contributedWeeks: 412 } })).toBe(
      true,
    );
    expect(Value.Check(FamisanarAffiliation, { ...affiliation, details: {} })).toBe(false);
  });

  it('answers an agent in full: one person’s affiliation, and their authorizations page by page', () => {
    const list = ListQuery(Authorization.properties.id, ColombianDocument);
    expect(toolOutputFaults(toolOutputSchema(Affiliation), toolInputSchema(ColombianDocument))).toStrictEqual(
      [],
    );
    expect(toolOutputFaults(toolOutputSchema(List(Authorization)), toolInputSchema(list))).toStrictEqual([]);
  });

  it('takes the documents that one portal can look for, each described and with its number checked', () => {
    const Document = PayerDocument(['CC', 'NU']);
    expectTypeOf<t.Static<typeof Document>['documentType']>().toEqualTypeOf<'CC' | 'NU'>();
    expect(Document.properties.documentType).toMatchObject({
      enum: ['CC', 'NU'],
      description:
        'The type of the identity document. CC: cédula de ciudadanía. NU: número único de identificación (NUIP), of a payer that does not say whether the document is an RC, a TI or a CC.',
    });
    const readRefusal = (documentType: string, documentNumber: string) => {
      const checked = checkSchema(Document, { documentType, documentNumber });
      return checked.success ? undefined : checked.error.issues.map(({ message }) => message);
    };
    expect(readRefusal('CC', '1020304050')).toBeUndefined();
    expect(readRefusal('NU', 'A1B2C3D4E5')).toBeUndefined();
    expect(readRefusal('CC', 'A1B2C3D4E5')).toStrictEqual(['A CC has 3 to 10 digits.']);
    expect(readRefusal('TI', '1020304050')).toHaveLength(1);
    // @ts-expect-error A code that nobody can explain has no place here.
    PayerDocument(['ME']);
  });

  it('pages what a portal answers whole', () => {
    const held = ['3', '1', '2'].map((id) => ({ ...authorization, id }));
    const first = sliceList(held, { limit: 2 });
    expect([first.data.map(({ id }) => id), first.hasMore]).toStrictEqual([['3', '2'], true]);
    expect(sliceList(held, { limit: 2, startingAfter: '2' }).data.map(({ id }) => id)).toStrictEqual(['1']);
  });
});
