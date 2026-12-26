// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, code, one } from '../fields';
import { baseResource } from '../resource';
import type { BaseResource } from '../resource';
import { Reference } from './datatypes';

/** A resource that represents the data of a single raw artifact as digital content accessible in its native format. */
export interface Binary extends BaseResource {
  /** Which resource it is. */
  resourceType: 'Binary';
  /** MimeType of the binary content. */
  contentType: string;
  /** The id and the extensions of contentType. */
  _contentType?: Element;
  /** Identifies another resource to use as proxy when enforcing access control. */
  securityContext?: Reference;
  /** The actual content. */
  data?: string;
  /** The id and the extensions of data. */
  _data?: Element;
}
/** A resource that represents the data of a single raw artifact as digital content accessible in its native format. */
export const Binary: FhirSchema<Binary> = baseResource(
  'Binary',
  'A resource that represents the data of a single raw artifact as digital content accessible in its native format.',
  () => ({
    contentType: one(code, 'MimeType of the binary content.'),
    securityContext: one(
      Reference,
      'Identifies another resource to use as proxy when enforcing access control.'
    ),
    data: one(base64Binary, 'The actual content.'),
  }),
  { required: ['contentType'] }
);
