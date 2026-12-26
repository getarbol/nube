// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import { Reference } from './datatypes';

/** Item to be linked. */
export type LinkageItem = R4.LinkageItem;
export const LinkageItem: FhirSchema<LinkageItem> = backbone("LinkageItem", "Item to be linked.", () => ({
  type: one(oneOf("source", "alternate", "historical"), "Distinguishes which item is \"source of truth\" (if any) and which items are no longer considered to be current representations."),
  resource: one(Reference, "Resource being linked."),
}), { required: ["type", "resource"] });

/** Identifies two or more records (resource instances) that refer to the same real-world "occurrence". */
export type Linkage = R4.Linkage;
export const Linkage: FhirSchema<Linkage> = domainResource("Linkage", "Identifies two or more records (resource instances) that refer to the same real-world \"occurrence\".", () => ({
  active: one(boolean, "Whether this linkage assertion is active or not."),
  author: one(Reference, "Who is responsible for linkages. Refers to: Practitioner, PractitionerRole, Organization."),
  item: many(LinkageItem, "Item to be linked."),
}), { required: ["item"] });

