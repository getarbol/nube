// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, decimal, many, markdown, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Money, Reference } from './datatypes';

/** Participant in creation of this Invoice. */
export type InvoiceParticipant = R4.InvoiceParticipant;
export const InvoiceParticipant: FhirSchema<InvoiceParticipant> = backbone("InvoiceParticipant", "Participant in creation of this Invoice.", () => ({
  role: one(CodeableConcept, "Type of involvement in creation of this Invoice."),
  actor: one(Reference, "Individual who was involved. Refers to: Practitioner, Organization, Patient, PractitionerRole, Device, RelatedPerson."),
}), { required: ["actor"] });

/** Components of total line item price. */
export type InvoiceLineItemPriceComponent = R4.InvoiceLineItemPriceComponent;
export const InvoiceLineItemPriceComponent: FhirSchema<InvoiceLineItemPriceComponent> = backbone("InvoiceLineItemPriceComponent", "Components of total line item price.", () => ({
  type: one(oneOf("base", "surcharge", "deduction", "discount", "tax", "informational"), "This code identifies the type of the component."),
  code: one(CodeableConcept, "Code identifying the specific component."),
  factor: one(decimal, "Factor used for calculating this component."),
  amount: one(Money, "Monetary amount associated with this component."),
}), { required: ["type"] });

/** Line items of this Invoice. */
export type InvoiceLineItem = R4.InvoiceLineItem;
export const InvoiceLineItem: FhirSchema<InvoiceLineItem> = backbone("InvoiceLineItem", "Line items of this Invoice.", () => ({
  sequence: one(positiveInt, "Sequence number of line item."),
  chargeItemReference: one(Reference, "Reference to ChargeItem containing details of this line item or an inline billing code. Refers to: ChargeItem."),
  chargeItemCodeableConcept: one(CodeableConcept, "Reference to ChargeItem containing details of this line item or an inline billing code. Refers to: ChargeItem."),
  priceComponent: many(InvoiceLineItemPriceComponent, "Components of total line item price."),
}), { requiredChoices: { "chargeItem[x]": ["chargeItemReference", "chargeItemCodeableConcept"] } });

/** Invoice containing collected ChargeItems from an Account with calculated individual and total price for Billing purpose. */
export type Invoice = R4.Invoice;
export const Invoice: FhirSchema<Invoice> = domainResource("Invoice", "Invoice containing collected ChargeItems from an Account with calculated individual and total price for Billing purpose.", () => ({
  identifier: many(Identifier, "Business Identifier for item."),
  status: one(oneOf("draft", "issued", "balanced", "cancelled", "entered-in-error"), "The current state of the Invoice."),
  cancelledReason: one(string, "Reason for cancellation of this Invoice."),
  type: one(CodeableConcept, "Type of Invoice."),
  subject: one(Reference, "Recipient(s) of goods and services. Refers to: Patient, Group."),
  recipient: one(Reference, "Recipient of this invoice. Refers to: Organization, Patient, RelatedPerson."),
  date: one(dateTime, "Invoice date / posting date."),
  participant: many(InvoiceParticipant, "Participant in creation of this Invoice."),
  issuer: one(Reference, "Issuing Organization of Invoice. Refers to: Organization."),
  account: one(Reference, "Account that is being balanced. Refers to: Account."),
  lineItem: many(InvoiceLineItem, "Line items of this Invoice."),
  totalPriceComponent: many(InvoiceLineItemPriceComponent, "Components of Invoice total."),
  totalNet: one(Money, "Net total of this Invoice."),
  totalGross: one(Money, "Gross total of this Invoice."),
  paymentTerms: one(markdown, "Payment details."),
  note: many(Annotation, "Comments made about the invoice."),
}), { required: ["status"] });

