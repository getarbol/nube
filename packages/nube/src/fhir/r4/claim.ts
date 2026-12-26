// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, dateTime, decimal, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Address,
  Attachment,
  CodeableConcept,
  Identifier,
  Money,
  Period,
  Quantity,
  Reference,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Prior or corollary claims. */
export interface ClaimRelated extends BackboneElement {
  /** Reference to the related claim. Refers to: Claim. */
  claim?: Reference;
  /** How the reference claim is related. */
  relationship?: CodeableConcept;
  /** File or case reference. */
  reference?: Identifier;
}
/** Prior or corollary claims. */
export const ClaimRelated: FhirSchema<ClaimRelated> = backbone(
  'ClaimRelated',
  'Prior or corollary claims.',
  () => ({
    claim: one(Reference, 'Reference to the related claim. Refers to: Claim.'),
    relationship: one(CodeableConcept, 'How the reference claim is related.'),
    reference: one(Identifier, 'File or case reference.'),
  })
);

/** Recipient of benefits payable. */
export interface ClaimPayee extends BackboneElement {
  /** Category of recipient. */
  type: CodeableConcept;
  /** Recipient reference. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson. */
  party?: Reference;
}
/** Recipient of benefits payable. */
export const ClaimPayee: FhirSchema<ClaimPayee> = backbone(
  'ClaimPayee',
  'Recipient of benefits payable.',
  () => ({
    type: one(CodeableConcept, 'Category of recipient.'),
    party: one(
      Reference,
      'Recipient reference. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson.'
    ),
  }),
  { required: ['type'] }
);

/** Members of the care team. */
export interface ClaimCareTeam extends BackboneElement {
  /** Order of care team. */
  sequence: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Practitioner or organization. Refers to: Practitioner, PractitionerRole, Organization. */
  provider: Reference;
  /** Indicator of the lead practitioner. */
  responsible?: boolean;
  /** The id and the extensions of responsible. */
  _responsible?: Element;
  /** Function within the team. */
  role?: CodeableConcept;
  /** Practitioner credential or specialization. */
  qualification?: CodeableConcept;
}
/** Members of the care team. */
export const ClaimCareTeam: FhirSchema<ClaimCareTeam> = backbone(
  'ClaimCareTeam',
  'Members of the care team.',
  () => ({
    sequence: one(positiveInt, 'Order of care team.'),
    provider: one(
      Reference,
      'Practitioner or organization. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    responsible: one(boolean, 'Indicator of the lead practitioner.'),
    role: one(CodeableConcept, 'Function within the team.'),
    qualification: one(CodeableConcept, 'Practitioner credential or specialization.'),
  }),
  { required: ['sequence', 'provider'] }
);

/** Supporting information. */
export interface ClaimSupportingInfo extends BackboneElement {
  /** Information instance identifier. */
  sequence: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Classification of the supplied information. */
  category: CodeableConcept;
  /** Type of information. */
  code?: CodeableConcept;
  /** When it occurred. */
  timingDate?: string;
  /** The id and the extensions of timingDate. */
  _timingDate?: Element;
  /** When it occurred. */
  timingPeriod?: Period;
  /** Data to be provided. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Data to be provided. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Data to be provided. */
  valueQuantity?: Quantity;
  /** Data to be provided. */
  valueAttachment?: Attachment;
  /** Data to be provided. */
  valueReference?: Reference;
  /** Explanation for the information. */
  reason?: CodeableConcept;
}
/** Supporting information. */
export const ClaimSupportingInfo: FhirSchema<ClaimSupportingInfo> = backbone(
  'ClaimSupportingInfo',
  'Supporting information.',
  () => ({
    sequence: one(positiveInt, 'Information instance identifier.'),
    category: one(CodeableConcept, 'Classification of the supplied information.'),
    code: one(CodeableConcept, 'Type of information.'),
    timingDate: one(date, 'When it occurred.'),
    timingPeriod: one(Period, 'When it occurred.'),
    valueBoolean: one(boolean, 'Data to be provided.'),
    valueString: one(string, 'Data to be provided.'),
    valueQuantity: one(Quantity, 'Data to be provided.'),
    valueAttachment: one(Attachment, 'Data to be provided.'),
    valueReference: one(Reference, 'Data to be provided.'),
    reason: one(CodeableConcept, 'Explanation for the information.'),
  }),
  {
    required: ['sequence', 'category'],
    choices: {
      'timing[x]': ['timingDate', 'timingPeriod'],
      'value[x]': ['valueBoolean', 'valueString', 'valueQuantity', 'valueAttachment', 'valueReference'],
    },
  }
);

/** Pertinent diagnosis information. */
export interface ClaimDiagnosis extends BackboneElement {
  /** Diagnosis instance identifier. */
  sequence: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Nature of illness or problem. Refers to: Condition. */
  diagnosisCodeableConcept?: CodeableConcept;
  /** Nature of illness or problem. Refers to: Condition. */
  diagnosisReference?: Reference;
  /** Timing or nature of the diagnosis. */
  type?: CodeableConcept[];
  /** Present on admission. */
  onAdmission?: CodeableConcept;
  /** Package billing code. */
  packageCode?: CodeableConcept;
}
/** Pertinent diagnosis information. */
export const ClaimDiagnosis: FhirSchema<ClaimDiagnosis> = backbone(
  'ClaimDiagnosis',
  'Pertinent diagnosis information.',
  () => ({
    sequence: one(positiveInt, 'Diagnosis instance identifier.'),
    diagnosisCodeableConcept: one(CodeableConcept, 'Nature of illness or problem. Refers to: Condition.'),
    diagnosisReference: one(Reference, 'Nature of illness or problem. Refers to: Condition.'),
    type: many(CodeableConcept, 'Timing or nature of the diagnosis.'),
    onAdmission: one(CodeableConcept, 'Present on admission.'),
    packageCode: one(CodeableConcept, 'Package billing code.'),
  }),
  {
    required: ['sequence'],
    requiredChoices: { 'diagnosis[x]': ['diagnosisCodeableConcept', 'diagnosisReference'] },
  }
);

/** Clinical procedures performed. */
export interface ClaimProcedure extends BackboneElement {
  /** Procedure instance identifier. */
  sequence: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Category of Procedure. */
  type?: CodeableConcept[];
  /** When the procedure was performed. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Specific clinical procedure. Refers to: Procedure. */
  procedureCodeableConcept?: CodeableConcept;
  /** Specific clinical procedure. Refers to: Procedure. */
  procedureReference?: Reference;
  /** Unique device identifier. Refers to: Device. */
  udi?: Reference[];
}
/** Clinical procedures performed. */
export const ClaimProcedure: FhirSchema<ClaimProcedure> = backbone(
  'ClaimProcedure',
  'Clinical procedures performed.',
  () => ({
    sequence: one(positiveInt, 'Procedure instance identifier.'),
    type: many(CodeableConcept, 'Category of Procedure.'),
    date: one(dateTime, 'When the procedure was performed.'),
    procedureCodeableConcept: one(CodeableConcept, 'Specific clinical procedure. Refers to: Procedure.'),
    procedureReference: one(Reference, 'Specific clinical procedure. Refers to: Procedure.'),
    udi: many(Reference, 'Unique device identifier. Refers to: Device.'),
  }),
  {
    required: ['sequence'],
    requiredChoices: { 'procedure[x]': ['procedureCodeableConcept', 'procedureReference'] },
  }
);

/** Patient insurance information. */
export interface ClaimInsurance extends BackboneElement {
  /** Insurance instance identifier. */
  sequence: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Coverage to be used for adjudication. */
  focal: boolean;
  /** The id and the extensions of focal. */
  _focal?: Element;
  /** Pre-assigned Claim number. */
  identifier?: Identifier;
  /** Insurance information. Refers to: Coverage. */
  coverage: Reference;
  /** Additional provider contract number. */
  businessArrangement?: string;
  /** The id and the extensions of businessArrangement. */
  _businessArrangement?: Element;
  /** Prior authorization reference number. */
  preAuthRef?: string[];
  /** The id and the extensions of preAuthRef. */
  _preAuthRef?: (Element | null)[];
  /** Adjudication results. Refers to: ClaimResponse. */
  claimResponse?: Reference;
}
/** Patient insurance information. */
export const ClaimInsurance: FhirSchema<ClaimInsurance> = backbone(
  'ClaimInsurance',
  'Patient insurance information.',
  () => ({
    sequence: one(positiveInt, 'Insurance instance identifier.'),
    focal: one(boolean, 'Coverage to be used for adjudication.'),
    identifier: one(Identifier, 'Pre-assigned Claim number.'),
    coverage: one(Reference, 'Insurance information. Refers to: Coverage.'),
    businessArrangement: one(string, 'Additional provider contract number.'),
    preAuthRef: many(string, 'Prior authorization reference number.'),
    claimResponse: one(Reference, 'Adjudication results. Refers to: ClaimResponse.'),
  }),
  { required: ['sequence', 'focal', 'coverage'] }
);

/** Details of the event. */
export interface ClaimAccident extends BackboneElement {
  /** When the incident occurred. */
  date: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** The nature of the accident. */
  type?: CodeableConcept;
  /** Where the event occurred. Refers to: Location. */
  locationAddress?: Address;
  /** Where the event occurred. Refers to: Location. */
  locationReference?: Reference;
}
/** Details of the event. */
export const ClaimAccident: FhirSchema<ClaimAccident> = backbone(
  'ClaimAccident',
  'Details of the event.',
  () => ({
    date: one(date, 'When the incident occurred.'),
    type: one(CodeableConcept, 'The nature of the accident.'),
    locationAddress: one(Address, 'Where the event occurred. Refers to: Location.'),
    locationReference: one(Reference, 'Where the event occurred. Refers to: Location.'),
  }),
  { required: ['date'], choices: { 'location[x]': ['locationAddress', 'locationReference'] } }
);

/** Product or service provided. */
export interface ClaimItemDetailSubDetail extends BackboneElement {
  /** Item instance identifier. */
  sequence: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Revenue or cost center code. */
  revenue?: CodeableConcept;
  /** Benefit classification. */
  category?: CodeableConcept;
  /** Billing, service, product, or drug code. */
  productOrService: CodeableConcept;
  /** Service/Product billing modifiers. */
  modifier?: CodeableConcept[];
  /** Program the product or service is provided under. */
  programCode?: CodeableConcept[];
  /** Count of products or services. */
  quantity?: Quantity;
  /** Fee, charge or cost per item. */
  unitPrice?: Money;
  /** Price scaling factor. */
  factor?: number;
  /** The id and the extensions of factor. */
  _factor?: Element;
  /** Total item cost. */
  net?: Money;
  /** Unique device identifier. Refers to: Device. */
  udi?: Reference[];
}
/** Product or service provided. */
export const ClaimItemDetailSubDetail: FhirSchema<ClaimItemDetailSubDetail> = backbone(
  'ClaimItemDetailSubDetail',
  'Product or service provided.',
  () => ({
    sequence: one(positiveInt, 'Item instance identifier.'),
    revenue: one(CodeableConcept, 'Revenue or cost center code.'),
    category: one(CodeableConcept, 'Benefit classification.'),
    productOrService: one(CodeableConcept, 'Billing, service, product, or drug code.'),
    modifier: many(CodeableConcept, 'Service/Product billing modifiers.'),
    programCode: many(CodeableConcept, 'Program the product or service is provided under.'),
    quantity: one(Quantity, 'Count of products or services.'),
    unitPrice: one(Money, 'Fee, charge or cost per item.'),
    factor: one(decimal, 'Price scaling factor.'),
    net: one(Money, 'Total item cost.'),
    udi: many(Reference, 'Unique device identifier. Refers to: Device.'),
  }),
  { required: ['sequence', 'productOrService'] }
);

/** Product or service provided. */
export interface ClaimItemDetail extends BackboneElement {
  /** Item instance identifier. */
  sequence: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Revenue or cost center code. */
  revenue?: CodeableConcept;
  /** Benefit classification. */
  category?: CodeableConcept;
  /** Billing, service, product, or drug code. */
  productOrService: CodeableConcept;
  /** Service/Product billing modifiers. */
  modifier?: CodeableConcept[];
  /** Program the product or service is provided under. */
  programCode?: CodeableConcept[];
  /** Count of products or services. */
  quantity?: Quantity;
  /** Fee, charge or cost per item. */
  unitPrice?: Money;
  /** Price scaling factor. */
  factor?: number;
  /** The id and the extensions of factor. */
  _factor?: Element;
  /** Total item cost. */
  net?: Money;
  /** Unique device identifier. Refers to: Device. */
  udi?: Reference[];
  /** Product or service provided. */
  subDetail?: ClaimItemDetailSubDetail[];
}
/** Product or service provided. */
export const ClaimItemDetail: FhirSchema<ClaimItemDetail> = backbone(
  'ClaimItemDetail',
  'Product or service provided.',
  () => ({
    sequence: one(positiveInt, 'Item instance identifier.'),
    revenue: one(CodeableConcept, 'Revenue or cost center code.'),
    category: one(CodeableConcept, 'Benefit classification.'),
    productOrService: one(CodeableConcept, 'Billing, service, product, or drug code.'),
    modifier: many(CodeableConcept, 'Service/Product billing modifiers.'),
    programCode: many(CodeableConcept, 'Program the product or service is provided under.'),
    quantity: one(Quantity, 'Count of products or services.'),
    unitPrice: one(Money, 'Fee, charge or cost per item.'),
    factor: one(decimal, 'Price scaling factor.'),
    net: one(Money, 'Total item cost.'),
    udi: many(Reference, 'Unique device identifier. Refers to: Device.'),
    subDetail: many(ClaimItemDetailSubDetail, 'Product or service provided.'),
  }),
  { required: ['sequence', 'productOrService'] }
);

/** Product or service provided. */
export interface ClaimItem extends BackboneElement {
  /** Item instance identifier. */
  sequence: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Applicable careTeam members. */
  careTeamSequence?: number[];
  /** The id and the extensions of careTeamSequence. */
  _careTeamSequence?: (Element | null)[];
  /** Applicable diagnoses. */
  diagnosisSequence?: number[];
  /** The id and the extensions of diagnosisSequence. */
  _diagnosisSequence?: (Element | null)[];
  /** Applicable procedures. */
  procedureSequence?: number[];
  /** The id and the extensions of procedureSequence. */
  _procedureSequence?: (Element | null)[];
  /** Applicable exception and supporting information. */
  informationSequence?: number[];
  /** The id and the extensions of informationSequence. */
  _informationSequence?: (Element | null)[];
  /** Revenue or cost center code. */
  revenue?: CodeableConcept;
  /** Benefit classification. */
  category?: CodeableConcept;
  /** Billing, service, product, or drug code. */
  productOrService: CodeableConcept;
  /** Product or service billing modifiers. */
  modifier?: CodeableConcept[];
  /** Program the product or service is provided under. */
  programCode?: CodeableConcept[];
  /** Date or dates of service or product delivery. */
  servicedDate?: string;
  /** The id and the extensions of servicedDate. */
  _servicedDate?: Element;
  /** Date or dates of service or product delivery. */
  servicedPeriod?: Period;
  /** Place of service or where product was supplied. Refers to: Location. */
  locationCodeableConcept?: CodeableConcept;
  /** Place of service or where product was supplied. Refers to: Location. */
  locationAddress?: Address;
  /** Place of service or where product was supplied. Refers to: Location. */
  locationReference?: Reference;
  /** Count of products or services. */
  quantity?: Quantity;
  /** Fee, charge or cost per item. */
  unitPrice?: Money;
  /** Price scaling factor. */
  factor?: number;
  /** The id and the extensions of factor. */
  _factor?: Element;
  /** Total item cost. */
  net?: Money;
  /** Unique device identifier. Refers to: Device. */
  udi?: Reference[];
  /** Anatomical location. */
  bodySite?: CodeableConcept;
  /** Anatomical sub-location. */
  subSite?: CodeableConcept[];
  /** Encounters related to this billed item. Refers to: Encounter. */
  encounter?: Reference[];
  /** Product or service provided. */
  detail?: ClaimItemDetail[];
}
/** Product or service provided. */
export const ClaimItem: FhirSchema<ClaimItem> = backbone(
  'ClaimItem',
  'Product or service provided.',
  () => ({
    sequence: one(positiveInt, 'Item instance identifier.'),
    careTeamSequence: many(positiveInt, 'Applicable careTeam members.'),
    diagnosisSequence: many(positiveInt, 'Applicable diagnoses.'),
    procedureSequence: many(positiveInt, 'Applicable procedures.'),
    informationSequence: many(positiveInt, 'Applicable exception and supporting information.'),
    revenue: one(CodeableConcept, 'Revenue or cost center code.'),
    category: one(CodeableConcept, 'Benefit classification.'),
    productOrService: one(CodeableConcept, 'Billing, service, product, or drug code.'),
    modifier: many(CodeableConcept, 'Product or service billing modifiers.'),
    programCode: many(CodeableConcept, 'Program the product or service is provided under.'),
    servicedDate: one(date, 'Date or dates of service or product delivery.'),
    servicedPeriod: one(Period, 'Date or dates of service or product delivery.'),
    locationCodeableConcept: one(
      CodeableConcept,
      'Place of service or where product was supplied. Refers to: Location.'
    ),
    locationAddress: one(Address, 'Place of service or where product was supplied. Refers to: Location.'),
    locationReference: one(Reference, 'Place of service or where product was supplied. Refers to: Location.'),
    quantity: one(Quantity, 'Count of products or services.'),
    unitPrice: one(Money, 'Fee, charge or cost per item.'),
    factor: one(decimal, 'Price scaling factor.'),
    net: one(Money, 'Total item cost.'),
    udi: many(Reference, 'Unique device identifier. Refers to: Device.'),
    bodySite: one(CodeableConcept, 'Anatomical location.'),
    subSite: many(CodeableConcept, 'Anatomical sub-location.'),
    encounter: many(Reference, 'Encounters related to this billed item. Refers to: Encounter.'),
    detail: many(ClaimItemDetail, 'Product or service provided.'),
  }),
  {
    required: ['sequence', 'productOrService'],
    choices: {
      'serviced[x]': ['servicedDate', 'servicedPeriod'],
      'location[x]': ['locationCodeableConcept', 'locationAddress', 'locationReference'],
    },
  }
);

/** A provider issued list of professional services and products which have been provided, or are to be provided, to a patient which is sent to an insurer for reimbursement. */
export interface Claim extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Claim';
  /** Business Identifier for claim. */
  identifier?: Identifier[];
  /** The status of the resource instance. */
  status: 'active' | 'cancelled' | 'draft' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Category or discipline. */
  type: CodeableConcept;
  /** More granular claim type. */
  subType?: CodeableConcept;
  /** A code to indicate whether the nature of the request is: to request adjudication of products and services previously rendered; or requesting authorization and adjudication for provision in the future; or requesting the non-binding adjudication of the listed products and services which could be provided in the future. */
  use: 'claim' | 'preauthorization' | 'predetermination';
  /** The id and the extensions of use. */
  _use?: Element;
  /** The recipient of the products and services. Refers to: Patient. */
  patient: Reference;
  /** Relevant time frame for the claim. */
  billablePeriod?: Period;
  /** Resource creation date. */
  created: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Author of the claim. Refers to: Practitioner, PractitionerRole. */
  enterer?: Reference;
  /** Target. Refers to: Organization. */
  insurer?: Reference;
  /** Party responsible for the claim. Refers to: Practitioner, PractitionerRole, Organization. */
  provider: Reference;
  /** Desired processing ugency. */
  priority: CodeableConcept;
  /** For whom to reserve funds. */
  fundsReserve?: CodeableConcept;
  /** Prior or corollary claims. */
  related?: ClaimRelated[];
  /** Prescription authorizing services and products. Refers to: DeviceRequest, MedicationRequest, VisionPrescription. */
  prescription?: Reference;
  /** Original prescription if superseded by fulfiller. Refers to: DeviceRequest, MedicationRequest, VisionPrescription. */
  originalPrescription?: Reference;
  /** Recipient of benefits payable. */
  payee?: ClaimPayee;
  /** Treatment referral. Refers to: ServiceRequest. */
  referral?: Reference;
  /** Servicing facility. Refers to: Location. */
  facility?: Reference;
  /** Members of the care team. */
  careTeam?: ClaimCareTeam[];
  /** Supporting information. */
  supportingInfo?: ClaimSupportingInfo[];
  /** Pertinent diagnosis information. */
  diagnosis?: ClaimDiagnosis[];
  /** Clinical procedures performed. */
  procedure?: ClaimProcedure[];
  /** Patient insurance information. */
  insurance: ClaimInsurance[];
  /** Details of the event. */
  accident?: ClaimAccident;
  /** Product or service provided. */
  item?: ClaimItem[];
  /** Total claim cost. */
  total?: Money;
}
/** A provider issued list of professional services and products which have been provided, or are to be provided, to a patient which is sent to an insurer for reimbursement. */
export const Claim: FhirSchema<Claim> = domainResource(
  'Claim',
  'A provider issued list of professional services and products which have been provided, or are to be provided, to a patient which is sent to an insurer for reimbursement.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for claim.'),
    status: one(
      oneOf('active', 'cancelled', 'draft', 'entered-in-error'),
      'The status of the resource instance.'
    ),
    type: one(CodeableConcept, 'Category or discipline.'),
    subType: one(CodeableConcept, 'More granular claim type.'),
    use: one(
      oneOf('claim', 'preauthorization', 'predetermination'),
      'A code to indicate whether the nature of the request is: to request adjudication of products and services previously rendered; or requesting authorization and adjudication for provision in the future; or requesting the non-binding adjudication of the listed products and services which could be provided in the future.'
    ),
    patient: one(Reference, 'The recipient of the products and services. Refers to: Patient.'),
    billablePeriod: one(Period, 'Relevant time frame for the claim.'),
    created: one(dateTime, 'Resource creation date.'),
    enterer: one(Reference, 'Author of the claim. Refers to: Practitioner, PractitionerRole.'),
    insurer: one(Reference, 'Target. Refers to: Organization.'),
    provider: one(
      Reference,
      'Party responsible for the claim. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    priority: one(CodeableConcept, 'Desired processing ugency.'),
    fundsReserve: one(CodeableConcept, 'For whom to reserve funds.'),
    related: many(ClaimRelated, 'Prior or corollary claims.'),
    prescription: one(
      Reference,
      'Prescription authorizing services and products. Refers to: DeviceRequest, MedicationRequest, VisionPrescription.'
    ),
    originalPrescription: one(
      Reference,
      'Original prescription if superseded by fulfiller. Refers to: DeviceRequest, MedicationRequest, VisionPrescription.'
    ),
    payee: one(ClaimPayee, 'Recipient of benefits payable.'),
    referral: one(Reference, 'Treatment referral. Refers to: ServiceRequest.'),
    facility: one(Reference, 'Servicing facility. Refers to: Location.'),
    careTeam: many(ClaimCareTeam, 'Members of the care team.'),
    supportingInfo: many(ClaimSupportingInfo, 'Supporting information.'),
    diagnosis: many(ClaimDiagnosis, 'Pertinent diagnosis information.'),
    procedure: many(ClaimProcedure, 'Clinical procedures performed.'),
    insurance: many(ClaimInsurance, 'Patient insurance information.'),
    accident: one(ClaimAccident, 'Details of the event.'),
    item: many(ClaimItem, 'Product or service provided.'),
    total: one(Money, 'Total claim cost.'),
  }),
  {
    required: ['status', 'type', 'use', 'patient', 'created', 'provider', 'priority', 'insurance'],
  }
);
