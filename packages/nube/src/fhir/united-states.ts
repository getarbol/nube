/** How the United States names people and organizations, by HL7's registry of identifiers, as US Core does. */
import { Type } from 'typebox';
import type { Static } from 'typebox';

import { UsDocumentType } from '../core/schemas/documents';
import { IDENTIFIER_TYPES } from './code-systems';
import type { Country } from './people';
import type { Identifier } from './r4/index';

/** Each state by the number that HL7 gives its driver's licenses, which is the federal one (FIPS). */
const STATES =
  'AL1 AK2 AZ4 AR5 CA6 CO8 CT9 DE10 DC11 FL12 GA13 HI15 ID16 IL17 IN18 IA19 KS20 KY21 LA22 ME23 MD24 MA25 MI26 MN27 MS28 MO29 MT30 NE31 NV32 NH33 NJ34 NM35 NY36 NC37 ND38 OH39 OK40 OR41 PA42 RI44 SC45 SD46 TN47 TX48 UT49 VT50 VA51 WA53 WV54 WI55 WY56';
const stateNumber = (state: string): string | undefined =>
  new RegExp(`\\b${state}(\\d+)`, 'v').exec(STATES)?.[1];
const findState = (number: string): string | undefined =>
  new RegExp(`([A-Z]{2})${number}\\b`, 'v').exec(STATES)?.[1];

/** What HL7 calls a type of document, and how its number is written. */
interface DocumentRules {
  display: string;
  number: RegExp;
  /** What it has, for whoever wrote it wrong. */
  has: string;
  /** What the number is unique in, when HL7 has a name for it. What `issuer` says goes after it. */
  system?: string;
  /** What the system says of who issued it, or `undefined` for one it does not have. */
  issuer?: (code: string) => string | undefined;
}
const DOCUMENTS: Record<UsDocumentType, DocumentRules> = {
  SS: {
    display: 'Social Security number',
    number: /^[0-9]{9}$/v,
    has: '9 digits',
    system: 'http://hl7.org/fhir/sid/us-ssn',
  },
  MC: {
    display: "Patient's Medicare number",
    // The letters leave out S, L, O, I, B and Z, which read as numbers.
    number:
      /^[1-9][AC-HJKMNP-RT-Y][0-9AC-HJKMNP-RT-Y][0-9][AC-HJKMNP-RT-Y][0-9AC-HJKMNP-RT-Y][0-9][AC-HJKMNP-RT-Y]{2}[0-9]{2}$/v,
    has: '11 letters and digits, and never an S, L, O, I, B or Z',
    system: 'http://hl7.org/fhir/sid/us-mbi',
  },
  // Each state writes its own, and HL7 has no system for them.
  MA: {
    display: 'Patient Medicaid number',
    number: /^[0-9A-Z]{1,20}$/v,
    has: 'its state in issuedBy, such as CA',
    issuer: stateNumber,
  },
  DL: {
    display: "Driver's license number",
    number: /^[0-9A-Z]{1,20}$/v,
    has: 'its state in issuedBy, such as CA',
    system: 'urn:oid:2.16.840.1.113883.4.3.',
    issuer: stateNumber,
  },
  PRC: {
    display: 'Permanent Resident Card Number',
    number: /^[0-9A-Z]{5,20}$/v,
    has: '5 to 20 letters and digits',
  },
  PPN: {
    display: 'Passport number',
    number: /^[0-9A-Z]{5,20}$/v,
    has: '5 to 20 letters and digits, and its country in issuedBy, such as USA',
    system: 'http://hl7.org/fhir/sid/passport-',
    issuer: (country) => (country.length === 3 ? country : undefined),
  },
};

/** A person's identity document in the United States, as an operation takes it, named `UsDocument`. */
export const UsDocument = Type.Refine(
  Type.Object(
    {
      documentType: UsDocumentType,
      documentNumber: Type.String({
        pattern: '^[0-9A-Z]{1,20}$',
        description: 'The number of the document, with no spaces or dashes.',
        examples: ['1EG4TE5MK73'],
      }),
      issuedBy: Type.Optional(
        Type.String({
          pattern: '^[A-Z]{2,3}$',
          description:
            'Who issued it. DL and MA: the state, such as CA. PPN: the country, as three letters of ISO 3166-1, such as USA. Leave it out for the others.',
          examples: ['CA'],
        }),
      ),
    },
    {
      $id: 'UsDocument',
      additionalProperties: false,
      description: "A person's identity document in the United States.",
    },
  ),
  ({ documentType, documentNumber, issuedBy }) => {
    const { number, issuer } = DOCUMENTS[documentType];
    const isIssued = issuer ? issuer(issuedBy ?? '') !== undefined : issuedBy === undefined;
    return isIssued && number.test(documentNumber);
  },
  ({ documentType }) => {
    const { has, issuer } = DOCUMENTS[documentType];
    return `A ${documentType} has ${has}${issuer ? '' : ', and no issuedBy'}.`;
  },
);
/** A person's identity document in the United States, as an operation takes it. */
export type UsDocument = Static<typeof UsDocument>;

/** The type an identifier says in its coding. */
const codedType = ({ type }: Identifier): string | undefined =>
  type?.coding?.find(({ system }) => system === IDENTIFIER_TYPES)?.code;

/**
 * The United States, for `people.ts`. A type with no `system` of its own is in its coding, and its state in
 * `assigner`.
 */
export const unitedStates: Country<UsDocument> = {
  payers: 'urn:oid:2.16.840.1.113883.6.300',
  providers: 'http://hl7.org/fhir/sid/us-npi',
  writeDocument({ documentType, documentNumber, issuedBy = '' }) {
    const { display, system, issuer } = DOCUMENTS[documentType];
    return {
      use: 'official',
      type: { coding: [{ system: IDENTIFIER_TYPES, code: documentType, display }] },
      ...(system === undefined ? {} : { system: `${system}${issuer?.(issuedBy) ?? ''}` }),
      value: documentNumber,
      ...(system === undefined && issuer ? { assigner: { display: issuedBy } } : {}),
    };
  },
  readDocument(identifier) {
    const { system, value: documentNumber, assigner } = identifier;
    const documentType = UsDocumentType.enum.find((type) => {
      const known = DOCUMENTS[type].system;
      return known === undefined ? codedType(identifier) === type : system?.startsWith(known);
    });
    if (!documentType || documentNumber === undefined) {
      return undefined;
    }
    const issuer = system?.slice(DOCUMENTS[documentType].system?.length) ?? '';
    const issuers: Partial<Record<UsDocumentType, string | undefined>> = {
      MA: assigner?.display,
      DL: findState(issuer),
      PPN: issuer,
    };
    const issuedBy = issuers[documentType];
    return { documentType, documentNumber, ...(issuedBy ? { issuedBy } : {}) };
  },
};
