// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, dateTime, many, one, oneOf, unsignedInt, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Dosage, Identifier, Period, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** First fill details. */
export interface MedicationRequestDispenseRequestInitialFill extends BackboneElement {
  /** First fill quantity. */
  quantity?: Quantity;
  /** First fill duration. */
  duration?: Quantity;
}
/** First fill details. */
export const MedicationRequestDispenseRequestInitialFill: FhirSchema<MedicationRequestDispenseRequestInitialFill> =
  backbone('MedicationRequestDispenseRequestInitialFill', 'First fill details.', () => ({
    quantity: one(Quantity, 'First fill quantity.'),
    duration: one(Quantity, 'First fill duration.'),
  }));

/** Medication supply authorization. */
export interface MedicationRequestDispenseRequest extends BackboneElement {
  /** First fill details. */
  initialFill?: MedicationRequestDispenseRequestInitialFill;
  /** Minimum period of time between dispenses. */
  dispenseInterval?: Quantity;
  /** Time period supply is authorized for. */
  validityPeriod?: Period;
  /** Number of refills authorized. */
  numberOfRepeatsAllowed?: number;
  /** The id and the extensions of numberOfRepeatsAllowed. */
  _numberOfRepeatsAllowed?: Element;
  /** Amount of medication to supply per dispense. */
  quantity?: Quantity;
  /** Number of days supply per dispense. */
  expectedSupplyDuration?: Quantity;
  /** Intended dispenser. Refers to: Organization. */
  performer?: Reference;
}
/** Medication supply authorization. */
export const MedicationRequestDispenseRequest: FhirSchema<MedicationRequestDispenseRequest> = backbone(
  'MedicationRequestDispenseRequest',
  'Medication supply authorization.',
  () => ({
    initialFill: one(MedicationRequestDispenseRequestInitialFill, 'First fill details.'),
    dispenseInterval: one(Quantity, 'Minimum period of time between dispenses.'),
    validityPeriod: one(Period, 'Time period supply is authorized for.'),
    numberOfRepeatsAllowed: one(unsignedInt, 'Number of refills authorized.'),
    quantity: one(Quantity, 'Amount of medication to supply per dispense.'),
    expectedSupplyDuration: one(Quantity, 'Number of days supply per dispense.'),
    performer: one(Reference, 'Intended dispenser. Refers to: Organization.'),
  })
);

/** Any restrictions on medication substitution. */
export interface MedicationRequestSubstitution extends BackboneElement {
  /** Whether substitution is allowed or not. */
  allowedBoolean?: boolean;
  /** The id and the extensions of allowedBoolean. */
  _allowedBoolean?: Element;
  /** Whether substitution is allowed or not. */
  allowedCodeableConcept?: CodeableConcept;
  /** Why should (not) substitution be made. */
  reason?: CodeableConcept;
}
/** Any restrictions on medication substitution. */
export const MedicationRequestSubstitution: FhirSchema<MedicationRequestSubstitution> = backbone(
  'MedicationRequestSubstitution',
  'Any restrictions on medication substitution.',
  () => ({
    allowedBoolean: one(boolean, 'Whether substitution is allowed or not.'),
    allowedCodeableConcept: one(CodeableConcept, 'Whether substitution is allowed or not.'),
    reason: one(CodeableConcept, 'Why should (not) substitution be made.'),
  }),
  { requiredChoices: { 'allowed[x]': ['allowedBoolean', 'allowedCodeableConcept'] } }
);

/** An order or request for both supply of the medication and the instructions for administration of the medication to a patient. */
export interface MedicationRequest extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicationRequest';
  /** External ids for this request. */
  identifier?: Identifier[];
  /** A code specifying the current state of the order. */
  status:
    | 'active'
    | 'on-hold'
    | 'cancelled'
    | 'completed'
    | 'entered-in-error'
    | 'stopped'
    | 'draft'
    | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason for current status. */
  statusReason?: CodeableConcept;
  /** Whether the request is a proposal, plan, or an original order. */
  intent:
    | 'proposal'
    | 'plan'
    | 'order'
    | 'original-order'
    | 'reflex-order'
    | 'filler-order'
    | 'instance-order'
    | 'option';
  /** The id and the extensions of intent. */
  _intent?: Element;
  /** Type of medication usage. */
  category?: CodeableConcept[];
  /** Indicates how quickly the Medication Request should be addressed with respect to other requests. */
  priority?: 'routine' | 'urgent' | 'asap' | 'stat';
  /** The id and the extensions of priority. */
  _priority?: Element;
  /** True if request is prohibiting action. */
  doNotPerform?: boolean;
  /** The id and the extensions of doNotPerform. */
  _doNotPerform?: Element;
  /** Reported rather than primary record. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization. */
  reportedBoolean?: boolean;
  /** The id and the extensions of reportedBoolean. */
  _reportedBoolean?: Element;
  /** Reported rather than primary record. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization. */
  reportedReference?: Reference;
  /** Medication to be taken. Refers to: Medication. */
  medicationCodeableConcept?: CodeableConcept;
  /** Medication to be taken. Refers to: Medication. */
  medicationReference?: Reference;
  /** Who or group medication request is for. Refers to: Patient, Group. */
  subject: Reference;
  /** Encounter created as part of encounter/admission/stay. Refers to: Encounter. */
  encounter?: Reference;
  /** Information to support ordering of the medication. */
  supportingInformation?: Reference[];
  /** When request was initially authored. */
  authoredOn?: string;
  /** The id and the extensions of authoredOn. */
  _authoredOn?: Element;
  /** Who/What requested the Request. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device. */
  requester?: Reference;
  /** Intended performer of administration. Refers to: Practitioner, PractitionerRole, Organization, Patient, Device, RelatedPerson, CareTeam. */
  performer?: Reference;
  /** Desired kind of performer of the medication administration. */
  performerType?: CodeableConcept;
  /** Person who entered the request. Refers to: Practitioner, PractitionerRole. */
  recorder?: Reference;
  /** Reason or indication for ordering or not ordering the medication. */
  reasonCode?: CodeableConcept[];
  /** Condition or observation that supports why the prescription is being written. Refers to: Condition, Observation. */
  reasonReference?: Reference[];
  /** Instantiates FHIR protocol or definition. */
  instantiatesCanonical?: string[];
  /** The id and the extensions of instantiatesCanonical. */
  _instantiatesCanonical?: (Element | null)[];
  /** Instantiates external protocol or definition. */
  instantiatesUri?: string[];
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: (Element | null)[];
  /** What request fulfills. Refers to: CarePlan, MedicationRequest, ServiceRequest, ImmunizationRecommendation. */
  basedOn?: Reference[];
  /** Composite request this is part of. */
  groupIdentifier?: Identifier;
  /** Overall pattern of medication administration. */
  courseOfTherapyType?: CodeableConcept;
  /** Associated insurance coverage. Refers to: Coverage, ClaimResponse. */
  insurance?: Reference[];
  /** Information about the prescription. */
  note?: Annotation[];
  /** How the medication should be taken. */
  dosageInstruction?: Dosage[];
  /** Medication supply authorization. */
  dispenseRequest?: MedicationRequestDispenseRequest;
  /** Any restrictions on medication substitution. */
  substitution?: MedicationRequestSubstitution;
  /** An order/prescription that is being replaced. Refers to: MedicationRequest. */
  priorPrescription?: Reference;
  /** Clinical Issue with action. Refers to: DetectedIssue. */
  detectedIssue?: Reference[];
  /** A list of events of interest in the lifecycle. Refers to: Provenance. */
  eventHistory?: Reference[];
}
/** An order or request for both supply of the medication and the instructions for administration of the medication to a patient. */
export const MedicationRequest: FhirSchema<MedicationRequest> = domainResource(
  'MedicationRequest',
  'An order or request for both supply of the medication and the instructions for administration of the medication to a patient.',
  () => ({
    identifier: many(Identifier, 'External ids for this request.'),
    status: one(
      oneOf('active', 'on-hold', 'cancelled', 'completed', 'entered-in-error', 'stopped', 'draft', 'unknown'),
      'A code specifying the current state of the order.'
    ),
    statusReason: one(CodeableConcept, 'Reason for current status.'),
    intent: one(
      oneOf(
        'proposal',
        'plan',
        'order',
        'original-order',
        'reflex-order',
        'filler-order',
        'instance-order',
        'option'
      ),
      'Whether the request is a proposal, plan, or an original order.'
    ),
    category: many(CodeableConcept, 'Type of medication usage.'),
    priority: one(
      oneOf('routine', 'urgent', 'asap', 'stat'),
      'Indicates how quickly the Medication Request should be addressed with respect to other requests.'
    ),
    doNotPerform: one(boolean, 'True if request is prohibiting action.'),
    reportedBoolean: one(
      boolean,
      'Reported rather than primary record. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization.'
    ),
    reportedReference: one(
      Reference,
      'Reported rather than primary record. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization.'
    ),
    medicationCodeableConcept: one(CodeableConcept, 'Medication to be taken. Refers to: Medication.'),
    medicationReference: one(Reference, 'Medication to be taken. Refers to: Medication.'),
    subject: one(Reference, 'Who or group medication request is for. Refers to: Patient, Group.'),
    encounter: one(Reference, 'Encounter created as part of encounter/admission/stay. Refers to: Encounter.'),
    supportingInformation: many(Reference, 'Information to support ordering of the medication.'),
    authoredOn: one(dateTime, 'When request was initially authored.'),
    requester: one(
      Reference,
      'Who/What requested the Request. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device.'
    ),
    performer: one(
      Reference,
      'Intended performer of administration. Refers to: Practitioner, PractitionerRole, Organization, Patient, Device, RelatedPerson, CareTeam.'
    ),
    performerType: one(CodeableConcept, 'Desired kind of performer of the medication administration.'),
    recorder: one(Reference, 'Person who entered the request. Refers to: Practitioner, PractitionerRole.'),
    reasonCode: many(CodeableConcept, 'Reason or indication for ordering or not ordering the medication.'),
    reasonReference: many(
      Reference,
      'Condition or observation that supports why the prescription is being written. Refers to: Condition, Observation.'
    ),
    instantiatesCanonical: many(canonical, 'Instantiates FHIR protocol or definition.'),
    instantiatesUri: many(uri, 'Instantiates external protocol or definition.'),
    basedOn: many(
      Reference,
      'What request fulfills. Refers to: CarePlan, MedicationRequest, ServiceRequest, ImmunizationRecommendation.'
    ),
    groupIdentifier: one(Identifier, 'Composite request this is part of.'),
    courseOfTherapyType: one(CodeableConcept, 'Overall pattern of medication administration.'),
    insurance: many(Reference, 'Associated insurance coverage. Refers to: Coverage, ClaimResponse.'),
    note: many(Annotation, 'Information about the prescription.'),
    dosageInstruction: many(Dosage, 'How the medication should be taken.'),
    dispenseRequest: one(MedicationRequestDispenseRequest, 'Medication supply authorization.'),
    substitution: one(MedicationRequestSubstitution, 'Any restrictions on medication substitution.'),
    priorPrescription: one(
      Reference,
      'An order/prescription that is being replaced. Refers to: MedicationRequest.'
    ),
    detectedIssue: many(Reference, 'Clinical Issue with action. Refers to: DetectedIssue.'),
    eventHistory: many(Reference, 'A list of events of interest in the lifecycle. Refers to: Provenance.'),
  }),
  {
    required: ['status', 'intent', 'subject'],
    choices: { 'reported[x]': ['reportedBoolean', 'reportedReference'] },
    requiredChoices: { 'medication[x]': ['medicationCodeableConcept', 'medicationReference'] },
  }
);
