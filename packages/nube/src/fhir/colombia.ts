/**
 * How Colombia names people, insurers, providers and services in FHIR: the code systems of the Ministry of Health's guide for the
 * summary of care (RDA), which every service with Colombian data writes alike.
 */
import { Type } from 'typebox';
import type { Static } from 'typebox';

import type { Identifier, Reference } from './r4/index';

const RDA = 'https://fhir.minsalud.gov.co/rda';

/** The procedures and services of Colombia (CUPS) in a coding's `system`. */
export const CUPS = `${RDA}/CodeSystem/CUPS`;
/** The medicines of Colombia (CUM) in a coding's `system`. */
export const CUMS = `${RDA}/CodeSystem/CUMS`;
/** The types of an identity document of Colombia in a coding's `system`. */
export const COLOMBIAN_DOCUMENTS = `${RDA}/CodeSystem/ColombianPersonIdentifier`;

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

/** A person's document as FHIR `Identifier`, for a `Patient`, as the Ministry's guide writes it. */
export const colombianIdentifier = ({ documentType, documentNumber }: ColombianDocument): Identifier => ({
  use: 'official',
  type: {
    coding: [
      { system: 'http://terminology.hl7.org/CodeSystem/v2-0203', code: 'PN', display: 'Person number' },
      { system: COLOMBIAN_DOCUMENTS, code: documentType, display: DOCUMENT_NAMES[documentType] },
    ],
  },
  system: `${RDA}/NamingSystem/RNEC`,
  value: documentNumber,
});

/** An organization of Colombia's health system: its name, and its national code when it is known. */
export interface ColombianOrganization {
  /** Its name. */
  name: string;
  /** Its national code: of an insurer (EAPB), `EPS010`; of a provider, the one it has in REPS. */
  code?: string | undefined;
}
const organization = (registry: 'EAPB' | 'REPS', { name, code }: ColombianOrganization): Reference => ({
  type: 'Organization',
  ...(code ? { identifier: { system: `${RDA}/NamingSystem/${registry}`, value: code } } : {}),
  display: name,
});
/** An insurer (EAPB) as a FHIR `Reference`, by its national code, such as `EPS010`, and its name. */
export const colombianInsurer = (insurer: ColombianOrganization): Reference => organization('EAPB', insurer);
/** A provider (IPS) as a FHIR `Reference`, by its code in the national registry, REPS, and its name. */
export const colombianProvider = (provider: ColombianOrganization): Reference =>
  organization('REPS', provider);
