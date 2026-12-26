// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Item to be linked. */
export interface LinkageItem extends BackboneElement {
  /** Distinguishes which item is "source of truth" (if any) and which items are no longer considered to be current representations. */
  type: 'source' | 'alternate' | 'historical';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Resource being linked. */
  resource: Reference;
}
/** Item to be linked. */
export const LinkageItem: FhirSchema<LinkageItem> = backbone(
  'LinkageItem',
  'Item to be linked.',
  () => ({
    type: one(
      oneOf('source', 'alternate', 'historical'),
      'Distinguishes which item is "source of truth" (if any) and which items are no longer considered to be current representations.'
    ),
    resource: one(Reference, 'Resource being linked.'),
  }),
  { required: ['type', 'resource'] }
);

/** Identifies two or more records (resource instances) that refer to the same real-world "occurrence". */
export interface Linkage extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Linkage';
  /** Whether this linkage assertion is active or not. */
  active?: boolean;
  /** The id and the extensions of active. */
  _active?: Element;
  /** Who is responsible for linkages. Refers to: Practitioner, PractitionerRole, Organization. */
  author?: Reference;
  /** Item to be linked. */
  item: LinkageItem[];
}
/** Identifies two or more records (resource instances) that refer to the same real-world "occurrence". */
export const Linkage: FhirSchema<Linkage> = domainResource(
  'Linkage',
  'Identifies two or more records (resource instances) that refer to the same real-world "occurrence".',
  () => ({
    active: one(boolean, 'Whether this linkage assertion is active or not.'),
    author: one(
      Reference,
      'Who is responsible for linkages. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    item: many(LinkageItem, 'Item to be linked.'),
  }),
  { required: ['item'] }
);
