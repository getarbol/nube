// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { date, dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Money, Period, Reference } from './datatypes';

/** Settlement particulars. */
export type PaymentReconciliationDetail = R4.PaymentReconciliationDetail;
export const PaymentReconciliationDetail: FhirSchema<PaymentReconciliationDetail> = backbone("PaymentReconciliationDetail", "Settlement particulars.", () => ({
  identifier: one(Identifier, "Business identifier of the payment detail."),
  predecessor: one(Identifier, "Business identifier of the prior payment detail."),
  type: one(CodeableConcept, "Category of payment."),
  request: one(Reference, "Request giving rise to the payment."),
  submitter: one(Reference, "Submitter of the request. Refers to: Practitioner, PractitionerRole, Organization."),
  response: one(Reference, "Response committing to a payment."),
  date: one(date, "Date of commitment to pay."),
  responsible: one(Reference, "Contact for the response. Refers to: PractitionerRole."),
  payee: one(Reference, "Recipient of the payment. Refers to: Practitioner, PractitionerRole, Organization."),
  amount: one(Money, "Amount allocated to this payable."),
}), { required: ["type"] });

/** Note concerning processing. */
export type PaymentReconciliationProcessNote = R4.PaymentReconciliationProcessNote;
export const PaymentReconciliationProcessNote: FhirSchema<PaymentReconciliationProcessNote> = backbone("PaymentReconciliationProcessNote", "Note concerning processing.", () => ({
  type: one(oneOf("display", "print", "printoper"), "The business purpose of the note text."),
  text: one(string, "Note explanatory text."),
}));

/** This resource provides the details including amount of a payment and allocates the payment items being paid. */
export type PaymentReconciliation = R4.PaymentReconciliation;
export const PaymentReconciliation: FhirSchema<PaymentReconciliation> = domainResource("PaymentReconciliation", "This resource provides the details including amount of a payment and allocates the payment items being paid.", () => ({
  identifier: many(Identifier, "Business Identifier for a payment reconciliation."),
  status: one(oneOf("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance."),
  period: one(Period, "Period covered."),
  created: one(dateTime, "Creation date."),
  paymentIssuer: one(Reference, "Party generating payment. Refers to: Organization."),
  request: one(Reference, "Reference to requesting resource. Refers to: Task."),
  requestor: one(Reference, "Responsible practitioner. Refers to: Practitioner, PractitionerRole, Organization."),
  outcome: one(oneOf("queued", "complete", "error", "partial"), "The outcome of a request for a reconciliation."),
  disposition: one(string, "Disposition message."),
  paymentDate: one(date, "When payment issued."),
  paymentAmount: one(Money, "Total amount of Payment."),
  paymentIdentifier: one(Identifier, "Business identifier for the payment."),
  detail: many(PaymentReconciliationDetail, "Settlement particulars."),
  formCode: one(CodeableConcept, "Printed form identifier."),
  processNote: many(PaymentReconciliationProcessNote, "Note concerning processing."),
}), { required: ["status", "created", "paymentDate", "paymentAmount"] });

