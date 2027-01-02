/** How the United States names people and organizations, by HL7's registry of identifiers, as US Core does. */
import { findState, US_NUMBERS, UsDocumentType } from '../core/schemas/documents';
import type { UsDocument } from '../core/schemas/documents';
import { IDENTIFIER_TYPES } from './code-systems';
import type { Country } from './people';
import type { Identifier } from './r4/index';

/** What HL7 calls a type of document. */
interface DocumentCodes {
  display: string;
  /** What the number is unique in, when HL7 has a name for it. What its `issuer` says goes after it. */
  system?: string;
}
const DOCUMENTS: Record<UsDocumentType, DocumentCodes> = {
  SS: { display: 'Social Security number', system: 'http://hl7.org/fhir/sid/us-ssn' },
  MC: { display: "Patient's Medicare number", system: 'http://hl7.org/fhir/sid/us-mbi' },
  // Each state writes its own, and HL7 has no system for them.
  MA: { display: 'Patient Medicaid number' },
  DL: { display: "Driver's license number", system: 'urn:oid:2.16.840.1.113883.4.3.' },
  PRC: { display: 'Permanent Resident Card Number' },
  PPN: { display: 'Passport number', system: 'http://hl7.org/fhir/sid/passport-' },
};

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
    const { display, system } = DOCUMENTS[documentType];
    const { issuer } = US_NUMBERS[documentType];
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
