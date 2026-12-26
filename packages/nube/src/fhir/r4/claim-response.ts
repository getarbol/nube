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

/** Adjudication details. */
export interface ClaimResponseItemAdjudication extends BackboneElement {
  /** Type of adjudication information. */
  category: CodeableConcept;
  /** Explanation of adjudication outcome. */
  reason?: CodeableConcept;
  /** Monetary amount. */
  amount?: Money;
  /** Non-monetary value. */
  value?: number;
  /** The id and the extensions of value. */
  _value?: Element;
}
/** Adjudication details. */
export const ClaimResponseItemAdjudication: FhirSchema<ClaimResponseItemAdjudication> = backbone(
  'ClaimResponseItemAdjudication',
  'Adjudication details.',
  () => ({
    category: one(CodeableConcept, 'Type of adjudication information.'),
    reason: one(CodeableConcept, 'Explanation of adjudication outcome.'),
    amount: one(Money, 'Monetary amount.'),
    value: one(decimal, 'Non-monetary value.'),
  }),
  { required: ['category'] }
);

/** Adjudication for claim sub-details. */
export interface ClaimResponseItemDetailSubDetail extends BackboneElement {
  /** Claim sub-detail instance identifier. */
  subDetailSequence: number;
  /** The id and the extensions of subDetailSequence. */
  _subDetailSequence?: Element;
  /** Applicable note numbers. */
  noteNumber?: number[];
  /** The id and the extensions of noteNumber. */
  _noteNumber?: (Element | null)[];
  /** Subdetail level adjudication details. */
  adjudication?: ClaimResponseItemAdjudication[];
}
/** Adjudication for claim sub-details. */
export const ClaimResponseItemDetailSubDetail: FhirSchema<ClaimResponseItemDetailSubDetail> = backbone(
  'ClaimResponseItemDetailSubDetail',
  'Adjudication for claim sub-details.',
  () => ({
    subDetailSequence: one(positiveInt, 'Claim sub-detail instance identifier.'),
    noteNumber: many(positiveInt, 'Applicable note numbers.'),
    adjudication: many(ClaimResponseItemAdjudication, 'Subdetail level adjudication details.'),
  }),
  { required: ['subDetailSequence'] }
);

/** Adjudication for claim details. */
export interface ClaimResponseItemDetail extends BackboneElement {
  /** Claim detail instance identifier. */
  detailSequence: number;
  /** The id and the extensions of detailSequence. */
  _detailSequence?: Element;
  /** Applicable note numbers. */
  noteNumber?: number[];
  /** The id and the extensions of noteNumber. */
  _noteNumber?: (Element | null)[];
  /** Detail level adjudication details. */
  adjudication: ClaimResponseItemAdjudication[];
  /** Adjudication for claim sub-details. */
  subDetail?: ClaimResponseItemDetailSubDetail[];
}
/** Adjudication for claim details. */
export const ClaimResponseItemDetail: FhirSchema<ClaimResponseItemDetail> = backbone(
  'ClaimResponseItemDetail',
  'Adjudication for claim details.',
  () => ({
    detailSequence: one(positiveInt, 'Claim detail instance identifier.'),
    noteNumber: many(positiveInt, 'Applicable note numbers.'),
    adjudication: many(ClaimResponseItemAdjudication, 'Detail level adjudication details.'),
    subDetail: many(ClaimResponseItemDetailSubDetail, 'Adjudication for claim sub-details.'),
  }),
  { required: ['detailSequence', 'adjudication'] }
);

/** Adjudication for claim line items. */
export interface ClaimResponseItem extends BackboneElement {
  /** Claim item instance identifier. */
  itemSequence: number;
  /** The id and the extensions of itemSequence. */
  _itemSequence?: Element;
  /** Applicable note numbers. */
  noteNumber?: number[];
  /** The id and the extensions of noteNumber. */
  _noteNumber?: (Element | null)[];
  /** Adjudication details. */
  adjudication: ClaimResponseItemAdjudication[];
  /** Adjudication for claim details. */
  detail?: ClaimResponseItemDetail[];
}
/** Adjudication for claim line items. */
export const ClaimResponseItem: FhirSchema<ClaimResponseItem> = backbone(
  'ClaimResponseItem',
  'Adjudication for claim line items.',
  () => ({
    itemSequence: one(positiveInt, 'Claim item instance identifier.'),
    noteNumber: many(positiveInt, 'Applicable note numbers.'),
    adjudication: many(ClaimResponseItemAdjudication, 'Adjudication details.'),
    detail: many(ClaimResponseItemDetail, 'Adjudication for claim details.'),
  }),
  { required: ['itemSequence', 'adjudication'] }
);

/** Insurer added line items. */
export interface ClaimResponseAddItemDetailSubDetail extends BackboneElement {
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
  /** Added items detail adjudication. */
  adjudication: ClaimResponseItemAdjudication[];
}
/** Insurer added line items. */
export const ClaimResponseAddItemDetailSubDetail: FhirSchema<ClaimResponseAddItemDetailSubDetail> = backbone(
  'ClaimResponseAddItemDetailSubDetail',
  'Insurer added line items.',
  () => ({
    productOrService: one(CodeableConcept, 'Billing, service, product, or drug code.'),
    modifier: many(CodeableConcept, 'Service/Product billing modifiers.'),
    quantity: one(Quantity, 'Count of products or services.'),
    unitPrice: one(Money, 'Fee, charge or cost per item.'),
    factor: one(decimal, 'Price scaling factor.'),
    net: one(Money, 'Total item cost.'),
    noteNumber: many(positiveInt, 'Applicable note numbers.'),
    adjudication: many(ClaimResponseItemAdjudication, 'Added items detail adjudication.'),
  }),
  { required: ['productOrService', 'adjudication'] }
);

/** Insurer added line details. */
export interface ClaimResponseAddItemDetail extends BackboneElement {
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
  /** Added items detail adjudication. */
  adjudication: ClaimResponseItemAdjudication[];
  /** Insurer added line items. */
  subDetail?: ClaimResponseAddItemDetailSubDetail[];
}
/** Insurer added line details. */
export const ClaimResponseAddItemDetail: FhirSchema<ClaimResponseAddItemDetail> = backbone(
  'ClaimResponseAddItemDetail',
  'Insurer added line details.',
  () => ({
    productOrService: one(CodeableConcept, 'Billing, service, product, or drug code.'),
    modifier: many(CodeableConcept, 'Service/Product billing modifiers.'),
    quantity: one(Quantity, 'Count of products or services.'),
    unitPrice: one(Money, 'Fee, charge or cost per item.'),
    factor: one(decimal, 'Price scaling factor.'),
    net: one(Money, 'Total item cost.'),
    noteNumber: many(positiveInt, 'Applicable note numbers.'),
    adjudication: many(ClaimResponseItemAdjudication, 'Added items detail adjudication.'),
    subDetail: many(ClaimResponseAddItemDetailSubDetail, 'Insurer added line items.'),
  }),
  { required: ['productOrService', 'adjudication'] }
);

/** Insurer added line items. */
export interface ClaimResponseAddItem extends BackboneElement {
  /** Item sequence number. */
  itemSequence?: number[];
  /** The id and the extensions of itemSequence. */
  _itemSequence?: (Element | null)[];
  /** Detail sequence number. */
  detailSequence?: number[];
  /** The id and the extensions of detailSequence. */
  _detailSequence?: (Element | null)[];
  /** Subdetail sequence number. */
  subdetailSequence?: number[];
  /** The id and the extensions of subdetailSequence. */
  _subdetailSequence?: (Element | null)[];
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
  adjudication: ClaimResponseItemAdjudication[];
  /** Insurer added line details. */
  detail?: ClaimResponseAddItemDetail[];
}
/** Insurer added line items. */
export const ClaimResponseAddItem: FhirSchema<ClaimResponseAddItem> = backbone(
  'ClaimResponseAddItem',
  'Insurer added line items.',
  () => ({
    itemSequence: many(positiveInt, 'Item sequence number.'),
    detailSequence: many(positiveInt, 'Detail sequence number.'),
    subdetailSequence: many(positiveInt, 'Subdetail sequence number.'),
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
    adjudication: many(ClaimResponseItemAdjudication, 'Added items adjudication.'),
    detail: many(ClaimResponseAddItemDetail, 'Insurer added line details.'),
  }),
  {
    required: ['productOrService', 'adjudication'],
    choices: {
      'serviced[x]': ['servicedDate', 'servicedPeriod'],
      'location[x]': ['locationCodeableConcept', 'locationAddress', 'locationReference'],
    },
  }
);

/** Adjudication totals. */
export interface ClaimResponseTotal extends BackboneElement {
  /** Type of adjudication information. */
  category: CodeableConcept;
  /** Financial total for the category. */
  amount: Money;
}
/** Adjudication totals. */
export const ClaimResponseTotal: FhirSchema<ClaimResponseTotal> = backbone(
  'ClaimResponseTotal',
  'Adjudication totals.',
  () => ({
    category: one(CodeableConcept, 'Type of adjudication information.'),
    amount: one(Money, 'Financial total for the category.'),
  }),
  { required: ['category', 'amount'] }
);

/** Payment Details. */
export interface ClaimResponsePayment extends BackboneElement {
  /** Partial or complete payment. */
  type: CodeableConcept;
  /** Payment adjustment for non-claim issues. */
  adjustment?: Money;
  /** Explanation for the adjustment. */
  adjustmentReason?: CodeableConcept;
  /** Expected date of payment. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Payable amount after adjustment. */
  amount: Money;
  /** Business identifier for the payment. */
  identifier?: Identifier;
}
/** Payment Details. */
export const ClaimResponsePayment: FhirSchema<ClaimResponsePayment> = backbone(
  'ClaimResponsePayment',
  'Payment Details.',
  () => ({
    type: one(CodeableConcept, 'Partial or complete payment.'),
    adjustment: one(Money, 'Payment adjustment for non-claim issues.'),
    adjustmentReason: one(CodeableConcept, 'Explanation for the adjustment.'),
    date: one(date, 'Expected date of payment.'),
    amount: one(Money, 'Payable amount after adjustment.'),
    identifier: one(Identifier, 'Business identifier for the payment.'),
  }),
  { required: ['type', 'amount'] }
);

/** Note concerning adjudication. */
export interface ClaimResponseProcessNote extends BackboneElement {
  /** Note instance identifier. */
  number?: number;
  /** The id and the extensions of number. */
  _number?: Element;
  /** The business purpose of the note text. */
  type?: 'display' | 'print' | 'printoper';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Note explanatory text. */
  text: string;
  /** The id and the extensions of text. */
  _text?: Element;
  /** Language of the text. */
  language?: CodeableConcept;
}
/** Note concerning adjudication. */
export const ClaimResponseProcessNote: FhirSchema<ClaimResponseProcessNote> = backbone(
  'ClaimResponseProcessNote',
  'Note concerning adjudication.',
  () => ({
    number: one(positiveInt, 'Note instance identifier.'),
    type: one(oneOf('display', 'print', 'printoper'), 'The business purpose of the note text.'),
    text: one(string, 'Note explanatory text.'),
    language: one(CodeableConcept, 'Language of the text.'),
  }),
  { required: ['text'] }
);

/** Patient insurance information. */
export interface ClaimResponseInsurance extends BackboneElement {
  /** Insurance instance identifier. */
  sequence: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Coverage to be used for adjudication. */
  focal: boolean;
  /** The id and the extensions of focal. */
  _focal?: Element;
  /** Insurance information. Refers to: Coverage. */
  coverage: Reference;
  /** Additional provider contract number. */
  businessArrangement?: string;
  /** The id and the extensions of businessArrangement. */
  _businessArrangement?: Element;
  /** Adjudication results. Refers to: ClaimResponse. */
  claimResponse?: Reference;
}
/** Patient insurance information. */
export const ClaimResponseInsurance: FhirSchema<ClaimResponseInsurance> = backbone(
  'ClaimResponseInsurance',
  'Patient insurance information.',
  () => ({
    sequence: one(positiveInt, 'Insurance instance identifier.'),
    focal: one(boolean, 'Coverage to be used for adjudication.'),
    coverage: one(Reference, 'Insurance information. Refers to: Coverage.'),
    businessArrangement: one(string, 'Additional provider contract number.'),
    claimResponse: one(Reference, 'Adjudication results. Refers to: ClaimResponse.'),
  }),
  { required: ['sequence', 'focal', 'coverage'] }
);

/** Processing errors. */
export interface ClaimResponseError extends BackboneElement {
  /** Item sequence number. */
  itemSequence?: number;
  /** The id and the extensions of itemSequence. */
  _itemSequence?: Element;
  /** Detail sequence number. */
  detailSequence?: number;
  /** The id and the extensions of detailSequence. */
  _detailSequence?: Element;
  /** Subdetail sequence number. */
  subDetailSequence?: number;
  /** The id and the extensions of subDetailSequence. */
  _subDetailSequence?: Element;
  /** Error code detailing processing issues. */
  code: CodeableConcept;
}
/** Processing errors. */
export const ClaimResponseError: FhirSchema<ClaimResponseError> = backbone(
  'ClaimResponseError',
  'Processing errors.',
  () => ({
    itemSequence: one(positiveInt, 'Item sequence number.'),
    detailSequence: one(positiveInt, 'Detail sequence number.'),
    subDetailSequence: one(positiveInt, 'Subdetail sequence number.'),
    code: one(CodeableConcept, 'Error code detailing processing issues.'),
  }),
  { required: ['code'] }
);

/** This resource provides the adjudication details from the processing of a Claim resource. */
export interface ClaimResponse extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ClaimResponse';
  /** Business Identifier for a claim response. */
  identifier?: Identifier[];
  /** The status of the resource instance. */
  status: 'active' | 'cancelled' | 'draft' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** More granular claim type. */
  type: CodeableConcept;
  /** More granular claim type. */
  subType?: CodeableConcept;
  /** A code to indicate whether the nature of the request is: to request adjudication of products and services previously rendered; or requesting authorization and adjudication for provision in the future; or requesting the non-binding adjudication of the listed products and services which could be provided in the future. */
  use: 'claim' | 'preauthorization' | 'predetermination';
  /** The id and the extensions of use. */
  _use?: Element;
  /** The recipient of the products and services. Refers to: Patient. */
  patient: Reference;
  /** Response creation date. */
  created: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Party responsible for reimbursement. Refers to: Organization. */
  insurer: Reference;
  /** Party responsible for the claim. Refers to: Practitioner, PractitionerRole, Organization. */
  requestor?: Reference;
  /** Id of resource triggering adjudication. Refers to: Claim. */
  request?: Reference;
  /** The outcome of the claim, predetermination, or preauthorization processing. */
  outcome: 'queued' | 'complete' | 'error' | 'partial';
  /** The id and the extensions of outcome. */
  _outcome?: Element;
  /** Disposition Message. */
  disposition?: string;
  /** The id and the extensions of disposition. */
  _disposition?: Element;
  /** Preauthorization reference. */
  preAuthRef?: string;
  /** The id and the extensions of preAuthRef. */
  _preAuthRef?: Element;
  /** Preauthorization reference effective period. */
  preAuthPeriod?: Period;
  /** Party to be paid any benefits payable. */
  payeeType?: CodeableConcept;
  /** Adjudication for claim line items. */
  item?: ClaimResponseItem[];
  /** Insurer added line items. */
  addItem?: ClaimResponseAddItem[];
  /** Header-level adjudication. */
  adjudication?: ClaimResponseItemAdjudication[];
  /** Adjudication totals. */
  total?: ClaimResponseTotal[];
  /** Payment Details. */
  payment?: ClaimResponsePayment;
  /** Funds reserved status. */
  fundsReserve?: CodeableConcept;
  /** Printed form identifier. */
  formCode?: CodeableConcept;
  /** Printed reference or actual form. */
  form?: Attachment;
  /** Note concerning adjudication. */
  processNote?: ClaimResponseProcessNote[];
  /** Request for additional information. Refers to: CommunicationRequest. */
  communicationRequest?: Reference[];
  /** Patient insurance information. */
  insurance?: ClaimResponseInsurance[];
  /** Processing errors. */
  error?: ClaimResponseError[];
}
/** This resource provides the adjudication details from the processing of a Claim resource. */
export const ClaimResponse: FhirSchema<ClaimResponse> = domainResource(
  'ClaimResponse',
  'This resource provides the adjudication details from the processing of a Claim resource.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for a claim response.'),
    status: one(
      oneOf('active', 'cancelled', 'draft', 'entered-in-error'),
      'The status of the resource instance.'
    ),
    type: one(CodeableConcept, 'More granular claim type.'),
    subType: one(CodeableConcept, 'More granular claim type.'),
    use: one(
      oneOf('claim', 'preauthorization', 'predetermination'),
      'A code to indicate whether the nature of the request is: to request adjudication of products and services previously rendered; or requesting authorization and adjudication for provision in the future; or requesting the non-binding adjudication of the listed products and services which could be provided in the future.'
    ),
    patient: one(Reference, 'The recipient of the products and services. Refers to: Patient.'),
    created: one(dateTime, 'Response creation date.'),
    insurer: one(Reference, 'Party responsible for reimbursement. Refers to: Organization.'),
    requestor: one(
      Reference,
      'Party responsible for the claim. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    request: one(Reference, 'Id of resource triggering adjudication. Refers to: Claim.'),
    outcome: one(
      oneOf('queued', 'complete', 'error', 'partial'),
      'The outcome of the claim, predetermination, or preauthorization processing.'
    ),
    disposition: one(string, 'Disposition Message.'),
    preAuthRef: one(string, 'Preauthorization reference.'),
    preAuthPeriod: one(Period, 'Preauthorization reference effective period.'),
    payeeType: one(CodeableConcept, 'Party to be paid any benefits payable.'),
    item: many(ClaimResponseItem, 'Adjudication for claim line items.'),
    addItem: many(ClaimResponseAddItem, 'Insurer added line items.'),
    adjudication: many(ClaimResponseItemAdjudication, 'Header-level adjudication.'),
    total: many(ClaimResponseTotal, 'Adjudication totals.'),
    payment: one(ClaimResponsePayment, 'Payment Details.'),
    fundsReserve: one(CodeableConcept, 'Funds reserved status.'),
    formCode: one(CodeableConcept, 'Printed form identifier.'),
    form: one(Attachment, 'Printed reference or actual form.'),
    processNote: many(ClaimResponseProcessNote, 'Note concerning adjudication.'),
    communicationRequest: many(
      Reference,
      'Request for additional information. Refers to: CommunicationRequest.'
    ),
    insurance: many(ClaimResponseInsurance, 'Patient insurance information.'),
    error: many(ClaimResponseError, 'Processing errors.'),
  }),
  { required: ['status', 'type', 'use', 'patient', 'created', 'insurer', 'outcome'] }
);
