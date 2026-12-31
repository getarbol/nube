import { describe, expect, it } from 'bun:test';

/**
 * How a person is named and identified in Colombia and in the United States. The people and the numbers are
 * invented.
 */
import { Value } from 'typebox/value';

import { toolInputSchema } from '../../src/core/tools/input';
import {
  ColombianDocument,
  ColombianDocumentType,
  documentIdentifier,
  HumanName,
  Identifier,
  IdentityDocument,
  payerReference,
  personName,
  providerReference,
  readDocuments,
  Reference,
  referenceTo,
  ResourceType,
  UsDocument,
} from '../../src/fhir';
import { checkSchema, DocumentType } from '../../src/schemas';

const SSN = { documentType: 'SS', documentNumber: '078051120' } as const;
const MEDICARE = { documentType: 'MC', documentNumber: '1EG4TE5MK73' } as const;
const LICENSE = { documentType: 'DL', documentNumber: 'D1234567', issuedBy: 'CA' } as const;
const MEDICAID = { documentType: 'MA', documentNumber: '91234567A', issuedBy: 'CA' } as const;
const RESIDENT_CARD = { documentType: 'PRC', documentNumber: 'SRC0000000123' } as const;
const PASSPORT = { documentType: 'PPN', documentNumber: 'AT123456', issuedBy: 'COL' } as const;

describe('a document of the United States', () => {
  it.each([
    [SSN, 'http://hl7.org/fhir/sid/us-ssn'],
    [MEDICARE, 'http://hl7.org/fhir/sid/us-mbi'],
    [LICENSE, 'urn:oid:2.16.840.1.113883.4.3.6'],
    [{ ...LICENSE, issuedBy: 'WY' }, 'urn:oid:2.16.840.1.113883.4.3.56'],
    [PASSPORT, 'http://hl7.org/fhir/sid/passport-COL'],
    [MEDICAID, undefined],
    [RESIDENT_CARD, undefined],
  ])('%o is an Identifier of %s, and is read back', (document, system) => {
    expect(Value.Errors(UsDocument, document)).toStrictEqual([]);
    const identifier = documentIdentifier(document);
    expect(Value.Errors(Identifier, identifier)).toStrictEqual([]);
    expect(identifier).toMatchObject({
      type: { coding: [{ code: document.documentType }] },
      value: document.documentNumber,
    });
    expect(identifier.system).toBe(system);
    const ofTheClinic = { system: 'https://clinic.example.test/mrn', value: '7' };
    expect(readDocuments([ofTheClinic, identifier])).toStrictEqual([document]);
  });

  it.each([
    ['a number with dashes', { ...SSN, documentNumber: '078-05-1120' }],
    ['a Social Security number of eight digits', { ...SSN, documentNumber: '07805112' }],
    ['a Medicare number with an S, which reads as 5', { ...MEDICARE, documentNumber: '1SG4TE5MK73' }],
    ['a Medicaid number of no state', { documentType: 'MA', documentNumber: '91234567A' }],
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
      'A DL has its state in issuedBy, such as CA.',
    ]);
  });

  it('is an input an agent can fill', () => {
    expect(toolInputSchema(UsDocument)).toMatchObject({
      type: 'object',
      required: ['documentType', 'documentNumber'],
      properties: { documentType: { enum: ['SS', 'MC', 'MA', 'DL', 'PRC', 'PPN'] } },
    });
  });
});

describe('a document of Colombia', () => {
  it.each(ColombianDocumentType.enum)('%s is an Identifier, and is read back', (documentType) => {
    const document = { documentType, documentNumber: '1020304050' };
    expect(Value.Check(ColombianDocument, document)).toBe(true);
    const identifier = documentIdentifier(document);
    expect(Value.Errors(Identifier, identifier)).toStrictEqual([]);
    expect(readDocuments([identifier])).toStrictEqual([document]);
  });

  it.each([
    ['a cédula with a letter', 'CC', 'AB123456', 'A CC has 3 to 10 digits.'],
    ['a cédula of eleven digits', 'CC', '10203040501', 'A CC has 3 to 10 digits.'],
    ['a registry of six letters', 'RC', 'ABCDEF', 'A RC has 3 to 14 digits, or 8 to 10 letters and digits.'],
    ['a NIT with its check digit after a letter', 'RUT', '900123456K', 'A RUT has 3 to 11 digits.'],
    [
      'a person with no document, with no number of the clinic',
      'SI',
      '12345',
      'A SI has 10 digits: the first 5 of the clinic’s REPS code and 5 that the clinic counts.',
    ],
  ])('refuses %s, and says what it has', (_, documentType, documentNumber, message) => {
    const checked = checkSchema(ColombianDocument, { documentType, documentNumber });
    expect(checked.success ? [] : checked.error.issues.map((issue) => issue.message)).toStrictEqual([
      message,
    ]);
  });

  it('takes a registry with letters, and a number with no rule of its own as it is', () => {
    const documents = [
      { documentType: 'RC', documentNumber: 'A1B2C3D4E5' },
      { documentType: 'TI', documentNumber: '85032112345' },
      { documentType: 'CN', documentNumber: '261200045' },
      { documentType: 'MS', documentNumber: '05001A0001' },
      { documentType: 'PA', documentNumber: 'AT123456' },
    ];
    expect(documents.filter((document) => !Value.Check(ColombianDocument, document))).toStrictEqual([]);
  });

  it.each(['NU', 'PD', 'TE', 'RM'])('is no %s, which payers alone have', (code) => {
    const document = { documentType: code, documentNumber: '1020304050' };
    expect(DocumentType.enum).toContain(code);
    expect(Value.Check(ColombianDocument, document)).toBe(false);
    expect(Value.Check(IdentityDocument, document)).toBe(false);
    const [person, type] = documentIdentifier({ ...document, documentType: 'CC' }).type?.coding ?? [];
    const identifier = { type: { coding: [person ?? {}, { ...type, code }] }, value: '1020304050' };
    expect(readDocuments([identifier])).toStrictEqual([]);
  });

  it('is told apart from one of the United States', () => {
    const documents = [PASSPORT, { documentType: 'PA', documentNumber: 'AT123456' } as const];
    expect(readDocuments(documents.map(documentIdentifier))).toStrictEqual(documents);
    expect(readDocuments(undefined)).toStrictEqual([]);
  });

  it('is read alone when only its country is asked for', () => {
    const ofColombia = { documentType: 'CC', documentNumber: '1020304050' } as const;
    const identifiers = [PASSPORT, ofColombia].map(documentIdentifier);
    expect(readDocuments(identifiers, 'US')).toStrictEqual([PASSPORT]);
    expect(readDocuments(identifiers, 'CO')).toStrictEqual([ofColombia]);
  });
});

describe('a document of either country', () => {
  it('is one input, with the rules of its country', () => {
    expect(checkSchema(IdentityDocument, LICENSE).success).toBe(true);
    expect(checkSchema(IdentityDocument, { documentType: 'CC', documentNumber: '1020304050' }).success).toBe(
      true,
    );
    expect(checkSchema(IdentityDocument, { documentType: 'SS', documentNumber: '1' }).success).toBe(false);
    expect(toolInputSchema(IdentityDocument)).toMatchObject({ type: 'object' });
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

  it('names an insurer and a provider by the registry of its country', () => {
    expect(providerReference({ country: 'US', code: '1234567893', name: 'North Clinic' })).toStrictEqual({
      type: 'Organization',
      identifier: { system: 'http://hl7.org/fhir/sid/us-npi', value: '1234567893' },
      display: 'North Clinic',
    });
    expect(payerReference({ country: 'CO', code: 'EPS010', name: 'EPS SURA' }).identifier).toStrictEqual({
      system: 'https://fhir.minsalud.gov.co/rda/NamingSystem/EAPB',
      value: 'EPS010',
    });
    expect(payerReference({ country: 'US', name: 'Acme Health' })).toStrictEqual({
      type: 'Organization',
      display: 'Acme Health',
    });
  });

  it('is of a resource of FHIR R4', () => {
    expect(Value.Check(ResourceType, 'Encounter')).toBe(true);
    expect(Value.Check(ResourceType, 'Consultation')).toBe(false);
  });
});
