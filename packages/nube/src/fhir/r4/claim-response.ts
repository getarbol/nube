// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, choice, date, dateTime, decimal, listedCode, many, one, positiveInt, required, string } from '../fields';
import { domainResource } from '../resource';
import { Address, Attachment, CodeableConcept, Identifier, Money, Period, Quantity, Reference } from './datatypes';

/** Adjudication details. */
export type ClaimResponseItemAdjudication = R4.ClaimResponseItemAdjudication;
export const ClaimResponseItemAdjudication: FhirSchema<ClaimResponseItemAdjudication> = backbone("ClaimResponseItemAdjudication", "Adjudication details.", () => ({
  category: required(one(CodeableConcept, "Type of adjudication information.")),
  reason: one(CodeableConcept, "Explanation of adjudication outcome."),
  amount: one(Money, "Monetary amount."),
  value: one(decimal, "Non-monetary value."),
}));

/** Adjudication for claim sub-details. */
export type ClaimResponseItemDetailSubDetail = R4.ClaimResponseItemDetailSubDetail;
export const ClaimResponseItemDetailSubDetail: FhirSchema<ClaimResponseItemDetailSubDetail> = backbone("ClaimResponseItemDetailSubDetail", "Adjudication for claim sub-details.", () => ({
  subDetailSequence: required(one(positiveInt, "Claim sub-detail instance identifier.")),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: many(ClaimResponseItemAdjudication, "Subdetail level adjudication details."),
}));

/** Adjudication for claim details. */
export type ClaimResponseItemDetail = R4.ClaimResponseItemDetail;
export const ClaimResponseItemDetail: FhirSchema<ClaimResponseItemDetail> = backbone("ClaimResponseItemDetail", "Adjudication for claim details.", () => ({
  detailSequence: required(one(positiveInt, "Claim detail instance identifier.")),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: required(many(ClaimResponseItemAdjudication, "Detail level adjudication details.")),
  subDetail: many(ClaimResponseItemDetailSubDetail),
}));

/** Adjudication for claim line items. */
export type ClaimResponseItem = R4.ClaimResponseItem;
export const ClaimResponseItem: FhirSchema<ClaimResponseItem> = backbone("ClaimResponseItem", "Adjudication for claim line items.", () => ({
  itemSequence: required(one(positiveInt, "Claim item instance identifier.")),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: required(many(ClaimResponseItemAdjudication)),
  detail: many(ClaimResponseItemDetail),
}));

/** Insurer added line items. */
export type ClaimResponseAddItemDetailSubDetail = R4.ClaimResponseAddItemDetailSubDetail;
export const ClaimResponseAddItemDetailSubDetail: FhirSchema<ClaimResponseAddItemDetailSubDetail> = backbone("ClaimResponseAddItemDetailSubDetail", "Insurer added line items.", () => ({
  productOrService: required(one(CodeableConcept, "Billing, service, product, or drug code.")),
  modifier: many(CodeableConcept, "Service/Product billing modifiers."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: required(many(ClaimResponseItemAdjudication, "Added items detail adjudication.")),
}));

/** Insurer added line details. */
export type ClaimResponseAddItemDetail = R4.ClaimResponseAddItemDetail;
export const ClaimResponseAddItemDetail: FhirSchema<ClaimResponseAddItemDetail> = backbone("ClaimResponseAddItemDetail", "Insurer added line details.", () => ({
  productOrService: required(one(CodeableConcept, "Billing, service, product, or drug code.")),
  modifier: many(CodeableConcept, "Service/Product billing modifiers."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: required(many(ClaimResponseItemAdjudication, "Added items detail adjudication.")),
  subDetail: many(ClaimResponseAddItemDetailSubDetail),
}));

/** Insurer added line items. */
export type ClaimResponseAddItem = R4.ClaimResponseAddItem;
export const ClaimResponseAddItem: FhirSchema<ClaimResponseAddItem> = backbone("ClaimResponseAddItem", "Insurer added line items.", () => ({
  itemSequence: many(positiveInt, "Item sequence number."),
  detailSequence: many(positiveInt, "Detail sequence number."),
  subdetailSequence: many(positiveInt, "Subdetail sequence number."),
  provider: many(Reference, "Authorized providers. Refers to: Practitioner, PractitionerRole, Organization."),
  productOrService: required(one(CodeableConcept, "Billing, service, product, or drug code.")),
  modifier: many(CodeableConcept, "Service/Product billing modifiers."),
  programCode: many(CodeableConcept, "Program the product or service is provided under."),
  serviced: choice({ date, Period }, "Date or dates of service or product delivery."),
  location: choice({ CodeableConcept, Address, Reference }, "Place of service or where product was supplied. Refers to: Location."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  bodySite: one(CodeableConcept, "Anatomical location."),
  subSite: many(CodeableConcept, "Anatomical sub-location."),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: required(many(ClaimResponseItemAdjudication, "Added items adjudication.")),
  detail: many(ClaimResponseAddItemDetail),
}));

/** Adjudication totals. */
export type ClaimResponseTotal = R4.ClaimResponseTotal;
export const ClaimResponseTotal: FhirSchema<ClaimResponseTotal> = backbone("ClaimResponseTotal", "Adjudication totals.", () => ({
  category: required(one(CodeableConcept, "Type of adjudication information.")),
  amount: required(one(Money, "Financial total for the category.")),
}));

/** Payment Details. */
export type ClaimResponsePayment = R4.ClaimResponsePayment;
export const ClaimResponsePayment: FhirSchema<ClaimResponsePayment> = backbone("ClaimResponsePayment", "Payment Details.", () => ({
  type: required(one(CodeableConcept, "Partial or complete payment.")),
  adjustment: one(Money, "Payment adjustment for non-claim issues."),
  adjustmentReason: one(CodeableConcept, "Explanation for the adjustment."),
  date: one(date, "Expected date of payment."),
  amount: required(one(Money, "Payable amount after adjustment.")),
  identifier: one(Identifier, "Business identifier for the payment."),
}));

/** Note concerning adjudication. */
export type ClaimResponseProcessNote = R4.ClaimResponseProcessNote;
export const ClaimResponseProcessNote: FhirSchema<ClaimResponseProcessNote> = backbone("ClaimResponseProcessNote", "Note concerning adjudication.", () => ({
  number: one(positiveInt, "Note instance identifier."),
  type: one(listedCode("display", "print", "printoper"), "The business purpose of the note text."),
  text: required(one(string, "Note explanatory text.")),
  language: one(CodeableConcept, "Language of the text."),
}));

/** Patient insurance information. */
export type ClaimResponseInsurance = R4.ClaimResponseInsurance;
export const ClaimResponseInsurance: FhirSchema<ClaimResponseInsurance> = backbone("ClaimResponseInsurance", "Patient insurance information.", () => ({
  sequence: required(one(positiveInt, "Insurance instance identifier.")),
  focal: required(one(boolean, "Coverage to be used for adjudication.")),
  coverage: required(one(Reference, "Insurance information. Refers to: Coverage.")),
  businessArrangement: one(string, "Additional provider contract number."),
  claimResponse: one(Reference, "Adjudication results. Refers to: ClaimResponse."),
}));

/** Processing errors. */
export type ClaimResponseError = R4.ClaimResponseError;
export const ClaimResponseError: FhirSchema<ClaimResponseError> = backbone("ClaimResponseError", "Processing errors.", () => ({
  itemSequence: one(positiveInt, "Item sequence number."),
  detailSequence: one(positiveInt, "Detail sequence number."),
  subDetailSequence: one(positiveInt, "Subdetail sequence number."),
  code: required(one(CodeableConcept, "Error code detailing processing issues.")),
}));

/** This resource provides the adjudication details from the processing of a Claim resource. */
export type ClaimResponse = R4.ClaimResponse;
export const ClaimResponse: FhirSchema<ClaimResponse> = domainResource("ClaimResponse", "This resource provides the adjudication details from the processing of a Claim resource.", () => ({
  identifier: many(Identifier, "Business Identifier for a claim response."),
  status: required(one(listedCode("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance.")),
  type: required(one(CodeableConcept, "More granular claim type.")),
  subType: one(CodeableConcept, "More granular claim type."),
  use: required(one(listedCode("claim", "preauthorization", "predetermination"), "A code to indicate whether the nature of the request is: to request adjudication of products and services previously rendered; or requesting authorization and adjudication for provision in the future; or requesting the non-binding adjudication of the listed products and services which could be provided in the future.")),
  patient: required(one(Reference, "The recipient of the products and services. Refers to: Patient.")),
  created: required(one(dateTime, "Response creation date.")),
  insurer: required(one(Reference, "Party responsible for reimbursement. Refers to: Organization.")),
  requestor: one(Reference, "Party responsible for the claim. Refers to: Practitioner, PractitionerRole, Organization."),
  request: one(Reference, "Id of resource triggering adjudication. Refers to: Claim."),
  outcome: required(one(listedCode("queued", "complete", "error", "partial"), "The outcome of the claim, predetermination, or preauthorization processing.")),
  disposition: one(string, "Disposition Message."),
  preAuthRef: one(string, "Preauthorization reference."),
  preAuthPeriod: one(Period, "Preauthorization reference effective period."),
  payeeType: one(CodeableConcept, "Party to be paid any benefits payable."),
  item: many(ClaimResponseItem),
  addItem: many(ClaimResponseAddItem),
  adjudication: many(ClaimResponseItemAdjudication, "Header-level adjudication."),
  total: many(ClaimResponseTotal),
  payment: one(ClaimResponsePayment),
  fundsReserve: one(CodeableConcept, "Funds reserved status."),
  formCode: one(CodeableConcept, "Printed form identifier."),
  form: one(Attachment, "Printed reference or actual form."),
  processNote: many(ClaimResponseProcessNote),
  communicationRequest: many(Reference, "Request for additional information. Refers to: CommunicationRequest."),
  insurance: many(ClaimResponseInsurance),
  error: many(ClaimResponseError),
}));

