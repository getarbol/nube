/**
 * How Colombia names people, insurers and providers in FHIR: the names of the Ministry of Health's guide for the summary of care
 * (RDA), which every service with Colombian data writes alike.
 */
import { Type } from 'typebox';
import type { Static } from 'typebox';

import { IDENTIFIER_TYPES } from './code-systems';
import type { Identifier, Reference } from './r4/index';
import { organizationReference } from './references';
import type { KnownOrganization } from './references';

const RDA = 'https://fhir.minsalud.gov.co/rda';
/** The types of an identity document of Colombia in a coding's `system`. */
const DOCUMENTS = `${RDA}/CodeSystem/ColombianPersonIdentifier`;

/** The type of an identity document of Colombia, as the Ministry of Health codes it, named `ColombianDocumentType`. */
export const ColombianDocumentType = Type.Enum(
  ['CC', 'TI', 'RC', 'CN', 'CE', 'PA', 'PT', 'PPT', 'PE', 'SC', 'CD', 'DE', 'PC', 'RUT', 'AS', 'MS', 'SI'],
  {
    $id: 'ColombianDocumentType',
    description:
      'The type of an identity document of Colombia. CC: cédula de ciudadanía. TI: tarjeta de identidad. RC: registro civil. CN: certificado de nacido vivo. CE: cédula de extranjería. PA: pasaporte. PT: permiso temporal de permanencia. PPT: permiso por protección temporal. PE: permiso especial de permanencia. SC: salvoconducto. CD: carné diplomático. DE: documento extranjero. PC: PEP-TUTOR. RUT: registro único tributario. AS: adulto sin identificar. MS: menor sin identificar. SI: sin identificación.',
  }
);
/** The type of an identity document of Colombia, as the Ministry of Health codes it. */
export type ColombianDocumentType = Static<typeof ColombianDocumentType>;

/** A person's identity document in Colombia, as an operation takes it, named `ColombianDocument`. */
export const ColombianDocument = Type.Object(
  {
    documentType: ColombianDocumentType,
    documentNumber: Type.String({
      pattern: '^[0-9A-Za-z]{3,20}$',
      description: 'The number of the document, with no points, spaces or dashes.',
      examples: ['1020304050'],
    }),
  },
  {
    $id: 'ColombianDocument',
    additionalProperties: false,
    description: "A person's identity document in Colombia.",
  }
);
/** A person's identity document in Colombia, as an operation takes it. */
export type ColombianDocument = Static<typeof ColombianDocument>;

/** Each type of document, as the Ministry's guide names it. */
const DOCUMENT_NAMES: Record<ColombianDocumentType, string> = {
  CC: 'Cédula ciudadanía',
  TI: 'Tarjeta de Identidad',
  RC: 'Registro civil',
  CN: 'Certificado de nacido vivo',
  CE: 'Cédula de extranjería',
  PA: 'Pasaporte',
  PT: 'Permiso Temporal de Permanencia',
  PPT: 'Permiso por protección temporal',
  PE: 'Permiso Especial de Permanencia',
  SC: 'Salvoconducto de permanencia',
  CD: 'Carné diplomático',
  DE: 'Documento Extranjero',
  PC: 'PEP-TUTOR',
  RUT: 'Registro Único Tributario',
  AS: 'Adulto sin identificar',
  MS: 'Menor sin identificar',
  SI: 'Sin identificación',
};

/** A document of Colombia as the FHIR `Identifier` of a `Patient`, as the Ministry's guide writes it. */
export const colombianIdentifier = ({ documentType, documentNumber }: ColombianDocument): Identifier => ({
  use: 'official',
  type: {
    coding: [
      { system: IDENTIFIER_TYPES, code: 'PN', display: 'Person number' },
      { system: DOCUMENTS, code: documentType, display: DOCUMENT_NAMES[documentType] },
    ],
  },
  system: `${RDA}/NamingSystem/RNEC`,
  value: documentNumber,
});

const isDocumentType = (code: string | undefined): code is ColombianDocumentType =>
  code !== undefined && Object.hasOwn(DOCUMENT_NAMES, code);

/** The document of Colombia among the identifiers of a `Patient`, or `undefined` when there is none. */
export const colombianDocumentOf = (
  identifiers: readonly Identifier[] | undefined
): ColombianDocument | undefined => {
  for (const { type, value } of identifiers ?? []) {
    const code = type?.coding?.find(({ system }) => system === DOCUMENTS)?.code;
    if (value !== undefined && isDocumentType(code)) {
      return { documentType: code, documentNumber: value };
    }
  }
  return undefined;
};

/** An insurer of Colombia (EAPB) as a FHIR `Reference`, by its national code, such as `EPS010`, and its name. */
export const colombianInsurer = (insurer: KnownOrganization): Reference =>
  organizationReference(`${RDA}/NamingSystem/EAPB`, insurer);
/** A provider of Colombia (IPS) as a FHIR `Reference`, by its code in the national registry, REPS, and its name. */
export const colombianProvider = (provider: KnownOrganization): Reference =>
  organizationReference(`${RDA}/NamingSystem/REPS`, provider);
