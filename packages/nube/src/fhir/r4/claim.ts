// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, choice, date, dateTime, decimal, listedCode, many, one, positiveInt, required, string } from '../fields';
import { domainResource } from '../resource';
import { Address, Attachment, CodeableConcept, Identifier, Money, Period, Quantity, Reference } from './datatypes';

/** Prior or corollary claims. */
export type ClaimRelated = R4.ClaimRelated;
export const ClaimRelated: FhirSchema<ClaimRelated> = backbone("ClaimRelated", "Prior or corollary claims.", () => ({
  claim: one(Reference, "Reference to the related claim. Refers to: Claim."),
  relationship: one(CodeableConcept, "How the reference claim is related."),
  reference: one(Identifier, "File or case reference."),
}));

/** Recipient of benefits payable. */
export type ClaimPayee = R4.ClaimPayee;
export const ClaimPayee: FhirSchema<ClaimPayee> = backbone("ClaimPayee", "Recipient of benefits payable.", () => ({
  type: required(one(CodeableConcept, "Category of recipient.")),
  party: one(Reference, "Recipient reference. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson."),
}));

/** Members of the care team. */
export type ClaimCareTeam = R4.ClaimCareTeam;
export const ClaimCareTeam: FhirSchema<ClaimCareTeam> = backbone("ClaimCareTeam", "Members of the care team.", () => ({
  sequence: required(one(positiveInt, "Order of care team.")),
  provider: required(one(Reference, "Practitioner or organization. Refers to: Practitioner, PractitionerRole, Organization.")),
  responsible: one(boolean, "Indicator of the lead practitioner."),
  role: one(CodeableConcept, "Function within the team."),
  qualification: one(CodeableConcept, "Practitioner credential or specialization."),
}));

/** Supporting information. */
export type ClaimSupportingInfo = R4.ClaimSupportingInfo;
export const ClaimSupportingInfo: FhirSchema<ClaimSupportingInfo> = backbone("ClaimSupportingInfo", "Supporting information.", () => ({
  sequence: required(one(positiveInt, "Information instance identifier.")),
  category: required(one(CodeableConcept, "Classification of the supplied information.")),
  code: one(CodeableConcept, "Type of information."),
  timing: choice({ date, Period }, "When it occurred."),
  value: choice({ boolean, string, Quantity, Attachment, Reference }, "Data to be provided."),
  reason: one(CodeableConcept, "Explanation for the information."),
}));

/** Pertinent diagnosis information. */
export type ClaimDiagnosis = R4.ClaimDiagnosis;
export const ClaimDiagnosis: FhirSchema<ClaimDiagnosis> = backbone("ClaimDiagnosis", "Pertinent diagnosis information.", () => ({
  sequence: required(one(positiveInt, "Diagnosis instance identifier.")),
  diagnosis: required(choice({ CodeableConcept, Reference }, "Nature of illness or problem. Refers to: Condition.")),
  type: many(CodeableConcept, "Timing or nature of the diagnosis."),
  onAdmission: one(CodeableConcept, "Present on admission."),
  packageCode: one(CodeableConcept, "Package billing code."),
}));

/** Clinical procedures performed. */
export type ClaimProcedure = R4.ClaimProcedure;
export const ClaimProcedure: FhirSchema<ClaimProcedure> = backbone("ClaimProcedure", "Clinical procedures performed.", () => ({
  sequence: required(one(positiveInt, "Procedure instance identifier.")),
  type: many(CodeableConcept, "Category of Procedure."),
  date: one(dateTime, "When the procedure was performed."),
  procedure: required(choice({ CodeableConcept, Reference }, "Specific clinical procedure. Refers to: Procedure.")),
  udi: many(Reference, "Unique device identifier. Refers to: Device."),
}));

/** Patient insurance information. */
export type ClaimInsurance = R4.ClaimInsurance;
export const ClaimInsurance: FhirSchema<ClaimInsurance> = backbone("ClaimInsurance", "Patient insurance information.", () => ({
  sequence: required(one(positiveInt, "Insurance instance identifier.")),
  focal: required(one(boolean, "Coverage to be used for adjudication.")),
  identifier: one(Identifier, "Pre-assigned Claim number."),
  coverage: required(one(Reference, "Insurance information. Refers to: Coverage.")),
  businessArrangement: one(string, "Additional provider contract number."),
  preAuthRef: many(string, "Prior authorization reference number."),
  claimResponse: one(Reference, "Adjudication results. Refers to: ClaimResponse."),
}));

/** Details of the event. */
export type ClaimAccident = R4.ClaimAccident;
export const ClaimAccident: FhirSchema<ClaimAccident> = backbone("ClaimAccident", "Details of the event.", () => ({
  date: required(one(date, "When the incident occurred.")),
  type: one(CodeableConcept, "The nature of the accident."),
  location: choice({ Address, Reference }, "Where the event occurred. Refers to: Location."),
}));

/** Product or service provided. */
export type ClaimItemDetailSubDetail = R4.ClaimItemDetailSubDetail;
export const ClaimItemDetailSubDetail: FhirSchema<ClaimItemDetailSubDetail> = backbone("ClaimItemDetailSubDetail", "Product or service provided.", () => ({
  sequence: required(one(positiveInt, "Item instance identifier.")),
  revenue: one(CodeableConcept, "Revenue or cost center code."),
  category: one(CodeableConcept, "Benefit classification."),
  productOrService: required(one(CodeableConcept, "Billing, service, product, or drug code.")),
  modifier: many(CodeableConcept, "Service/Product billing modifiers."),
  programCode: many(CodeableConcept, "Program the product or service is provided under."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  udi: many(Reference, "Unique device identifier. Refers to: Device."),
}));

/** Product or service provided. */
export type ClaimItemDetail = R4.ClaimItemDetail;
export const ClaimItemDetail: FhirSchema<ClaimItemDetail> = backbone("ClaimItemDetail", "Product or service provided.", () => ({
  sequence: required(one(positiveInt, "Item instance identifier.")),
  revenue: one(CodeableConcept, "Revenue or cost center code."),
  category: one(CodeableConcept, "Benefit classification."),
  productOrService: required(one(CodeableConcept, "Billing, service, product, or drug code.")),
  modifier: many(CodeableConcept, "Service/Product billing modifiers."),
  programCode: many(CodeableConcept, "Program the product or service is provided under."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  udi: many(Reference, "Unique device identifier. Refers to: Device."),
  subDetail: many(ClaimItemDetailSubDetail),
}));

/** Product or service provided. */
export type ClaimItem = R4.ClaimItem;
export const ClaimItem: FhirSchema<ClaimItem> = backbone("ClaimItem", "Product or service provided.", () => ({
  sequence: required(one(positiveInt, "Item instance identifier.")),
  careTeamSequence: many(positiveInt, "Applicable careTeam members."),
  diagnosisSequence: many(positiveInt, "Applicable diagnoses."),
  procedureSequence: many(positiveInt, "Applicable procedures."),
  informationSequence: many(positiveInt, "Applicable exception and supporting information."),
  revenue: one(CodeableConcept, "Revenue or cost center code."),
  category: one(CodeableConcept, "Benefit classification."),
  productOrService: required(one(CodeableConcept, "Billing, service, product, or drug code.")),
  modifier: many(CodeableConcept, "Product or service billing modifiers."),
  programCode: many(CodeableConcept, "Program the product or service is provided under."),
  serviced: choice({ date, Period }, "Date or dates of service or product delivery."),
  location: choice({ CodeableConcept, Address, Reference }, "Place of service or where product was supplied. Refers to: Location."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  udi: many(Reference, "Unique device identifier. Refers to: Device."),
  bodySite: one(CodeableConcept, "Anatomical location."),
  subSite: many(CodeableConcept, "Anatomical sub-location."),
  encounter: many(Reference, "Encounters related to this billed item. Refers to: Encounter."),
  detail: many(ClaimItemDetail),
}));

/** A provider issued list of professional services and products which have been provided, or are to be provided, to a patient which is sent to an insurer for reimbursement. */
export type Claim = R4.Claim;
export const Claim: FhirSchema<Claim> = domainResource("Claim", "A provider issued list of professional services and products which have been provided, or are to be provided, to a patient which is sent to an insurer for reimbursement.", () => ({
  identifier: many(Identifier, "Business Identifier for claim."),
  status: required(one(listedCode("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance.")),
  type: required(one(CodeableConcept, "Category or discipline.")),
  subType: one(CodeableConcept, "More granular claim type."),
  use: required(one(listedCode("claim", "preauthorization", "predetermination"), "A code to indicate whether the nature of the request is: to request adjudication of products and services previously rendered; or requesting authorization and adjudication for provision in the future; or requesting the non-binding adjudication of the listed products and services which could be provided in the future.")),
  patient: required(one(Reference, "The recipient of the products and services. Refers to: Patient.")),
  billablePeriod: one(Period, "Relevant time frame for the claim."),
  created: required(one(dateTime, "Resource creation date.")),
  enterer: one(Reference, "Author of the claim. Refers to: Practitioner, PractitionerRole."),
  insurer: one(Reference, "Target. Refers to: Organization."),
  provider: required(one(Reference, "Party responsible for the claim. Refers to: Practitioner, PractitionerRole, Organization.")),
  priority: required(one(CodeableConcept, "Desired processing ugency.")),
  fundsReserve: one(CodeableConcept, "For whom to reserve funds."),
  related: many(ClaimRelated),
  prescription: one(Reference, "Prescription authorizing services and products. Refers to: DeviceRequest, MedicationRequest, VisionPrescription."),
  originalPrescription: one(Reference, "Original prescription if superseded by fulfiller. Refers to: DeviceRequest, MedicationRequest, VisionPrescription."),
  payee: one(ClaimPayee),
  referral: one(Reference, "Treatment referral. Refers to: ServiceRequest."),
  facility: one(Reference, "Servicing facility. Refers to: Location."),
  careTeam: many(ClaimCareTeam),
  supportingInfo: many(ClaimSupportingInfo),
  diagnosis: many(ClaimDiagnosis),
  procedure: many(ClaimProcedure),
  insurance: required(many(ClaimInsurance)),
  accident: one(ClaimAccident),
  item: many(ClaimItem),
  total: one(Money, "Total claim cost."),
}));

