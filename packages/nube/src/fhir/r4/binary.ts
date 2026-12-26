// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { base64Binary, code, one } from '../fields';
import { baseResource } from '../resource';
import { Reference } from './datatypes';

/** A resource that represents the data of a single raw artifact as digital content accessible in its native format. */
export type Binary = R4.Binary;
export const Binary: FhirSchema<Binary> = baseResource("Binary", "A resource that represents the data of a single raw artifact as digital content accessible in its native format.", () => ({
  contentType: one(code, "MimeType of the binary content."),
  securityContext: one(Reference, "Identifies another resource to use as proxy when enforcing access control."),
  data: one(base64Binary, "The actual content."),
}), { required: ["contentType"] });

