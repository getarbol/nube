// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Collection details. */
export interface SpecimenCollection extends BackboneElement {
  /** Who collected the specimen. Refers to: Practitioner, PractitionerRole. */
  collector?: Reference;
  /** Collection time. */
  collectedDateTime?: string;
  /** The id and the extensions of collectedDateTime. */
  _collectedDateTime?: Element;
  /** Collection time. */
  collectedPeriod?: Period;
  /** How long it took to collect specimen. */
  duration?: Quantity;
  /** The quantity of specimen collected. */
  quantity?: Quantity;
  /** Technique used to perform collection. */
  method?: CodeableConcept;
  /** Anatomical collection site. */
  bodySite?: CodeableConcept;
  /** Whether or how long patient abstained from food and/or drink. */
  fastingStatusCodeableConcept?: CodeableConcept;
  /** Whether or how long patient abstained from food and/or drink. */
  fastingStatusDuration?: Quantity;
}
/** Collection details. */
export const SpecimenCollection: FhirSchema<SpecimenCollection> = backbone(
  'SpecimenCollection',
  'Collection details.',
  () => ({
    collector: one(Reference, 'Who collected the specimen. Refers to: Practitioner, PractitionerRole.'),
    collectedDateTime: one(dateTime, 'Collection time.'),
    collectedPeriod: one(Period, 'Collection time.'),
    duration: one(Quantity, 'How long it took to collect specimen.'),
    quantity: one(Quantity, 'The quantity of specimen collected.'),
    method: one(CodeableConcept, 'Technique used to perform collection.'),
    bodySite: one(CodeableConcept, 'Anatomical collection site.'),
    fastingStatusCodeableConcept: one(
      CodeableConcept,
      'Whether or how long patient abstained from food and/or drink.'
    ),
    fastingStatusDuration: one(Quantity, 'Whether or how long patient abstained from food and/or drink.'),
  }),
  {
    choices: {
      'collected[x]': ['collectedDateTime', 'collectedPeriod'],
      'fastingStatus[x]': ['fastingStatusCodeableConcept', 'fastingStatusDuration'],
    },
  }
);

/** Processing and processing step details. */
export interface SpecimenProcessing extends BackboneElement {
  /** Textual description of procedure. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Indicates the treatment step applied to the specimen. */
  procedure?: CodeableConcept;
  /** Material used in the processing step. Refers to: Substance. */
  additive?: Reference[];
  /** Date and time of specimen processing. */
  timeDateTime?: string;
  /** The id and the extensions of timeDateTime. */
  _timeDateTime?: Element;
  /** Date and time of specimen processing. */
  timePeriod?: Period;
}
/** Processing and processing step details. */
export const SpecimenProcessing: FhirSchema<SpecimenProcessing> = backbone(
  'SpecimenProcessing',
  'Processing and processing step details.',
  () => ({
    description: one(string, 'Textual description of procedure.'),
    procedure: one(CodeableConcept, 'Indicates the treatment step applied to the specimen.'),
    additive: many(Reference, 'Material used in the processing step. Refers to: Substance.'),
    timeDateTime: one(dateTime, 'Date and time of specimen processing.'),
    timePeriod: one(Period, 'Date and time of specimen processing.'),
  }),
  { choices: { 'time[x]': ['timeDateTime', 'timePeriod'] } }
);

/** Direct container of specimen (tube/slide, etc.). */
export interface SpecimenContainer extends BackboneElement {
  /** Id for the container. */
  identifier?: Identifier[];
  /** Textual description of the container. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Kind of container directly associated with specimen. */
  type?: CodeableConcept;
  /** Container volume or size. */
  capacity?: Quantity;
  /** Quantity of specimen within container. */
  specimenQuantity?: Quantity;
  /** Additive associated with container. Refers to: Substance. */
  additiveCodeableConcept?: CodeableConcept;
  /** Additive associated with container. Refers to: Substance. */
  additiveReference?: Reference;
}
/** Direct container of specimen (tube/slide, etc.). */
export const SpecimenContainer: FhirSchema<SpecimenContainer> = backbone(
  'SpecimenContainer',
  'Direct container of specimen (tube/slide, etc.).',
  () => ({
    identifier: many(Identifier, 'Id for the container.'),
    description: one(string, 'Textual description of the container.'),
    type: one(CodeableConcept, 'Kind of container directly associated with specimen.'),
    capacity: one(Quantity, 'Container volume or size.'),
    specimenQuantity: one(Quantity, 'Quantity of specimen within container.'),
    additiveCodeableConcept: one(
      CodeableConcept,
      'Additive associated with container. Refers to: Substance.'
    ),
    additiveReference: one(Reference, 'Additive associated with container. Refers to: Substance.'),
  }),
  { choices: { 'additive[x]': ['additiveCodeableConcept', 'additiveReference'] } }
);

/** A sample to be used for analysis. */
export interface Specimen extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Specimen';
  /** External Identifier. */
  identifier?: Identifier[];
  /** Identifier assigned by the lab. */
  accessionIdentifier?: Identifier;
  /** The availability of the specimen. */
  status?: 'available' | 'unavailable' | 'unsatisfactory' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Kind of material that forms the specimen. */
  type?: CodeableConcept;
  /** Where the specimen came from. Refers to: Patient, Group, Device, Substance, Location. */
  subject?: Reference;
  /** The time when specimen was received for processing. */
  receivedTime?: string;
  /** The id and the extensions of receivedTime. */
  _receivedTime?: Element;
  /** Specimen from which this specimen originated. Refers to: Specimen. */
  parent?: Reference[];
  /** Why the specimen was collected. Refers to: ServiceRequest. */
  request?: Reference[];
  /** Collection details. */
  collection?: SpecimenCollection;
  /** Processing and processing step details. */
  processing?: SpecimenProcessing[];
  /** Direct container of specimen (tube/slide, etc.). */
  container?: SpecimenContainer[];
  /** State of the specimen. */
  condition?: CodeableConcept[];
  /** Comments. */
  note?: Annotation[];
}
/** A sample to be used for analysis. */
export const Specimen: FhirSchema<Specimen> = domainResource(
  'Specimen',
  'A sample to be used for analysis.',
  () => ({
    identifier: many(Identifier, 'External Identifier.'),
    accessionIdentifier: one(Identifier, 'Identifier assigned by the lab.'),
    status: one(
      oneOf('available', 'unavailable', 'unsatisfactory', 'entered-in-error'),
      'The availability of the specimen.'
    ),
    type: one(CodeableConcept, 'Kind of material that forms the specimen.'),
    subject: one(
      Reference,
      'Where the specimen came from. Refers to: Patient, Group, Device, Substance, Location.'
    ),
    receivedTime: one(dateTime, 'The time when specimen was received for processing.'),
    parent: many(Reference, 'Specimen from which this specimen originated. Refers to: Specimen.'),
    request: many(Reference, 'Why the specimen was collected. Refers to: ServiceRequest.'),
    collection: one(SpecimenCollection, 'Collection details.'),
    processing: many(SpecimenProcessing, 'Processing and processing step details.'),
    container: many(SpecimenContainer, 'Direct container of specimen (tube/slide, etc.).'),
    condition: many(CodeableConcept, 'State of the specimen.'),
    note: many(Annotation, 'Comments.'),
  })
);
