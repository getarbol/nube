// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Quantity, Range, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Additive associated with container. */
export interface SpecimenDefinitionTypeTestedContainerAdditive extends BackboneElement {
  /** Additive associated with container. Refers to: Substance. */
  additiveCodeableConcept?: CodeableConcept;
  /** Additive associated with container. Refers to: Substance. */
  additiveReference?: Reference;
}
/** Additive associated with container. */
export const SpecimenDefinitionTypeTestedContainerAdditive: FhirSchema<SpecimenDefinitionTypeTestedContainerAdditive> =
  backbone(
    'SpecimenDefinitionTypeTestedContainerAdditive',
    'Additive associated with container.',
    () => ({
      additiveCodeableConcept: one(
        CodeableConcept,
        'Additive associated with container. Refers to: Substance.'
      ),
      additiveReference: one(Reference, 'Additive associated with container. Refers to: Substance.'),
    }),
    { requiredChoices: { 'additive[x]': ['additiveCodeableConcept', 'additiveReference'] } }
  );

/** The specimen's container. */
export interface SpecimenDefinitionTypeTestedContainer extends BackboneElement {
  /** Container material. */
  material?: CodeableConcept;
  /** Kind of container associated with the kind of specimen. */
  type?: CodeableConcept;
  /** Color of container cap. */
  cap?: CodeableConcept;
  /** Container description. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Container capacity. */
  capacity?: Quantity;
  /** Minimum volume. */
  minimumVolumeQuantity?: Quantity;
  /** Minimum volume. */
  minimumVolumeString?: string;
  /** The id and the extensions of minimumVolumeString. */
  _minimumVolumeString?: Element;
  /** Additive associated with container. */
  additive?: SpecimenDefinitionTypeTestedContainerAdditive[];
  /** Specimen container preparation. */
  preparation?: string;
  /** The id and the extensions of preparation. */
  _preparation?: Element;
}
/** The specimen's container. */
export const SpecimenDefinitionTypeTestedContainer: FhirSchema<SpecimenDefinitionTypeTestedContainer> =
  backbone(
    'SpecimenDefinitionTypeTestedContainer',
    "The specimen's container.",
    () => ({
      material: one(CodeableConcept, 'Container material.'),
      type: one(CodeableConcept, 'Kind of container associated with the kind of specimen.'),
      cap: one(CodeableConcept, 'Color of container cap.'),
      description: one(string, 'Container description.'),
      capacity: one(Quantity, 'Container capacity.'),
      minimumVolumeQuantity: one(Quantity, 'Minimum volume.'),
      minimumVolumeString: one(string, 'Minimum volume.'),
      additive: many(SpecimenDefinitionTypeTestedContainerAdditive, 'Additive associated with container.'),
      preparation: one(string, 'Specimen container preparation.'),
    }),
    { choices: { 'minimumVolume[x]': ['minimumVolumeQuantity', 'minimumVolumeString'] } }
  );

/** Specimen handling before testing. */
export interface SpecimenDefinitionTypeTestedHandling extends BackboneElement {
  /** Temperature qualifier. */
  temperatureQualifier?: CodeableConcept;
  /** Temperature range. */
  temperatureRange?: Range;
  /** Maximum preservation time. */
  maxDuration?: Quantity;
  /** Preservation instruction. */
  instruction?: string;
  /** The id and the extensions of instruction. */
  _instruction?: Element;
}
/** Specimen handling before testing. */
export const SpecimenDefinitionTypeTestedHandling: FhirSchema<SpecimenDefinitionTypeTestedHandling> =
  backbone('SpecimenDefinitionTypeTestedHandling', 'Specimen handling before testing.', () => ({
    temperatureQualifier: one(CodeableConcept, 'Temperature qualifier.'),
    temperatureRange: one(Range, 'Temperature range.'),
    maxDuration: one(Quantity, 'Maximum preservation time.'),
    instruction: one(string, 'Preservation instruction.'),
  }));

/** Specimen in container intended for testing by lab. */
export interface SpecimenDefinitionTypeTested extends BackboneElement {
  /** Primary or secondary specimen. */
  isDerived?: boolean;
  /** The id and the extensions of isDerived. */
  _isDerived?: Element;
  /** Type of intended specimen. */
  type?: CodeableConcept;
  /** The preference for this type of conditioned specimen. */
  preference: 'preferred' | 'alternate';
  /** The id and the extensions of preference. */
  _preference?: Element;
  /** The specimen's container. */
  container?: SpecimenDefinitionTypeTestedContainer;
  /** Specimen requirements. */
  requirement?: string;
  /** The id and the extensions of requirement. */
  _requirement?: Element;
  /** Specimen retention time. */
  retentionTime?: Quantity;
  /** Rejection criterion. */
  rejectionCriterion?: CodeableConcept[];
  /** Specimen handling before testing. */
  handling?: SpecimenDefinitionTypeTestedHandling[];
}
/** Specimen in container intended for testing by lab. */
export const SpecimenDefinitionTypeTested: FhirSchema<SpecimenDefinitionTypeTested> = backbone(
  'SpecimenDefinitionTypeTested',
  'Specimen in container intended for testing by lab.',
  () => ({
    isDerived: one(boolean, 'Primary or secondary specimen.'),
    type: one(CodeableConcept, 'Type of intended specimen.'),
    preference: one(oneOf('preferred', 'alternate'), 'The preference for this type of conditioned specimen.'),
    container: one(SpecimenDefinitionTypeTestedContainer, "The specimen's container."),
    requirement: one(string, 'Specimen requirements.'),
    retentionTime: one(Quantity, 'Specimen retention time.'),
    rejectionCriterion: many(CodeableConcept, 'Rejection criterion.'),
    handling: many(SpecimenDefinitionTypeTestedHandling, 'Specimen handling before testing.'),
  }),
  { required: ['preference'] }
);

/** A kind of specimen with associated set of requirements. */
export interface SpecimenDefinition extends DomainResource {
  /** Which resource it is. */
  resourceType: 'SpecimenDefinition';
  /** Business identifier of a kind of specimen. */
  identifier?: Identifier;
  /** Kind of material to collect. */
  typeCollected?: CodeableConcept;
  /** Patient preparation for collection. */
  patientPreparation?: CodeableConcept[];
  /** Time aspect for collection. */
  timeAspect?: string;
  /** The id and the extensions of timeAspect. */
  _timeAspect?: Element;
  /** Specimen collection procedure. */
  collection?: CodeableConcept[];
  /** Specimen in container intended for testing by lab. */
  typeTested?: SpecimenDefinitionTypeTested[];
}
/** A kind of specimen with associated set of requirements. */
export const SpecimenDefinition: FhirSchema<SpecimenDefinition> = domainResource(
  'SpecimenDefinition',
  'A kind of specimen with associated set of requirements.',
  () => ({
    identifier: one(Identifier, 'Business identifier of a kind of specimen.'),
    typeCollected: one(CodeableConcept, 'Kind of material to collect.'),
    patientPreparation: many(CodeableConcept, 'Patient preparation for collection.'),
    timeAspect: one(string, 'Time aspect for collection.'),
    collection: many(CodeableConcept, 'Specimen collection procedure.'),
    typeTested: many(SpecimenDefinitionTypeTested, 'Specimen in container intended for testing by lab.'),
  })
);
