// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, dateTime, decimal, many, one, oneOf, positiveInt, string, unsignedInt } from '../fields';
import { domainResource } from '../resource';
import { Address, Attachment, CodeableConcept, Coding, Identifier, Money, Period, Quantity, Reference } from './datatypes';

/** Prior or corollary claims. */
export type ExplanationOfBenefitRelated = R4.ExplanationOfBenefitRelated;
export const ExplanationOfBenefitRelated: FhirSchema<ExplanationOfBenefitRelated> = backbone("ExplanationOfBenefitRelated", "Prior or corollary claims.", () => ({
  claim: one(Reference, "Reference to the related claim. Refers to: Claim."),
  relationship: one(CodeableConcept, "How the reference claim is related."),
  reference: one(Identifier, "File or case reference."),
}));

/** Recipient of benefits payable. */
export type ExplanationOfBenefitPayee = R4.ExplanationOfBenefitPayee;
export const ExplanationOfBenefitPayee: FhirSchema<ExplanationOfBenefitPayee> = backbone("ExplanationOfBenefitPayee", "Recipient of benefits payable.", () => ({
  type: one(CodeableConcept, "Category of recipient."),
  party: one(Reference, "Recipient reference. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson."),
}));

/** Care Team members. */
export type ExplanationOfBenefitCareTeam = R4.ExplanationOfBenefitCareTeam;
export const ExplanationOfBenefitCareTeam: FhirSchema<ExplanationOfBenefitCareTeam> = backbone("ExplanationOfBenefitCareTeam", "Care Team members.", () => ({
  sequence: one(positiveInt, "Order of care team."),
  provider: one(Reference, "Practitioner or organization. Refers to: Practitioner, PractitionerRole, Organization."),
  responsible: one(boolean, "Indicator of the lead practitioner."),
  role: one(CodeableConcept, "Function within the team."),
  qualification: one(CodeableConcept, "Practitioner credential or specialization."),
}), { required: ["sequence", "provider"] });

/** Supporting information. */
export type ExplanationOfBenefitSupportingInfo = R4.ExplanationOfBenefitSupportingInfo;
export const ExplanationOfBenefitSupportingInfo: FhirSchema<ExplanationOfBenefitSupportingInfo> = backbone("ExplanationOfBenefitSupportingInfo", "Supporting information.", () => ({
  sequence: one(positiveInt, "Information instance identifier."),
  category: one(CodeableConcept, "Classification of the supplied information."),
  code: one(CodeableConcept, "Type of information."),
  timingDate: one(date, "When it occurred."),
  timingPeriod: one(Period, "When it occurred."),
  valueBoolean: one(boolean, "Data to be provided."),
  valueString: one(string, "Data to be provided."),
  valueQuantity: one(Quantity, "Data to be provided."),
  valueAttachment: one(Attachment, "Data to be provided."),
  valueReference: one(Reference, "Data to be provided."),
  reason: one(Coding, "Explanation for the information."),
}), { required: ["sequence", "category"], choices: { "timing[x]": ["timingDate", "timingPeriod"], "value[x]": ["valueBoolean", "valueString", "valueQuantity", "valueAttachment", "valueReference"] } });

/** Pertinent diagnosis information. */
export type ExplanationOfBenefitDiagnosis = R4.ExplanationOfBenefitDiagnosis;
export const ExplanationOfBenefitDiagnosis: FhirSchema<ExplanationOfBenefitDiagnosis> = backbone("ExplanationOfBenefitDiagnosis", "Pertinent diagnosis information.", () => ({
  sequence: one(positiveInt, "Diagnosis instance identifier."),
  diagnosisCodeableConcept: one(CodeableConcept, "Nature of illness or problem. Refers to: Condition."),
  diagnosisReference: one(Reference, "Nature of illness or problem. Refers to: Condition."),
  type: many(CodeableConcept, "Timing or nature of the diagnosis."),
  onAdmission: one(CodeableConcept, "Present on admission."),
  packageCode: one(CodeableConcept, "Package billing code."),
}), { required: ["sequence"], requiredChoices: { "diagnosis[x]": ["diagnosisCodeableConcept", "diagnosisReference"] } });

/** Clinical procedures performed. */
export type ExplanationOfBenefitProcedure = R4.ExplanationOfBenefitProcedure;
export const ExplanationOfBenefitProcedure: FhirSchema<ExplanationOfBenefitProcedure> = backbone("ExplanationOfBenefitProcedure", "Clinical procedures performed.", () => ({
  sequence: one(positiveInt, "Procedure instance identifier."),
  type: many(CodeableConcept, "Category of Procedure."),
  date: one(dateTime, "When the procedure was performed."),
  procedureCodeableConcept: one(CodeableConcept, "Specific clinical procedure. Refers to: Procedure."),
  procedureReference: one(Reference, "Specific clinical procedure. Refers to: Procedure."),
  udi: many(Reference, "Unique device identifier. Refers to: Device."),
}), { required: ["sequence"], requiredChoices: { "procedure[x]": ["procedureCodeableConcept", "procedureReference"] } });

/** Patient insurance information. */
export type ExplanationOfBenefitInsurance = R4.ExplanationOfBenefitInsurance;
export const ExplanationOfBenefitInsurance: FhirSchema<ExplanationOfBenefitInsurance> = backbone("ExplanationOfBenefitInsurance", "Patient insurance information.", () => ({
  focal: one(boolean, "Coverage to be used for adjudication."),
  coverage: one(Reference, "Insurance information. Refers to: Coverage."),
  preAuthRef: many(string, "Prior authorization reference number."),
}), { required: ["focal", "coverage"] });

/** Details of the event. */
export type ExplanationOfBenefitAccident = R4.ExplanationOfBenefitAccident;
export const ExplanationOfBenefitAccident: FhirSchema<ExplanationOfBenefitAccident> = backbone("ExplanationOfBenefitAccident", "Details of the event.", () => ({
  date: one(date, "When the incident occurred."),
  type: one(CodeableConcept, "The nature of the accident."),
  locationAddress: one(Address, "Where the event occurred. Refers to: Location."),
  locationReference: one(Reference, "Where the event occurred. Refers to: Location."),
}), { choices: { "location[x]": ["locationAddress", "locationReference"] } });

/** Adjudication details. */
export type ExplanationOfBenefitItemAdjudication = R4.ExplanationOfBenefitItemAdjudication;
export const ExplanationOfBenefitItemAdjudication: FhirSchema<ExplanationOfBenefitItemAdjudication> = backbone("ExplanationOfBenefitItemAdjudication", "Adjudication details.", () => ({
  category: one(CodeableConcept, "Type of adjudication information."),
  reason: one(CodeableConcept, "Explanation of adjudication outcome."),
  amount: one(Money, "Monetary amount."),
  value: one(decimal, "Non-monitary value."),
}), { required: ["category"] });

/** Additional items. */
export type ExplanationOfBenefitItemDetailSubDetail = R4.ExplanationOfBenefitItemDetailSubDetail;
export const ExplanationOfBenefitItemDetailSubDetail: FhirSchema<ExplanationOfBenefitItemDetailSubDetail> = backbone("ExplanationOfBenefitItemDetailSubDetail", "Additional items.", () => ({
  sequence: one(positiveInt, "Product or service provided."),
  revenue: one(CodeableConcept, "Revenue or cost center code."),
  category: one(CodeableConcept, "Benefit classification."),
  productOrService: one(CodeableConcept, "Billing, service, product, or drug code."),
  modifier: many(CodeableConcept, "Service/Product billing modifiers."),
  programCode: many(CodeableConcept, "Program the product or service is provided under."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  udi: many(Reference, "Unique device identifier. Refers to: Device."),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: many(ExplanationOfBenefitItemAdjudication, "Subdetail level adjudication details."),
}), { required: ["sequence", "productOrService"] });

/** Additional items. */
export type ExplanationOfBenefitItemDetail = R4.ExplanationOfBenefitItemDetail;
export const ExplanationOfBenefitItemDetail: FhirSchema<ExplanationOfBenefitItemDetail> = backbone("ExplanationOfBenefitItemDetail", "Additional items.", () => ({
  sequence: one(positiveInt, "Product or service provided."),
  revenue: one(CodeableConcept, "Revenue or cost center code."),
  category: one(CodeableConcept, "Benefit classification."),
  productOrService: one(CodeableConcept, "Billing, service, product, or drug code."),
  modifier: many(CodeableConcept, "Service/Product billing modifiers."),
  programCode: many(CodeableConcept, "Program the product or service is provided under."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  udi: many(Reference, "Unique device identifier. Refers to: Device."),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: many(ExplanationOfBenefitItemAdjudication, "Detail level adjudication details."),
  subDetail: many(ExplanationOfBenefitItemDetailSubDetail, "Additional items."),
}), { required: ["sequence", "productOrService"] });

/** Product or service provided. */
export type ExplanationOfBenefitItem = R4.ExplanationOfBenefitItem;
export const ExplanationOfBenefitItem: FhirSchema<ExplanationOfBenefitItem> = backbone("ExplanationOfBenefitItem", "Product or service provided.", () => ({
  sequence: one(positiveInt, "Item instance identifier."),
  careTeamSequence: many(positiveInt, "Applicable care team members."),
  diagnosisSequence: many(positiveInt, "Applicable diagnoses."),
  procedureSequence: many(positiveInt, "Applicable procedures."),
  informationSequence: many(positiveInt, "Applicable exception and supporting information."),
  revenue: one(CodeableConcept, "Revenue or cost center code."),
  category: one(CodeableConcept, "Benefit classification."),
  productOrService: one(CodeableConcept, "Billing, service, product, or drug code."),
  modifier: many(CodeableConcept, "Product or service billing modifiers."),
  programCode: many(CodeableConcept, "Program the product or service is provided under."),
  servicedDate: one(date, "Date or dates of service or product delivery."),
  servicedPeriod: one(Period, "Date or dates of service or product delivery."),
  locationCodeableConcept: one(CodeableConcept, "Place of service or where product was supplied. Refers to: Location."),
  locationAddress: one(Address, "Place of service or where product was supplied. Refers to: Location."),
  locationReference: one(Reference, "Place of service or where product was supplied. Refers to: Location."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  udi: many(Reference, "Unique device identifier. Refers to: Device."),
  bodySite: one(CodeableConcept, "Anatomical location."),
  subSite: many(CodeableConcept, "Anatomical sub-location."),
  encounter: many(Reference, "Encounters related to this billed item. Refers to: Encounter."),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: many(ExplanationOfBenefitItemAdjudication, "Adjudication details."),
  detail: many(ExplanationOfBenefitItemDetail, "Additional items."),
}), { required: ["sequence", "productOrService"], choices: { "serviced[x]": ["servicedDate", "servicedPeriod"], "location[x]": ["locationCodeableConcept", "locationAddress", "locationReference"] } });

/** Insurer added line items. */
export type ExplanationOfBenefitAddItemDetailSubDetail = R4.ExplanationOfBenefitAddItemDetailSubDetail;
export const ExplanationOfBenefitAddItemDetailSubDetail: FhirSchema<ExplanationOfBenefitAddItemDetailSubDetail> = backbone("ExplanationOfBenefitAddItemDetailSubDetail", "Insurer added line items.", () => ({
  productOrService: one(CodeableConcept, "Billing, service, product, or drug code."),
  modifier: many(CodeableConcept, "Service/Product billing modifiers."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: many(ExplanationOfBenefitItemAdjudication, "Added items adjudication."),
}), { required: ["productOrService"] });

/** Insurer added line items. */
export type ExplanationOfBenefitAddItemDetail = R4.ExplanationOfBenefitAddItemDetail;
export const ExplanationOfBenefitAddItemDetail: FhirSchema<ExplanationOfBenefitAddItemDetail> = backbone("ExplanationOfBenefitAddItemDetail", "Insurer added line items.", () => ({
  productOrService: one(CodeableConcept, "Billing, service, product, or drug code."),
  modifier: many(CodeableConcept, "Service/Product billing modifiers."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: many(ExplanationOfBenefitItemAdjudication, "Added items adjudication."),
  subDetail: many(ExplanationOfBenefitAddItemDetailSubDetail, "Insurer added line items."),
}), { required: ["productOrService"] });

/** Insurer added line items. */
export type ExplanationOfBenefitAddItem = R4.ExplanationOfBenefitAddItem;
export const ExplanationOfBenefitAddItem: FhirSchema<ExplanationOfBenefitAddItem> = backbone("ExplanationOfBenefitAddItem", "Insurer added line items.", () => ({
  itemSequence: many(positiveInt, "Item sequence number."),
  detailSequence: many(positiveInt, "Detail sequence number."),
  subDetailSequence: many(positiveInt, "Subdetail sequence number."),
  provider: many(Reference, "Authorized providers. Refers to: Practitioner, PractitionerRole, Organization."),
  productOrService: one(CodeableConcept, "Billing, service, product, or drug code."),
  modifier: many(CodeableConcept, "Service/Product billing modifiers."),
  programCode: many(CodeableConcept, "Program the product or service is provided under."),
  servicedDate: one(date, "Date or dates of service or product delivery."),
  servicedPeriod: one(Period, "Date or dates of service or product delivery."),
  locationCodeableConcept: one(CodeableConcept, "Place of service or where product was supplied. Refers to: Location."),
  locationAddress: one(Address, "Place of service or where product was supplied. Refers to: Location."),
  locationReference: one(Reference, "Place of service or where product was supplied. Refers to: Location."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  factor: one(decimal, "Price scaling factor."),
  net: one(Money, "Total item cost."),
  bodySite: one(CodeableConcept, "Anatomical location."),
  subSite: many(CodeableConcept, "Anatomical sub-location."),
  noteNumber: many(positiveInt, "Applicable note numbers."),
  adjudication: many(ExplanationOfBenefitItemAdjudication, "Added items adjudication."),
  detail: many(ExplanationOfBenefitAddItemDetail, "Insurer added line items."),
}), { required: ["productOrService"], choices: { "serviced[x]": ["servicedDate", "servicedPeriod"], "location[x]": ["locationCodeableConcept", "locationAddress", "locationReference"] } });

/** Adjudication totals. */
export type ExplanationOfBenefitTotal = R4.ExplanationOfBenefitTotal;
export const ExplanationOfBenefitTotal: FhirSchema<ExplanationOfBenefitTotal> = backbone("ExplanationOfBenefitTotal", "Adjudication totals.", () => ({
  category: one(CodeableConcept, "Type of adjudication information."),
  amount: one(Money, "Financial total for the category."),
}), { required: ["category", "amount"] });

/** Payment Details. */
export type ExplanationOfBenefitPayment = R4.ExplanationOfBenefitPayment;
export const ExplanationOfBenefitPayment: FhirSchema<ExplanationOfBenefitPayment> = backbone("ExplanationOfBenefitPayment", "Payment Details.", () => ({
  type: one(CodeableConcept, "Partial or complete payment."),
  adjustment: one(Money, "Payment adjustment for non-claim issues."),
  adjustmentReason: one(CodeableConcept, "Explanation for the variance."),
  date: one(date, "Expected date of payment."),
  amount: one(Money, "Payable amount after adjustment."),
  identifier: one(Identifier, "Business identifier for the payment."),
}));

/** Note concerning adjudication. */
export type ExplanationOfBenefitProcessNote = R4.ExplanationOfBenefitProcessNote;
export const ExplanationOfBenefitProcessNote: FhirSchema<ExplanationOfBenefitProcessNote> = backbone("ExplanationOfBenefitProcessNote", "Note concerning adjudication.", () => ({
  number: one(positiveInt, "Note instance identifier."),
  type: one(oneOf("display", "print", "printoper"), "The business purpose of the note text."),
  text: one(string, "Note explanatory text."),
  language: one(CodeableConcept, "Language of the text."),
}));

/** Benefit Summary. */
export type ExplanationOfBenefitBenefitBalanceFinancial = R4.ExplanationOfBenefitBenefitBalanceFinancial;
export const ExplanationOfBenefitBenefitBalanceFinancial: FhirSchema<ExplanationOfBenefitBenefitBalanceFinancial> = backbone("ExplanationOfBenefitBenefitBalanceFinancial", "Benefit Summary.", () => ({
  type: one(CodeableConcept, "Benefit classification."),
  allowedUnsignedInt: one(unsignedInt, "Benefits allowed."),
  allowedString: one(string, "Benefits allowed."),
  allowedMoney: one(Money, "Benefits allowed."),
  usedUnsignedInt: one(unsignedInt, "Benefits used."),
  usedMoney: one(Money, "Benefits used."),
}), { required: ["type"], choices: { "allowed[x]": ["allowedUnsignedInt", "allowedString", "allowedMoney"], "used[x]": ["usedUnsignedInt", "usedMoney"] } });

/** Balance by Benefit Category. */
export type ExplanationOfBenefitBenefitBalance = R4.ExplanationOfBenefitBenefitBalance;
export const ExplanationOfBenefitBenefitBalance: FhirSchema<ExplanationOfBenefitBenefitBalance> = backbone("ExplanationOfBenefitBenefitBalance", "Balance by Benefit Category.", () => ({
  category: one(CodeableConcept, "Benefit classification."),
  excluded: one(boolean, "Excluded from the plan."),
  name: one(string, "Short name for the benefit."),
  description: one(string, "Description of the benefit or services covered."),
  network: one(CodeableConcept, "In or out of network."),
  unit: one(CodeableConcept, "Individual or family."),
  term: one(CodeableConcept, "Annual or lifetime."),
  financial: many(ExplanationOfBenefitBenefitBalanceFinancial, "Benefit Summary."),
}), { required: ["category"] });

/** This resource provides: the claim details; adjudication details from the processing of a Claim; and optionally account balance information, for informing the subscriber of the benefits provided. */
export type ExplanationOfBenefit = R4.ExplanationOfBenefit;
export const ExplanationOfBenefit: FhirSchema<ExplanationOfBenefit> = domainResource("ExplanationOfBenefit", "This resource provides: the claim details; adjudication details from the processing of a Claim; and optionally account balance information, for informing the subscriber of the benefits provided.", () => ({
  identifier: many(Identifier, "Business Identifier for the resource."),
  status: one(oneOf("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance."),
  type: one(CodeableConcept, "Category or discipline."),
  subType: one(CodeableConcept, "More granular claim type."),
  use: one(oneOf("claim", "preauthorization", "predetermination"), "A code to indicate whether the nature of the request is: to request adjudication of products and services previously rendered; or requesting authorization and adjudication for provision in the future; or requesting the non-binding adjudication of the listed products and services which could be provided in the future."),
  patient: one(Reference, "The recipient of the products and services. Refers to: Patient."),
  billablePeriod: one(Period, "Relevant time frame for the claim."),
  created: one(dateTime, "Response creation date."),
  enterer: one(Reference, "Author of the claim. Refers to: Practitioner, PractitionerRole."),
  insurer: one(Reference, "Party responsible for reimbursement. Refers to: Organization."),
  provider: one(Reference, "Party responsible for the claim. Refers to: Practitioner, PractitionerRole, Organization."),
  priority: one(CodeableConcept, "Desired processing urgency."),
  fundsReserveRequested: one(CodeableConcept, "For whom to reserve funds."),
  fundsReserve: one(CodeableConcept, "Funds reserved status."),
  related: many(ExplanationOfBenefitRelated, "Prior or corollary claims."),
  prescription: one(Reference, "Prescription authorizing services or products. Refers to: MedicationRequest, VisionPrescription."),
  originalPrescription: one(Reference, "Original prescription if superceded by fulfiller. Refers to: MedicationRequest."),
  payee: one(ExplanationOfBenefitPayee, "Recipient of benefits payable."),
  referral: one(Reference, "Treatment Referral. Refers to: ServiceRequest."),
  facility: one(Reference, "Servicing Facility. Refers to: Location."),
  claim: one(Reference, "Claim reference. Refers to: Claim."),
  claimResponse: one(Reference, "Claim response reference. Refers to: ClaimResponse."),
  outcome: one(oneOf("queued", "complete", "error", "partial"), "The outcome of the claim, predetermination, or preauthorization processing."),
  disposition: one(string, "Disposition Message."),
  preAuthRef: many(string, "Preauthorization reference."),
  preAuthRefPeriod: many(Period, "Preauthorization in-effect period."),
  careTeam: many(ExplanationOfBenefitCareTeam, "Care Team members."),
  supportingInfo: many(ExplanationOfBenefitSupportingInfo, "Supporting information."),
  diagnosis: many(ExplanationOfBenefitDiagnosis, "Pertinent diagnosis information."),
  procedure: many(ExplanationOfBenefitProcedure, "Clinical procedures performed."),
  precedence: one(positiveInt, "Precedence (primary, secondary, etc.)."),
  insurance: many(ExplanationOfBenefitInsurance, "Patient insurance information."),
  accident: one(ExplanationOfBenefitAccident, "Details of the event."),
  item: many(ExplanationOfBenefitItem, "Product or service provided."),
  addItem: many(ExplanationOfBenefitAddItem, "Insurer added line items."),
  adjudication: many(ExplanationOfBenefitItemAdjudication, "Header-level adjudication."),
  total: many(ExplanationOfBenefitTotal, "Adjudication totals."),
  payment: one(ExplanationOfBenefitPayment, "Payment Details."),
  formCode: one(CodeableConcept, "Printed form identifier."),
  form: one(Attachment, "Printed reference or actual form."),
  processNote: many(ExplanationOfBenefitProcessNote, "Note concerning adjudication."),
  benefitPeriod: one(Period, "When the benefits are applicable."),
  benefitBalance: many(ExplanationOfBenefitBenefitBalance, "Balance by Benefit Category."),
}), { required: ["status", "type", "use", "patient", "created", "insurer", "provider", "outcome", "insurance"] });

