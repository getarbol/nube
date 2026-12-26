// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { canonical, dateTime, decimal, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Annotation,
  CodeableConcept,
  Identifier,
  Money,
  Period,
  Quantity,
  Reference,
  Timing,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Who performed charged service. */
export interface ChargeItemPerformer extends BackboneElement {
  /** What type of performance was done. */
  function?: CodeableConcept;
  /** Individual who was performing. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, Patient, Device, RelatedPerson. */
  actor: Reference;
}
/** Who performed charged service. */
export const ChargeItemPerformer: FhirSchema<ChargeItemPerformer> = backbone(
  'ChargeItemPerformer',
  'Who performed charged service.',
  () => ({
    function: one(CodeableConcept, 'What type of performance was done.'),
    actor: one(
      Reference,
      'Individual who was performing. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, Patient, Device, RelatedPerson.'
    ),
  }),
  { required: ['actor'] }
);

/** The resource ChargeItem describes the provision of healthcare provider products for a certain patient, therefore referring not only to the product, but containing in addition details of the provision, like date, time, amounts and participating organizations and persons. */
export interface ChargeItem extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ChargeItem';
  /** Business Identifier for item. */
  identifier?: Identifier[];
  /** Defining information about the code of this charge item. */
  definitionUri?: string[];
  /** The id and the extensions of definitionUri. */
  _definitionUri?: (Element | null)[];
  /** Resource defining the code of this ChargeItem. Refers to: ChargeItemDefinition. */
  definitionCanonical?: string[];
  /** The id and the extensions of definitionCanonical. */
  _definitionCanonical?: (Element | null)[];
  /** The current state of the ChargeItem. */
  status: 'planned' | 'billable' | 'not-billable' | 'aborted' | 'billed' | 'entered-in-error' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Part of referenced ChargeItem. Refers to: ChargeItem. */
  partOf?: Reference[];
  /** A code that identifies the charge, like a billing code. */
  code: CodeableConcept;
  /** Individual service was done for/to. Refers to: Patient, Group. */
  subject: Reference;
  /** Encounter / Episode associated with event. Refers to: Encounter, EpisodeOfCare. */
  context?: Reference;
  /** When the charged service was applied. */
  occurrenceDateTime?: string;
  /** The id and the extensions of occurrenceDateTime. */
  _occurrenceDateTime?: Element;
  /** When the charged service was applied. */
  occurrencePeriod?: Period;
  /** When the charged service was applied. */
  occurrenceTiming?: Timing;
  /** Who performed charged service. */
  performer?: ChargeItemPerformer[];
  /** Organization providing the charged service. Refers to: Organization. */
  performingOrganization?: Reference;
  /** Organization requesting the charged service. Refers to: Organization. */
  requestingOrganization?: Reference;
  /** Organization that has ownership of the (potential, future) revenue. Refers to: Organization. */
  costCenter?: Reference;
  /** Quantity of which the charge item has been serviced. */
  quantity?: Quantity;
  /** Anatomical location, if relevant. */
  bodysite?: CodeableConcept[];
  /** Factor overriding the associated rules. */
  factorOverride?: number;
  /** The id and the extensions of factorOverride. */
  _factorOverride?: Element;
  /** Price overriding the associated rules. */
  priceOverride?: Money;
  /** Reason for overriding the list price/factor. */
  overrideReason?: string;
  /** The id and the extensions of overrideReason. */
  _overrideReason?: Element;
  /** Individual who was entering. Refers to: Practitioner, PractitionerRole, Organization, Patient, Device, RelatedPerson. */
  enterer?: Reference;
  /** Date the charge item was entered. */
  enteredDate?: string;
  /** The id and the extensions of enteredDate. */
  _enteredDate?: Element;
  /** Why was the charged service rendered? */
  reason?: CodeableConcept[];
  /** Which rendered service is being charged? Refers to: DiagnosticReport, ImagingStudy, Immunization, MedicationAdministration, MedicationDispense, Observation, Procedure, SupplyDelivery. */
  service?: Reference[];
  /** Product charged. Refers to: Device, Medication, Substance. */
  productReference?: Reference;
  /** Product charged. Refers to: Device, Medication, Substance. */
  productCodeableConcept?: CodeableConcept;
  /** Account to place this charge. Refers to: Account. */
  account?: Reference[];
  /** Comments made about the ChargeItem. */
  note?: Annotation[];
  /** Further information supporting this charge. */
  supportingInformation?: Reference[];
}
/** The resource ChargeItem describes the provision of healthcare provider products for a certain patient, therefore referring not only to the product, but containing in addition details of the provision, like date, time, amounts and participating organizations and persons. */
export const ChargeItem: FhirSchema<ChargeItem> = domainResource(
  'ChargeItem',
  'The resource ChargeItem describes the provision of healthcare provider products for a certain patient, therefore referring not only to the product, but containing in addition details of the provision, like date, time, amounts and participating organizations and persons.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for item.'),
    definitionUri: many(uri, 'Defining information about the code of this charge item.'),
    definitionCanonical: many(
      canonical,
      'Resource defining the code of this ChargeItem. Refers to: ChargeItemDefinition.'
    ),
    status: one(
      oneOf('planned', 'billable', 'not-billable', 'aborted', 'billed', 'entered-in-error', 'unknown'),
      'The current state of the ChargeItem.'
    ),
    partOf: many(Reference, 'Part of referenced ChargeItem. Refers to: ChargeItem.'),
    code: one(CodeableConcept, 'A code that identifies the charge, like a billing code.'),
    subject: one(Reference, 'Individual service was done for/to. Refers to: Patient, Group.'),
    context: one(
      Reference,
      'Encounter / Episode associated with event. Refers to: Encounter, EpisodeOfCare.'
    ),
    occurrenceDateTime: one(dateTime, 'When the charged service was applied.'),
    occurrencePeriod: one(Period, 'When the charged service was applied.'),
    occurrenceTiming: one(Timing, 'When the charged service was applied.'),
    performer: many(ChargeItemPerformer, 'Who performed charged service.'),
    performingOrganization: one(
      Reference,
      'Organization providing the charged service. Refers to: Organization.'
    ),
    requestingOrganization: one(
      Reference,
      'Organization requesting the charged service. Refers to: Organization.'
    ),
    costCenter: one(
      Reference,
      'Organization that has ownership of the (potential, future) revenue. Refers to: Organization.'
    ),
    quantity: one(Quantity, 'Quantity of which the charge item has been serviced.'),
    bodysite: many(CodeableConcept, 'Anatomical location, if relevant.'),
    factorOverride: one(decimal, 'Factor overriding the associated rules.'),
    priceOverride: one(Money, 'Price overriding the associated rules.'),
    overrideReason: one(string, 'Reason for overriding the list price/factor.'),
    enterer: one(
      Reference,
      'Individual who was entering. Refers to: Practitioner, PractitionerRole, Organization, Patient, Device, RelatedPerson.'
    ),
    enteredDate: one(dateTime, 'Date the charge item was entered.'),
    reason: many(CodeableConcept, 'Why was the charged service rendered?'),
    service: many(
      Reference,
      'Which rendered service is being charged? Refers to: DiagnosticReport, ImagingStudy, Immunization, MedicationAdministration, MedicationDispense, Observation, Procedure, SupplyDelivery.'
    ),
    productReference: one(Reference, 'Product charged. Refers to: Device, Medication, Substance.'),
    productCodeableConcept: one(
      CodeableConcept,
      'Product charged. Refers to: Device, Medication, Substance.'
    ),
    account: many(Reference, 'Account to place this charge. Refers to: Account.'),
    note: many(Annotation, 'Comments made about the ChargeItem.'),
    supportingInformation: many(Reference, 'Further information supporting this charge.'),
  }),
  {
    required: ['status', 'code', 'subject'],
    choices: {
      'occurrence[x]': ['occurrenceDateTime', 'occurrencePeriod', 'occurrenceTiming'],
      'product[x]': ['productReference', 'productCodeableConcept'],
    },
  }
);
