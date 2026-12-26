// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { date, dateTime, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Money, Reference } from './datatypes';

/** This resource provides the status of the payment for goods and services rendered, and the request and response resource references. */
export type PaymentNotice = R4.PaymentNotice;
export const PaymentNotice: FhirSchema<PaymentNotice> = domainResource("PaymentNotice", "This resource provides the status of the payment for goods and services rendered, and the request and response resource references.", () => ({
  identifier: many(Identifier, "Business Identifier for the payment noctice."),
  status: one(oneOf("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance."),
  request: one(Reference, "Request reference."),
  response: one(Reference, "Response reference."),
  created: one(dateTime, "Creation date."),
  provider: one(Reference, "Responsible practitioner. Refers to: Practitioner, PractitionerRole, Organization."),
  payment: one(Reference, "Payment reference. Refers to: PaymentReconciliation."),
  paymentDate: one(date, "Payment or clearing date."),
  payee: one(Reference, "Party being paid. Refers to: Practitioner, PractitionerRole, Organization."),
  recipient: one(Reference, "Party being notified. Refers to: Organization."),
  amount: one(Money, "Monetary amount of the payment."),
  paymentStatus: one(CodeableConcept, "Issued or cleared Status of the payment."),
}), { required: ["status", "created", "payment", "recipient", "amount"] });

