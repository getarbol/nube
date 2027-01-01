/** A person's documents, insurer and provider in FHIR, whichever the country. */
import { Type } from 'typebox';
import type { Static } from 'typebox';

import { ColombianDocumentType } from '../core/schemas/documents';
import { named } from '../core/schemas/named';
import { colombia, ColombianDocument } from './colombia';
import type { Identifier, Reference } from './r4/index';
import { unitedStates, UsDocument } from './united-states';

/** What is of one country: its registries, and how it writes a document. */
export interface Country<Document> {
  /** The registry of its insurers. */
  readonly payers: string;
  /** The registry of its providers. */
  readonly providers: string;
  /** Its document as an `Identifier`. */
  readonly writeDocument: (document: Document) => Identifier;
  /** The document an `Identifier` is, or `undefined` for one of another country. */
  readonly readDocument: (identifier: Identifier) => Document | undefined;
}

const COUNTRIES = { CO: colombia, US: unitedStates };

/** A person's identity document of either country, as an operation takes it, named `IdentityDocument`. */
export const IdentityDocument = named(
  Type.Union([ColombianDocument, UsDocument], {
    $id: 'IdentityDocument',
    description: "A person's identity document, of Colombia or of the United States.",
  }),
);
/** A person's identity document of either country, as an operation takes it. */
export type IdentityDocument = Static<typeof IdentityDocument>;

const isColombian = (document: IdentityDocument): document is ColombianDocument =>
  ColombianDocumentType.enum.some((type) => type === document.documentType);

/**
 * A document as an `Identifier` of a `Patient`: `documentIdentifier({ documentType: 'CC', documentNumber:
 * '1020304050' })`.
 */
export const documentIdentifier = (document: IdentityDocument): Identifier =>
  isColombian(document) ? colombia.writeDocument(document) : unitedStates.writeDocument(document);

/** A document of each country. */
interface CountryDocuments {
  /** One of Colombia, such as a cédula. */
  CO: ColombianDocument;
  /** One of the United States, such as a Medicare number. */
  US: UsDocument;
}
/**
 * The documents among the identifiers of a `Patient`: `readDocuments(patient.identifier)`, or those of one
 * country with `readDocuments(patient.identifier, 'CO')`. A clinic's own numbers are left out.
 */
export const readDocuments = <Code extends keyof CountryDocuments = keyof CountryDocuments>(
  identifiers: readonly Identifier[] = [],
  country?: Code,
): CountryDocuments[Code][] => {
  const readers = country ? [COUNTRIES[country]] : Object.values(COUNTRIES);
  return identifiers.flatMap((identifier) =>
    readers.flatMap(
      ({ readDocument }) => (readDocument(identifier) as CountryDocuments[Code] | undefined) ?? [],
    ),
  );
};

/** An insurer or a provider, for `payerReference` and `providerReference`. */
export interface KnownOrganization {
  /** Its country, as ISO 3166-1 writes it. */
  country: keyof typeof COUNTRIES;
  /** Its name. */
  name: string;
  /** Its official code, when it is known: `EPS010`, or an NPI. */
  code?: string | undefined;
}
const organizationReference = (registry: string, { name, code }: KnownOrganization): Reference => ({
  type: 'Organization',
  ...(code ? { identifier: { system: registry, value: code } } : {}),
  display: name,
});
/** An insurer as a `Reference`, by its code in EAPB (Colombia) or NAIC (the United States). */
export const payerReference = (payer: KnownOrganization): Reference =>
  organizationReference(COUNTRIES[payer.country].payers, payer);
/** A provider as a `Reference`, by its code in REPS (Colombia) or its NPI (the United States). */
export const providerReference = (provider: KnownOrganization): Reference =>
  organizationReference(COUNTRIES[provider.country].providers, provider);
