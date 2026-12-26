// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Quantity, Range, Reference } from './datatypes';

/** Additive associated with container. */
export type SpecimenDefinitionTypeTestedContainerAdditive = R4.SpecimenDefinitionTypeTestedContainerAdditive;
export const SpecimenDefinitionTypeTestedContainerAdditive: FhirSchema<SpecimenDefinitionTypeTestedContainerAdditive> = backbone("SpecimenDefinitionTypeTestedContainerAdditive", "Additive associated with container.", () => ({
  additiveCodeableConcept: one(CodeableConcept, "Additive associated with container. Refers to: Substance."),
  additiveReference: one(Reference, "Additive associated with container. Refers to: Substance."),
}), { requiredChoices: { "additive[x]": ["additiveCodeableConcept", "additiveReference"] } });

/** The specimen's container. */
export type SpecimenDefinitionTypeTestedContainer = R4.SpecimenDefinitionTypeTestedContainer;
export const SpecimenDefinitionTypeTestedContainer: FhirSchema<SpecimenDefinitionTypeTestedContainer> = backbone("SpecimenDefinitionTypeTestedContainer", "The specimen's container.", () => ({
  material: one(CodeableConcept, "Container material."),
  type: one(CodeableConcept, "Kind of container associated with the kind of specimen."),
  cap: one(CodeableConcept, "Color of container cap."),
  description: one(string, "Container description."),
  capacity: one(Quantity, "Container capacity."),
  minimumVolumeQuantity: one(Quantity, "Minimum volume."),
  minimumVolumeString: one(string, "Minimum volume."),
  additive: many(SpecimenDefinitionTypeTestedContainerAdditive, "Additive associated with container."),
  preparation: one(string, "Specimen container preparation."),
}), { choices: { "minimumVolume[x]": ["minimumVolumeQuantity", "minimumVolumeString"] } });

/** Specimen handling before testing. */
export type SpecimenDefinitionTypeTestedHandling = R4.SpecimenDefinitionTypeTestedHandling;
export const SpecimenDefinitionTypeTestedHandling: FhirSchema<SpecimenDefinitionTypeTestedHandling> = backbone("SpecimenDefinitionTypeTestedHandling", "Specimen handling before testing.", () => ({
  temperatureQualifier: one(CodeableConcept, "Temperature qualifier."),
  temperatureRange: one(Range, "Temperature range."),
  maxDuration: one(Quantity, "Maximum preservation time."),
  instruction: one(string, "Preservation instruction."),
}));

/** Specimen in container intended for testing by lab. */
export type SpecimenDefinitionTypeTested = R4.SpecimenDefinitionTypeTested;
export const SpecimenDefinitionTypeTested: FhirSchema<SpecimenDefinitionTypeTested> = backbone("SpecimenDefinitionTypeTested", "Specimen in container intended for testing by lab.", () => ({
  isDerived: one(boolean, "Primary or secondary specimen."),
  type: one(CodeableConcept, "Type of intended specimen."),
  preference: one(oneOf("preferred", "alternate"), "The preference for this type of conditioned specimen."),
  container: one(SpecimenDefinitionTypeTestedContainer, "The specimen's container."),
  requirement: one(string, "Specimen requirements."),
  retentionTime: one(Quantity, "Specimen retention time."),
  rejectionCriterion: many(CodeableConcept, "Rejection criterion."),
  handling: many(SpecimenDefinitionTypeTestedHandling, "Specimen handling before testing."),
}), { required: ["preference"] });

/** A kind of specimen with associated set of requirements. */
export type SpecimenDefinition = R4.SpecimenDefinition;
export const SpecimenDefinition: FhirSchema<SpecimenDefinition> = domainResource("SpecimenDefinition", "A kind of specimen with associated set of requirements.", () => ({
  identifier: one(Identifier, "Business identifier of a kind of specimen."),
  typeCollected: one(CodeableConcept, "Kind of material to collect."),
  patientPreparation: many(CodeableConcept, "Patient preparation for collection."),
  timeAspect: one(string, "Time aspect for collection."),
  collection: many(CodeableConcept, "Specimen collection procedure."),
  typeTested: many(SpecimenDefinitionTypeTested, "Specimen in container intended for testing by lab."),
}));

