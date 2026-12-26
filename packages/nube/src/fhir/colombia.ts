/** How Colombia names people and organizations, by the Ministry of Health's guide for the summary of care (RDA). */
import { Type } from 'typebox';
import type { Static } from 'typebox';

import { ColombianDocumentType } from '../core/schemas/documents';
import { IDENTIFIER_TYPES } from './code-systems';
import type { Country } from './people';

const RDA = 'https://fhir.minsalud.gov.co/rda';
/** The types of an identity document of Colombia in a coding's `system`. */
const DOCUMENTS = `${RDA}/CodeSystem/ColombianPersonIdentifier`;

/** How the number of a document is written, and how to say it. */
interface NumberRule {
  readonly number: RegExp;
  readonly has: string;
}
/** A civil registry of 2000 to 2003 has letters in its number, and the child keeps it. */
const REGISTERED: NumberRule = {
  number: /^(?:\d{3,14}|[0-9A-Z]{8,10})$/,
  has: '3 to 14 digits, or 8 to 10 letters and digits',
};
/** The types whose number has a form of its own. */
const NUMBERS: Partial<Record<ColombianDocumentType, NumberRule>> = {
  CC: { number: /^\d{3,10}$/, has: '3 to 10 digits' },
  TI: REGISTERED,
  RC: REGISTERED,
  RUT: { number: /^\d{3,11}$/, has: '3 to 11 digits' },
  // RIPS, field U02.
  SI: {
    number: /^\d{10}$/,
    has: '10 digits: the first 5 of the clinic’s REPS code and 5 that the clinic counts',
  },
};

/** A person's identity document in Colombia, as an operation takes it, named `ColombianDocument`. */
export const ColombianDocument = Type.Refine(
  Type.Object(
    {
      documentType: ColombianDocumentType,
      documentNumber: Type.String({
        pattern: '^[0-9A-Z]{3,20}$',
        description:
          'The number of the document, with no points, spaces or dashes, and its letters in capitals. A CC has only digits, 10 at most.',
        examples: ['1020304050'],
      }),
    },
    {
      $id: 'ColombianDocument',
      additionalProperties: false,
      description: "A person's identity document in Colombia.",
    }
  ),
  ({ documentType, documentNumber }) => NUMBERS[documentType]?.number.test(documentNumber) ?? true,
  ({ documentType }) => `A ${documentType} has ${NUMBERS[documentType]?.has}.`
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
