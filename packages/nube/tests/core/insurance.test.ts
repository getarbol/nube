/** What an insurer answers of a person, in the same FHIR shapes for every insurer. */
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vite-plus/test';

import { toolInputSchema } from '../../src/core/tools/input';
import { toolOutputFaults, toolOutputSchema } from '../../src/core/tools/output';
import {
  Affiliation,
  affiliation,
  Authorization,
  authorization,
  ClaimResponse,
  ColombianDocument,
  colombianIdentifier,
  colombianInsurer,
  colombianProvider,
  Coverage,
  CUPS,
  decisionOf,
  Patient,
  personName,
  usIdentifier,
  usInsurer,
} from '../../src/fhir/index';
import type { AuthorizationFacts } from '../../src/fhir/index';
import { Lookup, t } from '../../src/index';

const insurer = colombianInsurer({ code: 'EPS010', name: 'EPS SURA' });
const patient = {
  identifier: [colombianIdentifier({ documentType: 'CC', documentNumber: '1020304050' })],
  name: [{ given: ['Ana', 'María'], family: 'Rojas' }],
  birthDate: '1985-03-21',
};
const facts: AuthorizationFacts = {
  preAuthRef: '158203344',
  decision: 'approved',
  disposition: 'GENERADA',
  patient,
  insurer,
  created: '2026-12-20',
  preAuthPeriod: { start: '2026-12-20', end: '2027-03-20' },
  services: [
    {
      system: CUPS,
      code: '890201',
      name: 'Consulta de primera vez por medicina general',
      quantity: 1,
      copay: { value: 4500, currency: 'COP' },
      provider: colombianProvider({ name: 'Clínica del Norte' }),
    },
  ],
};
const least: AuthorizationFacts = {
  preAuthRef: '1',
  patient: {},
  insurer,
  created: '2026-12-20T10:00:00Z',
};

describe('an affiliation', () => {
  const full = affiliation({
    status: 'active',
    patient,
    insurer,
    type: 'Contributivo',
    relationship: 'Cotizante',
    subscriberId: '77',
    plan: 'PBS',
    period: { start: '2020-01-01' },
  });

  it('is a FHIR Coverage with the person inside, whatever the insurer says', () => {
    for (const written of [full, affiliation({ status: 'cancelled', patient: {}, insurer })]) {
      expect(Value.Errors(Affiliation, written)).toStrictEqual([]);
      expect(Value.Errors(Coverage, written)).toStrictEqual([]);
      expect(Value.Errors(Patient, written.contained[0])).toStrictEqual([]);
    }
  });

  it('holds a plan of the United States in the same fields', () => {
    const written = affiliation({
      status: 'active',
      patient: {
        identifier: [usIdentifier({ documentType: 'MC', documentNumber: '1EG4TE5MK73' })],
        name: [personName({ given: ['Mary'], family: ['Smith'] })],
      },
      insurer: usInsurer({ code: '60054', name: 'Aetna' }),
      type: 'PPO',
      relationship: 'Subscriber',
      subscriberId: 'W123456789',
    });
    expect(Value.Errors(Affiliation, written)).toStrictEqual([]);
    expect(written).toMatchObject({
      beneficiary: { display: 'Mary Smith' },
      payor: [{ identifier: { system: 'urn:oid:2.16.840.1.113883.6.300', value: '60054' } }],
      type: { text: 'PPO' },
      subscriberId: 'W123456789',
    });
  });

  it('says whether it is in force, and of whom it is', () => {
    expect(full).toMatchObject({
      status: 'active',
      beneficiary: { reference: '#patient', display: 'Ana María Rojas' },
      payor: [{ display: 'EPS SURA', identifier: { value: 'EPS010' } }],
      type: { text: 'Contributivo' },
      period: { start: '2020-01-01' },
    });
  });
});

describe('an authorization', () => {
  it('is a FHIR ClaimResponse, whatever the insurer says', () => {
    for (const written of [authorization(facts), authorization(least)]) {
      expect(Value.Errors(Authorization, written)).toStrictEqual([]);
      expect(Value.Errors(ClaimResponse, written)).toStrictEqual([]);
    }
  });

  it.each(['approved', 'denied', 'partial', 'pending', undefined] as const)('reads back %s', (decision) => {
    const written = authorization({ ...facts, decision });
    expect(decisionOf(written)).toBe(decision);
    expect(written.outcome).toBe(decision === 'pending' ? 'queued' : 'complete');
  });

  it('keeps the number, the service, its copay and the words of the insurer', () => {
    expect(authorization({ ...facts, status: 'cancelled' })).toMatchObject({
      status: 'cancelled',
      preAuthRef: '158203344',
      disposition: 'GENERADA',
      patient: { identifier: { value: '1020304050' }, display: 'Ana María Rojas' },
      addItem: [
        {
          productOrService: { coding: [{ system: CUPS, code: '890201' }] },
          quantity: { value: 1 },
          provider: [{ display: 'Clínica del Norte' }],
          adjudication: [
            { category: { coding: [{ code: 'approved' }] } },
            { category: { coding: [{ code: 'copay' }] }, amount: { value: 4500, currency: 'COP' } },
          ],
        },
      ],
    });
  });

  it('has the number of the request while the insurer has decided nothing', () => {
    const request = { type: { text: 'Request' }, value: '8841' };
    const asked = authorization({
      ...least,
      preAuthRef: undefined,
      identifier: [request],
      decision: 'pending',
    });
    expect(Value.Errors(Authorization, asked)).toStrictEqual([]);
    expect(asked).toMatchObject({ outcome: 'queued', identifier: [request] });
    expect(asked).not.toHaveProperty('preAuthRef');
  });

  it('says that the date is unknown when the insurer leaves it blank, and makes none up', () => {
    const undated = authorization({ ...least, created: undefined });
    expect(Value.Errors(Authorization, undated)).toStrictEqual([]);
    expect(undated).not.toHaveProperty('created');
    expect(undated).toMatchObject({
      _created: {
        extension: [
          { url: 'http://hl7.org/fhir/StructureDefinition/data-absent-reason', valueCode: 'unknown' },
        ],
      },
    });
  });

  it('names no list for a code of the insurer’s own', () => {
    const { addItem } = authorization({ ...facts, services: [{ code: 'A7', name: 'Terapia' }] });
    expect(addItem?.[0]?.productOrService).toStrictEqual({
      coding: [{ code: 'A7', display: 'Terapia' }],
      text: 'Terapia',
    });
  });
});

describe('a lookup', () => {
  const answer = {
    object: 'lookup',
    result: 'found',
    data: [authorization(facts)],
    hasMore: false,
    checkedAt: '2026-12-26T15:00:00Z',
    notices: [],
    reportedFields: [{ section: 'Afiliado', label: 'Semanas cotizadas', value: '412' }],
    reportedTables: [{ section: null, columns: ['Número', null], rows: [['158203344', null]] }],
  };

  it('is named after what it looks for, and has one shape for every system', () => {
    const output = Lookup(Authorization);
    expect(output.$id).toBe('AuthorizationLookup');
    expect(Value.Errors(output, answer)).toStrictEqual([]);
    expect(Value.Check(output, { ...answer, result: 'ambiguous' })).toBe(false);
    const nameless = t.Object({ id: t.String() });
    expect(() => Lookup(nameless)).toThrow(/Lookup: name the item with a \$id/u);
    expect(Lookup(nameless, { $id: 'NoteLookup' }).$id).toBe('NoteLookup');
  });

  it.each([Affiliation, Authorization])('answers an agent in full, with nothing to page', (asked) => {
    const input = toolInputSchema(ColombianDocument);
    expect(toolOutputFaults(toolOutputSchema(Lookup(asked)), input)).toStrictEqual([]);
  });
});
