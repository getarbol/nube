/** How Colombia names people and organizations, by the Ministry of Health's guide for the summary of care (RDA). */
import { Type } from 'typebox';
import type { Static } from 'typebox';

import { ColombianDocumentType } from '../core/schemas/documents';
import { IDENTIFIER_TYPES } from './code-systems';
import type { Country } from './people';

const RDA = 'https://fhir.minsalud.gov.co/rda';
/** The types of an identity document of Colombia in a coding's `system`. */
const DOCUMENTS = `${RDA}/CodeSystem/ColombianPersonIdentifier`;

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
const isDocumentType = (code: string | undefined): code is ColombianDocumentType =>
  code !== undefined && Object.hasOwn(DOCUMENT_NAMES, code);

/** Colombia, for `people.ts`. Each document has the same `system`, so its type is in its coding. */
export const colombia: Country<ColombianDocument> = {
  payers: `${RDA}/NamingSystem/EAPB`,
  providers: `${RDA}/NamingSystem/REPS`,
  writeDocument: ({ documentType, documentNumber }) => ({
    use: 'official',
    type: {
      coding: [
        { system: IDENTIFIER_TYPES, code: 'PN', display: 'Person number' },
        { system: DOCUMENTS, code: documentType, display: DOCUMENT_NAMES[documentType] },
      ],
    },
    system: `${RDA}/NamingSystem/RNEC`,
    value: documentNumber,
  }),
  readDocument({ type, value: documentNumber }) {
    const documentType = type?.coding?.find(({ system }) => system === DOCUMENTS)?.code;
    return documentNumber !== undefined && isDocumentType(documentType)
      ? { documentType, documentNumber }
      : undefined;
  },
};
