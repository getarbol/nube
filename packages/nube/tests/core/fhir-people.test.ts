/** How a person is named and identified in Colombia and in the United States. The people and the numbers are invented. */
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vite-plus/test';

import { toolInputSchema } from '../../src/core/tools/input';
import {
  ColombianDocument,
  colombianDocumentOf,
  colombianIdentifier,
  ColombianDocumentType,
  HumanName,
  Identifier,
  personName,
  Reference,
  referenceTo,
  ResourceType,
  UsDocument,
  usDocumentOf,
  usIdentifier,
  usProvider,
} from '../../src/fhir';
import { checkSchema } from '../../src/schemas';

const SSN = { documentType: 'SS', documentNumber: '078051120' } as const;
const MEDICARE = { documentType: 'MC', documentNumber: '1EG4TE5MK73' } as const;
const LICENSE = { documentType: 'DL', documentNumber: 'D1234567', issuedBy: 'CA' } as const;
const PASSPORT = { documentType: 'PPN', documentNumber: 'AT123456', issuedBy: 'COL' } as const;

describe('a document of the United States', () => {
  it.each([
    [SSN, 'http://hl7.org/fhir/sid/us-ssn'],
    [MEDICARE, 'http://hl7.org/fhir/sid/us-mbi'],
    [LICENSE, 'urn:oid:2.16.840.1.113883.4.3.6'],
    [{ ...LICENSE, issuedBy: 'WY' }, 'urn:oid:2.16.840.1.113883.4.3.56'],
    [PASSPORT, 'http://hl7.org/fhir/sid/passport-COL'],
  ])('%o is an Identifier of %s, and is read back', (document, system) => {
    expect(Value.Errors(UsDocument, document)).toStrictEqual([]);
    const identifier = usIdentifier(document);
    expect(Value.Errors(Identifier, identifier)).toStrictEqual([]);
    expect(identifier).toMatchObject({
      type: { coding: [{ code: document.documentType }] },
      system,
      value: document.documentNumber,
    });
    expect(
      usDocumentOf([{ system: 'https://clinic.example.test/mrn', value: '7' }, identifier])
    ).toStrictEqual(document);
  });

  it.each([
    ['a number with dashes', { ...SSN, documentNumber: '078-05-1120' }],
    ['a Social Security number of eight digits', { ...SSN, documentNumber: '07805112' }],
    ['a Medicare number with an S, which reads as 5', { ...MEDICARE, documentNumber: '1SG4TE5MK73' }],
    ['a license of no state', { documentType: 'DL', documentNumber: 'D1234567' }],
    ['a license of a state that is none', { ...LICENSE, issuedBy: 'ZZ' }],
    ['a passport of a country in two letters', { ...PASSPORT, issuedBy: 'CO' }],
    ['a Social Security number that a state issued', { ...SSN, issuedBy: 'CA' }],
    ['a document of Colombia', { documentType: 'CC', documentNumber: '1020304050' }],
  ])('refuses %s', (_, document) => {
    expect(checkSchema(UsDocument, document).success).toBe(false);
  });

  it('says what it lacks', () => {
    const checked = checkSchema(UsDocument, { documentType: 'DL', documentNumber: 'D1234567' });
    expect(checked.success ? [] : checked.error.issues.map(({ message }) => message)).toStrictEqual([
      expect.stringContaining('the state of a DL'),
    ]);
  });

  it('is an input an agent can fill', () => {
    expect(toolInputSchema(UsDocument)).toMatchObject({
      type: 'object',
      required: ['documentType', 'documentNumber'],
      properties: { documentType: { enum: ['SS', 'MC', 'DL', 'PPN'] } },
    });
  });
});

describe('a document of Colombia', () => {
  it.each(ColombianDocumentType.enum)('%s is an Identifier, and is read back', (documentType) => {
    const document = { documentType, documentNumber: '1020304050' };
    expect(Value.Check(ColombianDocument, document)).toBe(true);
    const identifier = colombianIdentifier(document);
    expect(Value.Errors(Identifier, identifier)).toStrictEqual([]);
    expect(colombianDocumentOf([usIdentifier(SSN), identifier])).toStrictEqual(document);
  });

  it('is told apart from one of the United States', () => {
    expect(colombianDocumentOf([usIdentifier(PASSPORT)])).toBeUndefined();
    expect(
      usDocumentOf([colombianIdentifier({ documentType: 'PA', documentNumber: 'AT123456' })])
    ).toBeUndefined();
    expect(usDocumentOf(undefined)).toBeUndefined();
    expect(colombianDocumentOf([])).toBeUndefined();
  });
});

describe('a person’s name', () => {
  it('keeps the first name first, and each family name apart', () => {
    const name = personName({ given: ['Ana', 'María'], family: ['Rojas', 'Díaz'] });
    expect(Value.Errors(HumanName, name)).toStrictEqual([]);
    expect(name).toStrictEqual({
      use: 'official',
      text: 'Ana María Rojas Díaz',
      family: 'Rojas Díaz',
      _family: {
        extension: [
          {
            url: 'http://hl7.org/fhir/StructureDefinition/humanname-fathers-family',
            valueString: 'Rojas',
          },
          {
            url: 'http://hl7.org/fhir/StructureDefinition/humanname-mothers-family',
            valueString: 'Díaz',
          },
        ],
      },
      given: ['Ana', 'María'],
    });
  });

  it('takes one family name, and a person with no first name', () => {
    expect(personName({ given: ['Mary'], family: ['Smith'] })).toStrictEqual({
      use: 'official',
      text: 'Mary Smith',
      family: 'Smith',
      given: ['Mary'],
    });
    expect(Value.Check(HumanName, personName({ given: [], family: ['Sukarno'] }))).toBe(true);
  });
});

describe('a reference', () => {
  it('names a resource by its type and id', () => {
    const reference = referenceTo('Patient', '01893726', 'Ana Rojas');
    expect(Value.Errors(Reference, reference)).toStrictEqual([]);
    expect(reference).toStrictEqual({
      reference: 'Patient/01893726',
      type: 'Patient',
      display: 'Ana Rojas',
    });
    expect(referenceTo('Encounter', '7')).toStrictEqual({
      reference: 'Encounter/7',
      type: 'Encounter',
    });
  });

  it('names a provider of the United States by its NPI', () => {
    expect(usProvider({ code: '1234567893', name: 'North Clinic' })).toStrictEqual({
      type: 'Organization',
      identifier: { system: 'http://hl7.org/fhir/sid/us-npi', value: '1234567893' },
      display: 'North Clinic',
    });
  });

  it('is of a resource of FHIR R4', () => {
    expect(Value.Check(ResourceType, 'Encounter')).toBe(true);
    expect(Value.Check(ResourceType, 'Consultation')).toBe(false);
  });
});
