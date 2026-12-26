// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** An item that this catalog entry is related to. */
export interface CatalogEntryRelatedEntry extends BackboneElement {
  /** The type of relation to the related item: child, parent, packageContent, containerPackage, usedIn, uses, requires, etc. */
  relationtype: 'triggers' | 'is-replaced-by';
  /** The id and the extensions of relationtype. */
  _relationtype?: Element;
  /** The reference to the related item. Refers to: CatalogEntry. */
  item: Reference;
}
/** An item that this catalog entry is related to. */
export const CatalogEntryRelatedEntry: FhirSchema<CatalogEntryRelatedEntry> = backbone(
  'CatalogEntryRelatedEntry',
  'An item that this catalog entry is related to.',
  () => ({
    relationtype: one(
      oneOf('triggers', 'is-replaced-by'),
      'The type of relation to the related item: child, parent, packageContent, containerPackage, usedIn, uses, requires, etc.'
    ),
    item: one(Reference, 'The reference to the related item. Refers to: CatalogEntry.'),
  }),
  { required: ['relationtype', 'item'] }
);

/** Catalog entries are wrappers that contextualize items included in a catalog. */
export interface CatalogEntry extends DomainResource {
  /** Which resource it is. */
  resourceType: 'CatalogEntry';
  /** Unique identifier of the catalog item. */
  identifier?: Identifier[];
  /** The type of item - medication, device, service, protocol or other. */
  type?: CodeableConcept;
  /** Whether the entry represents an orderable item. */
  orderable: boolean;
  /** The id and the extensions of orderable. */
  _orderable?: Element;
  /** The item that is being defined. Refers to: Medication, Device, Organization, Practitioner, PractitionerRole, HealthcareService, ActivityDefinition, PlanDefinition, SpecimenDefinition, ObservationDefinition, Binary. */
  referencedItem: Reference;
  /** Any additional identifier(s) for the catalog item, in the same granularity or concept. */
  additionalIdentifier?: Identifier[];
  /** Classification (category or class) of the item entry. */
  classification?: CodeableConcept[];
  /** Used to support catalog exchange even for unsupported products, e.g. getting list of medications even if not prescribable. */
  status?: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** The time period in which this catalog entry is expected to be active. */
  validityPeriod?: Period;
  /** The date until which this catalog entry is expected to be active. */
  validTo?: string;
  /** The id and the extensions of validTo. */
  _validTo?: Element;
  /** When was this catalog last updated. */
  lastUpdated?: string;
  /** The id and the extensions of lastUpdated. */
  _lastUpdated?: Element;
  /** Additional characteristics of the catalog entry. */
  additionalCharacteristic?: CodeableConcept[];
  /** Additional classification of the catalog entry. */
  additionalClassification?: CodeableConcept[];
  /** An item that this catalog entry is related to. */
  relatedEntry?: CatalogEntryRelatedEntry[];
}
/** Catalog entries are wrappers that contextualize items included in a catalog. */
export const CatalogEntry: FhirSchema<CatalogEntry> = domainResource(
  'CatalogEntry',
  'Catalog entries are wrappers that contextualize items included in a catalog.',
  () => ({
    identifier: many(Identifier, 'Unique identifier of the catalog item.'),
    type: one(CodeableConcept, 'The type of item - medication, device, service, protocol or other.'),
    orderable: one(boolean, 'Whether the entry represents an orderable item.'),
    referencedItem: one(
      Reference,
      'The item that is being defined. Refers to: Medication, Device, Organization, Practitioner, PractitionerRole, HealthcareService, ActivityDefinition, PlanDefinition, SpecimenDefinition, ObservationDefinition, Binary.'
    ),
    additionalIdentifier: many(
      Identifier,
      'Any additional identifier(s) for the catalog item, in the same granularity or concept.'
    ),
    classification: many(CodeableConcept, 'Classification (category or class) of the item entry.'),
    status: one(
      oneOf('draft', 'active', 'retired', 'unknown'),
      'Used to support catalog exchange even for unsupported products, e.g. getting list of medications even if not prescribable.'
    ),
    validityPeriod: one(Period, 'The time period in which this catalog entry is expected to be active.'),
    validTo: one(dateTime, 'The date until which this catalog entry is expected to be active.'),
    lastUpdated: one(dateTime, 'When was this catalog last updated.'),
    additionalCharacteristic: many(CodeableConcept, 'Additional characteristics of the catalog entry.'),
    additionalClassification: many(CodeableConcept, 'Additional classification of the catalog entry.'),
    relatedEntry: many(CatalogEntryRelatedEntry, 'An item that this catalog entry is related to.'),
  }),
  { required: ['orderable', 'referencedItem'] }
);
