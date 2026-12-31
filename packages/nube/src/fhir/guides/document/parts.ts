/** What a document is written of, in your code. */
import type {
  Composition,
  CompositionAttester,
  Encounter,
  FhirResource,
  Organization,
  Patient,
} from 'fhir/r4';
import type { Type } from 'typebox';

import type { FhirSchema } from '../../fhir-object';
import type { Bundle } from '../../r4/bundle';

/**
 * What every document is written of. Its fields are those of FHIR's `Composition`, with each resource in the
 * place of its reference. Each guide adds its sections: `allergies`, `medications` and the rest.
 */
export interface DocumentParts extends Pick<
  Composition,
  'language' | 'status' | 'confidentiality' | 'event' | 'relatesTo'
> {
  /** The id of the document, one of yours: the same document has the same one. */
  id: string;
  /** What whoever opens it reads first. By default, the title that the guide gives it. */
  title?: string;
  /** When it was signed: a `Temporal.Instant`, or the text of FHIR. */
  date: Temporal.Instant | string;
  /**
   * When it was put together, by default now. A guide that takes no old visit counts from here, so a document
   * that you keep with its moment reads the same years later.
   */
  timestamp?: Temporal.Instant | string;
  /** Who it is about. */
  patient: Patient;
  /** The visit it tells of. */
  encounter?: Encounter;
  /** Who wrote it. */
  author: FhirResource[];
  /** The clinic that keeps it. */
  custodian?: Organization;
  /** Who answers for what it says, and as what. */
  attester?: (Omit<CompositionAttester, 'party'> & {
    /** The person or the clinic. */
    party?: FhirResource;
  })[];
  /** What the rest point to and no other field has, such as the `Location` of the encounter. */
  included?: FhirResource[];
}
/** A document as a guide asks for it, such as `AmbulatoryRDA`: `Parts` in your code, and a `Bundle` in JSON. */
export type DocumentSchema<Parts extends DocumentParts> = Type.TCodec<FhirSchema<Bundle>, Parts>;

/** A visit as any guide may have it: those fields, its sections and the address of its FHIR. */
export type Visit = DocumentParts & { readonly url?: string } & Readonly<Record<string, unknown>>;
