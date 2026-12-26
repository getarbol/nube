/**
 * How the United States names people, insurers and providers in FHIR: the names of HL7's registry of identifiers, which US Core, the
 * country's guide, builds on.
 */
import { Type } from 'typebox';
import type { Static } from 'typebox';

import { IDENTIFIER_TYPES } from './code-systems';
import type { Identifier, Reference } from './r4/index';
import { organizationReference } from './references';
import type { KnownOrganization } from './references';

/** The type of an identity document of the United States, as HL7 codes it, named `UsDocumentType`. */
export const UsDocumentType = Type.Enum(['SS', 'MC', 'DL', 'PPN'], {
  $id: 'UsDocumentType',
  description:
    'The type of an identity document in the United States. SS: Social Security number. MC: Medicare number (MBI). DL: driver’s license. PPN: passport, of any country.',
});
/** The type of an identity document of the United States, as HL7 codes it. */
export type UsDocumentType = Static<typeof UsDocumentType>;

/** Each state by the number that HL7 gives its driver's licenses, which is the federal one (FIPS). */
const STATES =
  'AL1 AK2 AZ4 AR5 CA6 CO8 CT9 DE10 DC11 FL12 GA13 HI15 ID16 IL17 IN18 IA19 KS20 KY21 LA22 ME23 MD24 MA25 MI26 MN27 MS28 MO29 MT30 NE31 NV32 NH33 NJ34 NM35 NY36 NC37 ND38 OH39 OK40 OR41 PA42 RI44 SC45 SD46 TN47 TX48 UT49 VT50 VA51 WA53 WV54 WI55 WY56';
const stateNumber = (state: string): string | undefined => new RegExp(`\\b${state}(\\d+)`).exec(STATES)?.[1];
const stateOf = (number: string): string | undefined =>
  new RegExp(`([A-Z]{2})${number}\\b`).exec(STATES)?.[1];

/** What HL7 calls a type of document, and how its number is written. */
interface DocumentRules {
  display: string;
  number: RegExp;
  /** What the number is unique in. For a type that many authorities issue, what `issuer` says of one goes after it. */
  system: string;
  /** What the system says of who issued it, or `undefined` for one it does not have. */
  issuer?: (code: string) => string | undefined;
}
const DOCUMENTS: Record<UsDocumentType, DocumentRules> = {
  SS: {
    display: 'Social Security number',
    number: /^[0-9]{9}$/,
    system: 'http://hl7.org/fhir/sid/us-ssn',
  },
  MC: {
    display: "Patient's Medicare number",
    // The letters leave out S, L, O, I, B and Z, which read as numbers.
    number:
      /^[1-9][AC-HJKMNP-RT-Y][0-9AC-HJKMNP-RT-Y][0-9][AC-HJKMNP-RT-Y][0-9AC-HJKMNP-RT-Y][0-9][AC-HJKMNP-RT-Y]{2}[0-9]{2}$/,
    system: 'http://hl7.org/fhir/sid/us-mbi',
  },
  DL: {
    display: "Driver's license number",
    number: /^[0-9A-Z]{1,20}$/,
    system: 'urn:oid:2.16.840.1.113883.4.3.',
    issuer: stateNumber,
  },
  PPN: {
    display: 'Passport number',
    number: /^[0-9A-Z]{5,20}$/,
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
            'Who issued it. DL: the state, such as CA. PPN: the country, as three letters of ISO 3166-1, such as USA. Leave it out for the others.',
          examples: ['CA'],
        })
      ),
    },
    {
      $id: 'UsDocument',
      additionalProperties: false,
      description: "A person's identity document in the United States.",
    }
  ),
  ({ documentType, documentNumber, issuedBy }) => {
    const { number, issuer } = DOCUMENTS[documentType];
    const isIssued = issuer ? issuer(issuedBy ?? '') !== undefined : issuedBy === undefined;
    return isIssued && number.test(documentNumber);
  },
  () =>
    'must have a number of its type, and in issuedBy the state of a DL, the country of a PPN and nothing for the others'
);
/** A person's identity document in the United States, as an operation takes it. */
export type UsDocument = Static<typeof UsDocument>;

/** A document of the United States as the FHIR `Identifier` of a `Patient`. */
export const usIdentifier = ({ documentType, documentNumber, issuedBy = '' }: UsDocument): Identifier => {
  const { display, system, issuer } = DOCUMENTS[documentType];
  return {
    use: 'official',
    type: { coding: [{ system: IDENTIFIER_TYPES, code: documentType, display }] },
    system: `${system}${issuer?.(issuedBy) ?? ''}`,
    value: documentNumber,
  };
};

/** The document of the United States among the identifiers of a `Patient`, or `undefined` when there is none. */
export const usDocumentOf = (identifiers: readonly Identifier[] | undefined): UsDocument | undefined => {
  const types = ['SS', 'MC', 'DL', 'PPN'] as const;
  for (const { system = '', value } of identifiers ?? []) {
    const documentType = types.find((type) => system.startsWith(DOCUMENTS[type].system));
    if (documentType && value !== undefined) {
      const issuer = system.slice(DOCUMENTS[documentType].system.length);
      const issuedBy = documentType === 'DL' ? stateOf(issuer) : issuer;
      return { documentType, documentNumber: value, ...(issuedBy ? { issuedBy } : {}) };
    }
  }
  return undefined;
};

/** An insurer of the United States as a FHIR `Reference`, by its NAIC code and its name. */
export const usInsurer = (insurer: KnownOrganization): Reference =>
  organizationReference('urn:oid:2.16.840.1.113883.6.300', insurer);
/** A provider of the United States as a FHIR `Reference`, by its national number, NPI, and its name. */
export const usProvider = (provider: KnownOrganization): Reference =>
  organizationReference('http://hl7.org/fhir/sid/us-npi', provider);
