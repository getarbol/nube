// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { many, one } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Population, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Information about the use of the medicinal product in relation to other therapies described as part of the indication. */
export interface MedicinalProductIndicationOtherTherapy extends BackboneElement {
  /** The type of relationship between the medicinal product indication or contraindication and another therapy. */
  therapyRelationshipType: CodeableConcept;
  /** Reference to a specific medication (active substance, medicinal product or class of products) as part of an indication or contraindication. Refers to: MedicinalProduct, Medication, Substance, SubstanceSpecification. */
  medicationCodeableConcept?: CodeableConcept;
  /** Reference to a specific medication (active substance, medicinal product or class of products) as part of an indication or contraindication. Refers to: MedicinalProduct, Medication, Substance, SubstanceSpecification. */
  medicationReference?: Reference;
}
/** Information about the use of the medicinal product in relation to other therapies described as part of the indication. */
export const MedicinalProductIndicationOtherTherapy: FhirSchema<MedicinalProductIndicationOtherTherapy> =
  backbone(
    'MedicinalProductIndicationOtherTherapy',
    'Information about the use of the medicinal product in relation to other therapies described as part of the indication.',
    () => ({
      therapyRelationshipType: one(
        CodeableConcept,
        'The type of relationship between the medicinal product indication or contraindication and another therapy.'
      ),
      medicationCodeableConcept: one(
        CodeableConcept,
        'Reference to a specific medication (active substance, medicinal product or class of products) as part of an indication or contraindication. Refers to: MedicinalProduct, Medication, Substance, SubstanceSpecification.'
      ),
      medicationReference: one(
        Reference,
        'Reference to a specific medication (active substance, medicinal product or class of products) as part of an indication or contraindication. Refers to: MedicinalProduct, Medication, Substance, SubstanceSpecification.'
      ),
    }),
    {
      required: ['therapyRelationshipType'],
      requiredChoices: { 'medication[x]': ['medicationCodeableConcept', 'medicationReference'] },
    }
  );

/** Indication for the Medicinal Product. */
export interface MedicinalProductIndication extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicinalProductIndication';
  /** The medication for which this is an indication. Refers to: MedicinalProduct, Medication. */
  subject?: Reference[];
  /** The disease, symptom or procedure that is the indication for treatment. */
  diseaseSymptomProcedure?: CodeableConcept;
  /** The status of the disease or symptom for which the indication applies. */
  diseaseStatus?: CodeableConcept;
  /** Comorbidity (concurrent condition) or co-infection as part of the indication. */
  comorbidity?: CodeableConcept[];
  /** The intended effect, aim or strategy to be achieved by the indication. */
  intendedEffect?: CodeableConcept;
  /** Timing or duration information as part of the indication. */
  duration?: Quantity;
  /** Information about the use of the medicinal product in relation to other therapies described as part of the indication. */
  otherTherapy?: MedicinalProductIndicationOtherTherapy[];
  /** Describe the undesirable effects of the medicinal product. Refers to: MedicinalProductUndesirableEffect. */
  undesirableEffect?: Reference[];
  /** The population group to which this applies. */
  population?: Population[];
}
/** Indication for the Medicinal Product. */
export const MedicinalProductIndication: FhirSchema<MedicinalProductIndication> = domainResource(
  'MedicinalProductIndication',
  'Indication for the Medicinal Product.',
  () => ({
    subject: many(
      Reference,
      'The medication for which this is an indication. Refers to: MedicinalProduct, Medication.'
    ),
    diseaseSymptomProcedure: one(
      CodeableConcept,
      'The disease, symptom or procedure that is the indication for treatment.'
    ),
    diseaseStatus: one(
      CodeableConcept,
      'The status of the disease or symptom for which the indication applies.'
    ),
    comorbidity: many(
      CodeableConcept,
      'Comorbidity (concurrent condition) or co-infection as part of the indication.'
    ),
    intendedEffect: one(
      CodeableConcept,
      'The intended effect, aim or strategy to be achieved by the indication.'
    ),
    duration: one(Quantity, 'Timing or duration information as part of the indication.'),
    otherTherapy: many(
      MedicinalProductIndicationOtherTherapy,
      'Information about the use of the medicinal product in relation to other therapies described as part of the indication.'
    ),
    undesirableEffect: many(
      Reference,
      'Describe the undesirable effects of the medicinal product. Refers to: MedicinalProductUndesirableEffect.'
    ),
    population: many(Population, 'The population group to which this applies.'),
  })
);
