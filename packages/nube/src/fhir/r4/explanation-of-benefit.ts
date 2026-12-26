// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  date,
  dateTime,
  decimal,
  many,
  one,
  oneOf,
  positiveInt,
  string,
  unsignedInt,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Address,
  Attachment,
  CodeableConcept,
  Coding,
  Identifier,
  Money,
  Period,
  Quantity,
  Reference,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Prior or corollary claims. */
export interface ExplanationOfBenefitRelated extends BackboneElement {
  /** Reference to the related claim. Refers to: Claim. */
  claim?: Reference;
  /** How the reference claim is related. */
  relationship?: CodeableConcept;
  /** File or case reference. */
  reference?: Identifier;
}
/** Prior or corollary claims. */
export const ExplanationOfBenefitRelated: FhirSchema<ExplanationOfBenefitRelated> = backbone(
  'ExplanationOfBenefitRelated',
  'Prior or corollary claims.',
  () => ({
    claim: one(Reference, 'Reference to the related claim. Refers to: Claim.'),
    relationship: one(CodeableConcept, 'How the reference claim is related.'),
    reference: one(Identifier, 'File or case reference.'),
  })
);

/** Recipient of benefits payable. */
export interface ExplanationOfBenefitPayee extends BackboneElement {
  /** Category of recipient. */
  type?: CodeableConcept;
  /** Recipient reference. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson. */
  party?: Reference;
}
/** Recipient of benefits payable. */
export const ExplanationOfBenefitPayee: FhirSchema<ExplanationOfBenefitPayee> = backbone(
  'ExplanationOfBenefitPayee',
  'Recipient of benefits payable.',
  () => ({
    type: one(CodeableConcept, 'Category of recipient.'),
    party: one(
      Reference,
      'Recipient reference. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson.'
    ),
  })
);

/** Care Team members. */
export interface ExplanationOfBenefitCareTeam extends BackboneElement {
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
/** Care Team members. */
export const ExplanationOfBenefitCareTeam: FhirSchema<ExplanationOfBenefitCareTeam> = backbone(
  'ExplanationOfBenefitCareTeam',
  'Care Team members.',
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
export interface ExplanationOfBenefitSupportingInfo extends BackboneElement {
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
  reason?: Coding;
}
/** Supporting information. */
export const ExplanationOfBenefitSupportingInfo: FhirSchema<ExplanationOfBenefitSupportingInfo> = backbone(
  'ExplanationOfBenefitSupportingInfo',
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
    reason: one(Coding, 'Explanation for the information.'),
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
export interface ExplanationOfBenefitDiagnosis extends BackboneElement {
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
export const ExplanationOfBenefitDiagnosis: FhirSchema<ExplanationOfBenefitDiagnosis> = backbone(
  'ExplanationOfBenefitDiagnosis',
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
export interface ExplanationOfBenefitProcedure extends BackboneElement {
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
export const ExplanationOfBenefitProcedure: FhirSchema<ExplanationOfBenefitProcedure> = backbone(
  'ExplanationOfBenefitProcedure',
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
export interface ExplanationOfBenefitInsurance extends BackboneElement {
  /** Coverage to be used for adjudication. */
  focal: boolean;
  /** The id and the extensions of focal. */
  _focal?: Element;
  /** Insurance information. Refers to: Coverage. */
  coverage: Reference;
  /** Prior authorization reference number. */
  preAuthRef?: string[];
  /** The id and the extensions of preAuthRef. */
  _preAuthRef?: (Element | null)[];
}
/** Patient insurance information. */
export const ExplanationOfBenefitInsurance: FhirSchema<ExplanationOfBenefitInsurance> = backbone(
  'ExplanationOfBenefitInsurance',
  'Patient insurance information.',
  () => ({
    focal: one(boolean, 'Coverage to be used for adjudication.'),
    coverage: one(Reference, 'Insurance information. Refers to: Coverage.'),
    preAuthRef: many(string, 'Prior authorization reference number.'),
  }),
  { required: ['focal', 'coverage'] }
);

/** Details of the event. */
export interface ExplanationOfBenefitAccident extends BackboneElement {
  /** When the incident occurred. */
  date?: string;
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
export const ExplanationOfBenefitAccident: FhirSchema<ExplanationOfBenefitAccident> = backbone(
  'ExplanationOfBenefitAccident',
  'Details of the event.',
  () => ({
    date: one(date, 'When the incident occurred.'),
    type: one(CodeableConcept, 'The nature of the accident.'),
    locationAddress: one(Address, 'Where the event occurred. Refers to: Location.'),
    locationReference: one(Reference, 'Where the event occurred. Refers to: Location.'),
  }),
  { choices: { 'location[x]': ['locationAddress', 'locationReference'] } }
);

/** Adjudication details. */
export interface ExplanationOfBenefitItemAdjudication extends BackboneElement {
  /** Type of adjudication information. */
  category: CodeableConcept;
  /** Explanation of adjudication outcome. */
  reason?: CodeableConcept;
  /** Monetary amount. */
  amount?: Money;
  /** Non-monitary value. */
  value?: number;
  /** The id and the extensions of value. */
  _value?: Element;
}
/** Adjudication details. */
export const ExplanationOfBenefitItemAdjudication: FhirSchema<ExplanationOfBenefitItemAdjudication> =
  backbone(
    'ExplanationOfBenefitItemAdjudication',
    'Adjudication details.',
    () => ({
      category: one(CodeableConcept, 'Type of adjudication information.'),
      reason: one(CodeableConcept, 'Explanation of adjudication outcome.'),
      amount: one(Money, 'Monetary amount.'),
      value: one(decimal, 'Non-monitary value.'),
    }),
    { required: ['category'] }
  );

/** Additional items. */
export interface ExplanationOfBenefitItemDetailSubDetail extends BackboneElement {
  /** Product or service provided. */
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
  /** Applicable note numbers. */
  noteNumber?: number[];
  /** The id and the extensions of noteNumber. */
  _noteNumber?: (Element | null)[];
  /** Subdetail level adjudication details. */
  adjudication?: ExplanationOfBenefitItemAdjudication[];
}
/** Additional items. */
export const ExplanationOfBenefitItemDetailSubDetail: FhirSchema<ExplanationOfBenefitItemDetailSubDetail> =
  backbone(
    'ExplanationOfBenefitItemDetailSubDetail',
    'Additional items.',
    () => ({
      sequence: one(positiveInt, 'Product or service provided.'),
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
      noteNumber: many(positiveInt, 'Applicable note numbers.'),
      adjudication: many(ExplanationOfBenefitItemAdjudication, 'Subdetail level adjudication details.'),
    }),
    { required: ['sequence', 'productOrService'] }
  );

/** Additional items. */
export interface ExplanationOfBenefitItemDetail extends BackboneElement {
  /** Product or service provided. */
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
  /** Applicable note numbers. */
  noteNumber?: number[];
  /** The id and the extensions of noteNumber. */
  _noteNumber?: (Element | null)[];
  /** Detail level adjudication details. */
  adjudication?: ExplanationOfBenefitItemAdjudication[];
  /** Additional items. */
  subDetail?: ExplanationOfBenefitItemDetailSubDetail[];
}
/** Additional items. */
export const ExplanationOfBenefitItemDetail: FhirSchema<ExplanationOfBenefitItemDetail> = backbone(
  'ExplanationOfBenefitItemDetail',
  'Additional items.',
  () => ({
    sequence: one(positiveInt, 'Product or service provided.'),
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
    noteNumber: many(positiveInt, 'Applicable note numbers.'),
    adjudication: many(ExplanationOfBenefitItemAdjudication, 'Detail level adjudication details.'),
    subDetail: many(ExplanationOfBenefitItemDetailSubDetail, 'Additional items.'),
  }),
  { required: ['sequence', 'productOrService'] }
);

/** Product or service provided. */
export interface ExplanationOfBenefitItem extends BackboneElement {
  /** Item instance identifier. */
  sequence: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Applicable care team members. */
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
  /** Applicable note numbers. */
  noteNumber?: number[];
  /** The id and the extensions of noteNumber. */
  _noteNumber?: (Element | null)[];
  /** Adjudication details. */
  adjudication?: ExplanationOfBenefitItemAdjudication[];
  /** Additional items. */
  detail?: ExplanationOfBenefitItemDetail[];
}
/** Product or service provided. */
export const ExplanationOfBenefitItem: FhirSchema<ExplanationOfBenefitItem> = backbone(
  'ExplanationOfBenefitItem',
  'Product or service provided.',
  () => ({
    sequence: one(positiveInt, 'Item instance identifier.'),
    careTeamSequence: many(positiveInt, 'Applicable care team members.'),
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
    noteNumber: many(positiveInt, 'Applicable note numbers.'),
    adjudication: many(ExplanationOfBenefitItemAdjudication, 'Adjudication details.'),
    detail: many(ExplanationOfBenefitItemDetail, 'Additional items.'),
  }),
  {
    required: ['sequence', 'productOrService'],
    choices: {
      'serviced[x]': ['servicedDate', 'servicedPeriod'],
      'location[x]': ['locationCodeableConcept', 'locationAddress', 'locationReference'],
    },
  }
);

/** Insurer added line items. */
export interface ExplanationOfBenefitAddItemDetailSubDetail extends BackboneElement {
  /** Billing, service, product, or drug code. */
  productOrService: CodeableConcept;
  /** Service/Product billing modifiers. */
  modifier?: CodeableConcept[];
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
  /** Applicable note numbers. */
  noteNumber?: number[];
  /** The id and the extensions of noteNumber. */
  _noteNumber?: (Element | null)[];
  /** Added items adjudication. */
  adjudication?: ExplanationOfBenefitItemAdjudication[];
}
/** Insurer added line items. */
export const ExplanationOfBenefitAddItemDetailSubDetail: FhirSchema<ExplanationOfBenefitAddItemDetailSubDetail> =
  backbone(
    'ExplanationOfBenefitAddItemDetailSubDetail',
    'Insurer added line items.',
    () => ({
      productOrService: one(CodeableConcept, 'Billing, service, product, or drug code.'),
      modifier: many(CodeableConcept, 'Service/Product billing modifiers.'),
      quantity: one(Quantity, 'Count of products or services.'),
      unitPrice: one(Money, 'Fee, charge or cost per item.'),
      factor: one(decimal, 'Price scaling factor.'),
      net: one(Money, 'Total item cost.'),
      noteNumber: many(positiveInt, 'Applicable note numbers.'),
      adjudication: many(ExplanationOfBenefitItemAdjudication, 'Added items adjudication.'),
    }),
    { required: ['productOrService'] }
  );

/** Insurer added line items. */
export interface ExplanationOfBenefitAddItemDetail extends BackboneElement {
  /** Billing, service, product, or drug code. */
  productOrService: CodeableConcept;
  /** Service/Product billing modifiers. */
  modifier?: CodeableConcept[];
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
  /** Applicable note numbers. */
  noteNumber?: number[];
  /** The id and the extensions of noteNumber. */
  _noteNumber?: (Element | null)[];
  /** Added items adjudication. */
  adjudication?: ExplanationOfBenefitItemAdjudication[];
  /** Insurer added line items. */
  subDetail?: ExplanationOfBenefitAddItemDetailSubDetail[];
}
/** Insurer added line items. */
export const ExplanationOfBenefitAddItemDetail: FhirSchema<ExplanationOfBenefitAddItemDetail> = backbone(
  'ExplanationOfBenefitAddItemDetail',
  'Insurer added line items.',
  () => ({
    productOrService: one(CodeableConcept, 'Billing, service, product, or drug code.'),
    modifier: many(CodeableConcept, 'Service/Product billing modifiers.'),
    quantity: one(Quantity, 'Count of products or services.'),
    unitPrice: one(Money, 'Fee, charge or cost per item.'),
    factor: one(decimal, 'Price scaling factor.'),
    net: one(Money, 'Total item cost.'),
    noteNumber: many(positiveInt, 'Applicable note numbers.'),
    adjudication: many(ExplanationOfBenefitItemAdjudication, 'Added items adjudication.'),
    subDetail: many(ExplanationOfBenefitAddItemDetailSubDetail, 'Insurer added line items.'),
  }),
  { required: ['productOrService'] }
);

/** Insurer added line items. */
export interface ExplanationOfBenefitAddItem extends BackboneElement {
  /** Item sequence number. */
  itemSequence?: number[];
  /** The id and the extensions of itemSequence. */
  _itemSequence?: (Element | null)[];
  /** Detail sequence number. */
  detailSequence?: number[];
  /** The id and the extensions of detailSequence. */
  _detailSequence?: (Element | null)[];
  /** Subdetail sequence number. */
  subDetailSequence?: number[];
  /** The id and the extensions of subDetailSequence. */
  _subDetailSequence?: (Element | null)[];
  /** Authorized providers. Refers to: Practitioner, PractitionerRole, Organization. */
  provider?: Reference[];
  /** Billing, service, product, or drug code. */
  productOrService: CodeableConcept;
  /** Service/Product billing modifiers. */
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
  /** Anatomical location. */
  bodySite?: CodeableConcept;
  /** Anatomical sub-location. */
  subSite?: CodeableConcept[];
  /** Applicable note numbers. */
  noteNumber?: number[];
  /** The id and the extensions of noteNumber. */
  _noteNumber?: (Element | null)[];
  /** Added items adjudication. */
  adjudication?: ExplanationOfBenefitItemAdjudication[];
  /** Insurer added line items. */
  detail?: ExplanationOfBenefitAddItemDetail[];
}
/** Insurer added line items. */
export const ExplanationOfBenefitAddItem: FhirSchema<ExplanationOfBenefitAddItem> = backbone(
  'ExplanationOfBenefitAddItem',
  'Insurer added line items.',
  () => ({
    itemSequence: many(positiveInt, 'Item sequence number.'),
    detailSequence: many(positiveInt, 'Detail sequence number.'),
    subDetailSequence: many(positiveInt, 'Subdetail sequence number.'),
    provider: many(
      Reference,
      'Authorized providers. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    productOrService: one(CodeableConcept, 'Billing, service, product, or drug code.'),
    modifier: many(CodeableConcept, 'Service/Product billing modifiers.'),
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
    bodySite: one(CodeableConcept, 'Anatomical location.'),
    subSite: many(CodeableConcept, 'Anatomical sub-location.'),
    noteNumber: many(positiveInt, 'Applicable note numbers.'),
    adjudication: many(ExplanationOfBenefitItemAdjudication, 'Added items adjudication.'),
    detail: many(ExplanationOfBenefitAddItemDetail, 'Insurer added line items.'),
  }),
  {
    required: ['productOrService'],
    choices: {
      'serviced[x]': ['servicedDate', 'servicedPeriod'],
      'location[x]': ['locationCodeableConcept', 'locationAddress', 'locationReference'],
    },
  }
);

/** Adjudication totals. */
export interface ExplanationOfBenefitTotal extends BackboneElement {
  /** Type of adjudication information. */
  category: CodeableConcept;
  /** Financial total for the category. */
  amount: Money;
}
/** Adjudication totals. */
export const ExplanationOfBenefitTotal: FhirSchema<ExplanationOfBenefitTotal> = backbone(
  'ExplanationOfBenefitTotal',
  'Adjudication totals.',
  () => ({
    category: one(CodeableConcept, 'Type of adjudication information.'),
    amount: one(Money, 'Financial total for the category.'),
  }),
  { required: ['category', 'amount'] }
);

/** Payment Details. */
export interface ExplanationOfBenefitPayment extends BackboneElement {
  /** Partial or complete payment. */
  type?: CodeableConcept;
  /** Payment adjustment for non-claim issues. */
  adjustment?: Money;
  /** Explanation for the variance. */
  adjustmentReason?: CodeableConcept;
  /** Expected date of payment. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Payable amount after adjustment. */
  amount?: Money;
  /** Business identifier for the payment. */
  identifier?: Identifier;
}
/** Payment Details. */
export const ExplanationOfBenefitPayment: FhirSchema<ExplanationOfBenefitPayment> = backbone(
  'ExplanationOfBenefitPayment',
  'Payment Details.',
  () => ({
    type: one(CodeableConcept, 'Partial or complete payment.'),
    adjustment: one(Money, 'Payment adjustment for non-claim issues.'),
    adjustmentReason: one(CodeableConcept, 'Explanation for the variance.'),
    date: one(date, 'Expected date of payment.'),
    amount: one(Money, 'Payable amount after adjustment.'),
    identifier: one(Identifier, 'Business identifier for the payment.'),
  })
);

/** Note concerning adjudication. */
export interface ExplanationOfBenefitProcessNote extends BackboneElement {
  /** Note instance identifier. */
  number?: number;
  /** The id and the extensions of number. */
  _number?: Element;
  /** The business purpose of the note text. */
  type?: 'display' | 'print' | 'printoper';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Note explanatory text. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
  /** Language of the text. */
  language?: CodeableConcept;
}
/** Note concerning adjudication. */
export const ExplanationOfBenefitProcessNote: FhirSchema<ExplanationOfBenefitProcessNote> = backbone(
  'ExplanationOfBenefitProcessNote',
  'Note concerning adjudication.',
  () => ({
    number: one(positiveInt, 'Note instance identifier.'),
    type: one(oneOf('display', 'print', 'printoper'), 'The business purpose of the note text.'),
    text: one(string, 'Note explanatory text.'),
    language: one(CodeableConcept, 'Language of the text.'),
  })
);

/** Benefit Summary. */
export interface ExplanationOfBenefitBenefitBalanceFinancial extends BackboneElement {
  /** Benefit classification. */
  type: CodeableConcept;
  /** Benefits allowed. */
  allowedUnsignedInt?: number;
  /** The id and the extensions of allowedUnsignedInt. */
  _allowedUnsignedInt?: Element;
  /** Benefits allowed. */
  allowedString?: string;
  /** The id and the extensions of allowedString. */
  _allowedString?: Element;
  /** Benefits allowed. */
  allowedMoney?: Money;
  /** Benefits used. */
  usedUnsignedInt?: number;
  /** The id and the extensions of usedUnsignedInt. */
  _usedUnsignedInt?: Element;
  /** Benefits used. */
  usedMoney?: Money;
}
/** Benefit Summary. */
export const ExplanationOfBenefitBenefitBalanceFinancial: FhirSchema<ExplanationOfBenefitBenefitBalanceFinancial> =
  backbone(
    'ExplanationOfBenefitBenefitBalanceFinancial',
    'Benefit Summary.',
    () => ({
      type: one(CodeableConcept, 'Benefit classification.'),
      allowedUnsignedInt: one(unsignedInt, 'Benefits allowed.'),
      allowedString: one(string, 'Benefits allowed.'),
      allowedMoney: one(Money, 'Benefits allowed.'),
      usedUnsignedInt: one(unsignedInt, 'Benefits used.'),
      usedMoney: one(Money, 'Benefits used.'),
    }),
    {
      required: ['type'],
      choices: {
        'allowed[x]': ['allowedUnsignedInt', 'allowedString', 'allowedMoney'],
        'used[x]': ['usedUnsignedInt', 'usedMoney'],
      },
    }
  );

/** Balance by Benefit Category. */
export interface ExplanationOfBenefitBenefitBalance extends BackboneElement {
  /** Benefit classification. */
  category: CodeableConcept;
  /** Excluded from the plan. */
  excluded?: boolean;
  /** The id and the extensions of excluded. */
  _excluded?: Element;
  /** Short name for the benefit. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Description of the benefit or services covered. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** In or out of network. */
  network?: CodeableConcept;
  /** Individual or family. */
  unit?: CodeableConcept;
  /** Annual or lifetime. */
  term?: CodeableConcept;
  /** Benefit Summary. */
  financial?: ExplanationOfBenefitBenefitBalanceFinancial[];
}
/** Balance by Benefit Category. */
export const ExplanationOfBenefitBenefitBalance: FhirSchema<ExplanationOfBenefitBenefitBalance> = backbone(
  'ExplanationOfBenefitBenefitBalance',
  'Balance by Benefit Category.',
  () => ({
    category: one(CodeableConcept, 'Benefit classification.'),
    excluded: one(boolean, 'Excluded from the plan.'),
    name: one(string, 'Short name for the benefit.'),
    description: one(string, 'Description of the benefit or services covered.'),
    network: one(CodeableConcept, 'In or out of network.'),
    unit: one(CodeableConcept, 'Individual or family.'),
    term: one(CodeableConcept, 'Annual or lifetime.'),
    financial: many(ExplanationOfBenefitBenefitBalanceFinancial, 'Benefit Summary.'),
  }),
  { required: ['category'] }
);

/** This resource provides: the claim details; adjudication details from the processing of a Claim; and optionally account balance information, for informing the subscriber of the benefits provided. */
export interface ExplanationOfBenefit extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ExplanationOfBenefit';
  /** Business Identifier for the resource. */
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
  /** Response creation date. */
  created: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Author of the claim. Refers to: Practitioner, PractitionerRole. */
  enterer?: Reference;
  /** Party responsible for reimbursement. Refers to: Organization. */
  insurer: Reference;
  /** Party responsible for the claim. Refers to: Practitioner, PractitionerRole, Organization. */
  provider: Reference;
  /** Desired processing urgency. */
  priority?: CodeableConcept;
  /** For whom to reserve funds. */
  fundsReserveRequested?: CodeableConcept;
  /** Funds reserved status. */
  fundsReserve?: CodeableConcept;
  /** Prior or corollary claims. */
  related?: ExplanationOfBenefitRelated[];
  /** Prescription authorizing services or products. Refers to: MedicationRequest, VisionPrescription. */
  prescription?: Reference;
  /** Original prescription if superceded by fulfiller. Refers to: MedicationRequest. */
  originalPrescription?: Reference;
  /** Recipient of benefits payable. */
  payee?: ExplanationOfBenefitPayee;
  /** Treatment Referral. Refers to: ServiceRequest. */
  referral?: Reference;
  /** Servicing Facility. Refers to: Location. */
  facility?: Reference;
  /** Claim reference. Refers to: Claim. */
  claim?: Reference;
  /** Claim response reference. Refers to: ClaimResponse. */
  claimResponse?: Reference;
  /** The outcome of the claim, predetermination, or preauthorization processing. */
  outcome: 'queued' | 'complete' | 'error' | 'partial';
  /** The id and the extensions of outcome. */
  _outcome?: Element;
  /** Disposition Message. */
  disposition?: string;
  /** The id and the extensions of disposition. */
  _disposition?: Element;
  /** Preauthorization reference. */
  preAuthRef?: string[];
  /** The id and the extensions of preAuthRef. */
  _preAuthRef?: (Element | null)[];
  /** Preauthorization in-effect period. */
  preAuthRefPeriod?: Period[];
  /** Care Team members. */
  careTeam?: ExplanationOfBenefitCareTeam[];
  /** Supporting information. */
  supportingInfo?: ExplanationOfBenefitSupportingInfo[];
  /** Pertinent diagnosis information. */
  diagnosis?: ExplanationOfBenefitDiagnosis[];
  /** Clinical procedures performed. */
  procedure?: ExplanationOfBenefitProcedure[];
  /** Precedence (primary, secondary, etc.). */
  precedence?: number;
  /** The id and the extensions of precedence. */
  _precedence?: Element;
  /** Patient insurance information. */
  insurance: ExplanationOfBenefitInsurance[];
  /** Details of the event. */
  accident?: ExplanationOfBenefitAccident;
  /** Product or service provided. */
  item?: ExplanationOfBenefitItem[];
  /** Insurer added line items. */
  addItem?: ExplanationOfBenefitAddItem[];
  /** Header-level adjudication. */
  adjudication?: ExplanationOfBenefitItemAdjudication[];
  /** Adjudication totals. */
  total?: ExplanationOfBenefitTotal[];
  /** Payment Details. */
  payment?: ExplanationOfBenefitPayment;
  /** Printed form identifier. */
  formCode?: CodeableConcept;
  /** Printed reference or actual form. */
  form?: Attachment;
  /** Note concerning adjudication. */
  processNote?: ExplanationOfBenefitProcessNote[];
  /** When the benefits are applicable. */
  benefitPeriod?: Period;
  /** Balance by Benefit Category. */
  benefitBalance?: ExplanationOfBenefitBenefitBalance[];
}
/** This resource provides: the claim details; adjudication details from the processing of a Claim; and optionally account balance information, for informing the subscriber of the benefits provided. */
export const ExplanationOfBenefit: FhirSchema<ExplanationOfBenefit> = domainResource(
  'ExplanationOfBenefit',
  'This resource provides: the claim details; adjudication details from the processing of a Claim; and optionally account balance information, for informing the subscriber of the benefits provided.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for the resource.'),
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
    created: one(dateTime, 'Response creation date.'),
    enterer: one(Reference, 'Author of the claim. Refers to: Practitioner, PractitionerRole.'),
    insurer: one(Reference, 'Party responsible for reimbursement. Refers to: Organization.'),
    provider: one(
      Reference,
      'Party responsible for the claim. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    priority: one(CodeableConcept, 'Desired processing urgency.'),
    fundsReserveRequested: one(CodeableConcept, 'For whom to reserve funds.'),
    fundsReserve: one(CodeableConcept, 'Funds reserved status.'),
    related: many(ExplanationOfBenefitRelated, 'Prior or corollary claims.'),
    prescription: one(
      Reference,
      'Prescription authorizing services or products. Refers to: MedicationRequest, VisionPrescription.'
    ),
    originalPrescription: one(
      Reference,
      'Original prescription if superceded by fulfiller. Refers to: MedicationRequest.'
    ),
    payee: one(ExplanationOfBenefitPayee, 'Recipient of benefits payable.'),
    referral: one(Reference, 'Treatment Referral. Refers to: ServiceRequest.'),
    facility: one(Reference, 'Servicing Facility. Refers to: Location.'),
    claim: one(Reference, 'Claim reference. Refers to: Claim.'),
    claimResponse: one(Reference, 'Claim response reference. Refers to: ClaimResponse.'),
    outcome: one(
      oneOf('queued', 'complete', 'error', 'partial'),
      'The outcome of the claim, predetermination, or preauthorization processing.'
    ),
    disposition: one(string, 'Disposition Message.'),
    preAuthRef: many(string, 'Preauthorization reference.'),
    preAuthRefPeriod: many(Period, 'Preauthorization in-effect period.'),
    careTeam: many(ExplanationOfBenefitCareTeam, 'Care Team members.'),
    supportingInfo: many(ExplanationOfBenefitSupportingInfo, 'Supporting information.'),
    diagnosis: many(ExplanationOfBenefitDiagnosis, 'Pertinent diagnosis information.'),
    procedure: many(ExplanationOfBenefitProcedure, 'Clinical procedures performed.'),
    precedence: one(positiveInt, 'Precedence (primary, secondary, etc.).'),
    insurance: many(ExplanationOfBenefitInsurance, 'Patient insurance information.'),
    accident: one(ExplanationOfBenefitAccident, 'Details of the event.'),
    item: many(ExplanationOfBenefitItem, 'Product or service provided.'),
    addItem: many(ExplanationOfBenefitAddItem, 'Insurer added line items.'),
    adjudication: many(ExplanationOfBenefitItemAdjudication, 'Header-level adjudication.'),
    total: many(ExplanationOfBenefitTotal, 'Adjudication totals.'),
    payment: one(ExplanationOfBenefitPayment, 'Payment Details.'),
    formCode: one(CodeableConcept, 'Printed form identifier.'),
    form: one(Attachment, 'Printed reference or actual form.'),
    processNote: many(ExplanationOfBenefitProcessNote, 'Note concerning adjudication.'),
    benefitPeriod: one(Period, 'When the benefits are applicable.'),
    benefitBalance: many(ExplanationOfBenefitBenefitBalance, 'Balance by Benefit Category.'),
  }),
  {
    required: ['status', 'type', 'use', 'patient', 'created', 'insurer', 'provider', 'outcome', 'insurance'],
  }
);
