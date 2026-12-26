// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Quantity, Ratio, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Characteristics e.g. a products onset of action. */
export interface MedicinalProductPharmaceuticalCharacteristics extends BackboneElement {
  /** A coded characteristic. */
  code: CodeableConcept;
  /** The status of characteristic e.g. assigned or pending. */
  status?: CodeableConcept;
}
/** Characteristics e.g. a products onset of action. */
export const MedicinalProductPharmaceuticalCharacteristics: FhirSchema<MedicinalProductPharmaceuticalCharacteristics> =
  backbone(
    'MedicinalProductPharmaceuticalCharacteristics',
    'Characteristics e.g. a products onset of action.',
    () => ({
      code: one(CodeableConcept, 'A coded characteristic.'),
      status: one(CodeableConcept, 'The status of characteristic e.g. assigned or pending.'),
    }),
    { required: ['code'] }
  );

/** A species specific time during which consumption of animal product is not appropriate. */
export interface MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod extends BackboneElement {
  /** Coded expression for the type of tissue for which the withdrawal period applues, e.g. meat, milk. */
  tissue: CodeableConcept;
  /** A value for the time. */
  value: Quantity;
  /** Extra information about the withdrawal period. */
  supportingInformation?: string;
  /** The id and the extensions of supportingInformation. */
  _supportingInformation?: Element;
}
/** A species specific time during which consumption of animal product is not appropriate. */
export const MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod: FhirSchema<MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod> =
  backbone(
    'MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod',
    'A species specific time during which consumption of animal product is not appropriate.',
    () => ({
      tissue: one(
        CodeableConcept,
        'Coded expression for the type of tissue for which the withdrawal period applues, e.g. meat, milk.'
      ),
      value: one(Quantity, 'A value for the time.'),
      supportingInformation: one(string, 'Extra information about the withdrawal period.'),
    }),
    { required: ['tissue', 'value'] }
  );

/** A species for which this route applies. */
export interface MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies extends BackboneElement {
  /** Coded expression for the species. */
  code: CodeableConcept;
  /** A species specific time during which consumption of animal product is not appropriate. */
  withdrawalPeriod?: MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod[];
}
/** A species for which this route applies. */
export const MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies: FhirSchema<MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies> =
  backbone(
    'MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies',
    'A species for which this route applies.',
    () => ({
      code: one(CodeableConcept, 'Coded expression for the species.'),
      withdrawalPeriod: many(
        MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod,
        'A species specific time during which consumption of animal product is not appropriate.'
      ),
    }),
    { required: ['code'] }
  );

/** The path by which the pharmaceutical product is taken into or makes contact with the body. */
export interface MedicinalProductPharmaceuticalRouteOfAdministration extends BackboneElement {
  /** Coded expression for the route. */
  code: CodeableConcept;
  /** The first dose (dose quantity) administered in humans can be specified, for a product under investigation, using a numerical value and its unit of measurement. */
  firstDose?: Quantity;
  /** The maximum single dose that can be administered as per the protocol of a clinical trial can be specified using a numerical value and its unit of measurement. */
  maxSingleDose?: Quantity;
  /** The maximum dose per day (maximum dose quantity to be administered in any one 24-h period) that can be administered as per the protocol referenced in the clinical trial authorisation. */
  maxDosePerDay?: Quantity;
  /** The maximum dose per treatment period that can be administered as per the protocol referenced in the clinical trial authorisation. */
  maxDosePerTreatmentPeriod?: Ratio;
  /** The maximum treatment period during which an Investigational Medicinal Product can be administered as per the protocol referenced in the clinical trial authorisation. */
  maxTreatmentPeriod?: Quantity;
  /** A species for which this route applies. */
  targetSpecies?: MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies[];
}
/** The path by which the pharmaceutical product is taken into or makes contact with the body. */
export const MedicinalProductPharmaceuticalRouteOfAdministration: FhirSchema<MedicinalProductPharmaceuticalRouteOfAdministration> =
  backbone(
    'MedicinalProductPharmaceuticalRouteOfAdministration',
    'The path by which the pharmaceutical product is taken into or makes contact with the body.',
    () => ({
      code: one(CodeableConcept, 'Coded expression for the route.'),
      firstDose: one(
        Quantity,
        'The first dose (dose quantity) administered in humans can be specified, for a product under investigation, using a numerical value and its unit of measurement.'
      ),
      maxSingleDose: one(
        Quantity,
        'The maximum single dose that can be administered as per the protocol of a clinical trial can be specified using a numerical value and its unit of measurement.'
      ),
      maxDosePerDay: one(
        Quantity,
        'The maximum dose per day (maximum dose quantity to be administered in any one 24-h period) that can be administered as per the protocol referenced in the clinical trial authorisation.'
      ),
      maxDosePerTreatmentPeriod: one(
        Ratio,
        'The maximum dose per treatment period that can be administered as per the protocol referenced in the clinical trial authorisation.'
      ),
      maxTreatmentPeriod: one(
        Quantity,
        'The maximum treatment period during which an Investigational Medicinal Product can be administered as per the protocol referenced in the clinical trial authorisation.'
      ),
      targetSpecies: many(
        MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies,
        'A species for which this route applies.'
      ),
    }),
    { required: ['code'] }
  );

/** A pharmaceutical product described in terms of its composition and dose form. */
export interface MedicinalProductPharmaceutical extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicinalProductPharmaceutical';
  /** An identifier for the pharmaceutical medicinal product. */
  identifier?: Identifier[];
  /** The administrable dose form, after necessary reconstitution. */
  administrableDoseForm: CodeableConcept;
  /** Todo. */
  unitOfPresentation?: CodeableConcept;
  /** Ingredient. Refers to: MedicinalProductIngredient. */
  ingredient?: Reference[];
  /** Accompanying device. Refers to: DeviceDefinition. */
  device?: Reference[];
  /** Characteristics e.g. a products onset of action. */
  characteristics?: MedicinalProductPharmaceuticalCharacteristics[];
  /** The path by which the pharmaceutical product is taken into or makes contact with the body. */
  routeOfAdministration: MedicinalProductPharmaceuticalRouteOfAdministration[];
}
/** A pharmaceutical product described in terms of its composition and dose form. */
export const MedicinalProductPharmaceutical: FhirSchema<MedicinalProductPharmaceutical> = domainResource(
  'MedicinalProductPharmaceutical',
  'A pharmaceutical product described in terms of its composition and dose form.',
  () => ({
    identifier: many(Identifier, 'An identifier for the pharmaceutical medicinal product.'),
    administrableDoseForm: one(
      CodeableConcept,
      'The administrable dose form, after necessary reconstitution.'
    ),
    unitOfPresentation: one(CodeableConcept, 'Todo.'),
    ingredient: many(Reference, 'Ingredient. Refers to: MedicinalProductIngredient.'),
    device: many(Reference, 'Accompanying device. Refers to: DeviceDefinition.'),
    characteristics: many(
      MedicinalProductPharmaceuticalCharacteristics,
      'Characteristics e.g. a products onset of action.'
    ),
    routeOfAdministration: many(
      MedicinalProductPharmaceuticalRouteOfAdministration,
      'The path by which the pharmaceutical product is taken into or makes contact with the body.'
    ),
  }),
  { required: ['administrableDoseForm', 'routeOfAdministration'] }
);
