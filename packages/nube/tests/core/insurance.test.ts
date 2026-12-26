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
  number: '158203344',
  decision: 'approved',
  statusText: 'GENERADA',
  patient,
  insurer,
  issuedOn: '2026-12-20',
  validFrom: '2026-12-20',
  validUntil: '2027-03-20',
  services: [
    {
      system: CUPS,
      code: '890201',
      name: 'Consulta de primera vez por medicina general',
      quantity: 1,
      copay: 4500,
      provider: colombianProvider({ name: 'Clínica del Norte' }),
    },
  ],
};
const least: AuthorizationFacts = { number: '1', patient: {}, insurer, issuedOn: '2026-12-20T10:00:00Z' };

describe('an affiliation', () => {
  const full = affiliation({
    active: true,
    patient,
    insurer,
    regime: 'Contributivo',
    relationship: 'Cotizante',
    contractNumber: '77',
    plan: 'PBS',
    validFrom: '2020-01-01',
  });

  it('is a FHIR Coverage with the person inside, whatever the insurer says', () => {
    for (const written of [full, affiliation({ active: false, patient: {}, insurer })]) {
      expect(Value.Errors(Affiliation, written)).toStrictEqual([]);
      expect(Value.Errors(Coverage, written)).toStrictEqual([]);
      expect(Value.Errors(Patient, written.contained[0])).toStrictEqual([]);
    }
  });

  it('says whether it is in force, and of whom it is', () => {
    expect(full).toMatchObject({
      status: 'active',
      beneficiary: { reference: '#patient', display: 'Ana María Rojas' },
      payor: [{ display: 'EPS SURA', identifier: { value: 'EPS010' } }],
      type: { text: 'Contributivo' },
      period: { start: '2020-01-01' },
    });
    expect(affiliation({ active: false, patient, insurer }).status).toBe('cancelled');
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
    expect(authorization({ ...facts, cancelled: true })).toMatchObject({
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
