// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, decimal, many, markdown, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Money, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Participant in creation of this Invoice. */
export interface InvoiceParticipant extends BackboneElement {
  /** Type of involvement in creation of this Invoice. */
  role?: CodeableConcept;
  /** Individual who was involved. Refers to: Practitioner, Organization, Patient, PractitionerRole, Device, RelatedPerson. */
  actor: Reference;
}
/** Participant in creation of this Invoice. */
export const InvoiceParticipant: FhirSchema<InvoiceParticipant> = backbone(
  'InvoiceParticipant',
  'Participant in creation of this Invoice.',
  () => ({
    role: one(CodeableConcept, 'Type of involvement in creation of this Invoice.'),
    actor: one(
      Reference,
      'Individual who was involved. Refers to: Practitioner, Organization, Patient, PractitionerRole, Device, RelatedPerson.'
    ),
  }),
  { required: ['actor'] }
);

/** Components of total line item price. */
export interface InvoiceLineItemPriceComponent extends BackboneElement {
  /** This code identifies the type of the component. */
  type: 'base' | 'surcharge' | 'deduction' | 'discount' | 'tax' | 'informational';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Code identifying the specific component. */
  code?: CodeableConcept;
  /** Factor used for calculating this component. */
  factor?: number;
  /** The id and the extensions of factor. */
  _factor?: Element;
  /** Monetary amount associated with this component. */
  amount?: Money;
}
/** Components of total line item price. */
export const InvoiceLineItemPriceComponent: FhirSchema<InvoiceLineItemPriceComponent> = backbone(
  'InvoiceLineItemPriceComponent',
  'Components of total line item price.',
  () => ({
    type: one(
      oneOf('base', 'surcharge', 'deduction', 'discount', 'tax', 'informational'),
      'This code identifies the type of the component.'
    ),
    code: one(CodeableConcept, 'Code identifying the specific component.'),
    factor: one(decimal, 'Factor used for calculating this component.'),
    amount: one(Money, 'Monetary amount associated with this component.'),
  }),
  { required: ['type'] }
);

/** Line items of this Invoice. */
export interface InvoiceLineItem extends BackboneElement {
  /** Sequence number of line item. */
  sequence?: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Reference to ChargeItem containing details of this line item or an inline billing code. Refers to: ChargeItem. */
  chargeItemReference?: Reference;
  /** Reference to ChargeItem containing details of this line item or an inline billing code. Refers to: ChargeItem. */
  chargeItemCodeableConcept?: CodeableConcept;
  /** Components of total line item price. */
  priceComponent?: InvoiceLineItemPriceComponent[];
}
/** Line items of this Invoice. */
export const InvoiceLineItem: FhirSchema<InvoiceLineItem> = backbone(
  'InvoiceLineItem',
  'Line items of this Invoice.',
  () => ({
    sequence: one(positiveInt, 'Sequence number of line item.'),
    chargeItemReference: one(
      Reference,
      'Reference to ChargeItem containing details of this line item or an inline billing code. Refers to: ChargeItem.'
    ),
    chargeItemCodeableConcept: one(
      CodeableConcept,
      'Reference to ChargeItem containing details of this line item or an inline billing code. Refers to: ChargeItem.'
    ),
    priceComponent: many(InvoiceLineItemPriceComponent, 'Components of total line item price.'),
  }),
  { requiredChoices: { 'chargeItem[x]': ['chargeItemReference', 'chargeItemCodeableConcept'] } }
);

/** Invoice containing collected ChargeItems from an Account with calculated individual and total price for Billing purpose. */
export interface Invoice extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Invoice';
  /** Business Identifier for item. */
  identifier?: Identifier[];
  /** The current state of the Invoice. */
  status: 'draft' | 'issued' | 'balanced' | 'cancelled' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason for cancellation of this Invoice. */
  cancelledReason?: string;
  /** The id and the extensions of cancelledReason. */
  _cancelledReason?: Element;
  /** Type of Invoice. */
  type?: CodeableConcept;
  /** Recipient(s) of goods and services. Refers to: Patient, Group. */
  subject?: Reference;
  /** Recipient of this invoice. Refers to: Organization, Patient, RelatedPerson. */
  recipient?: Reference;
  /** Invoice date / posting date. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Participant in creation of this Invoice. */
  participant?: InvoiceParticipant[];
  /** Issuing Organization of Invoice. Refers to: Organization. */
  issuer?: Reference;
  /** Account that is being balanced. Refers to: Account. */
  account?: Reference;
  /** Line items of this Invoice. */
  lineItem?: InvoiceLineItem[];
  /** Components of Invoice total. */
  totalPriceComponent?: InvoiceLineItemPriceComponent[];
  /** Net total of this Invoice. */
  totalNet?: Money;
  /** Gross total of this Invoice. */
  totalGross?: Money;
  /** Payment details. */
  paymentTerms?: string;
  /** The id and the extensions of paymentTerms. */
  _paymentTerms?: Element;
  /** Comments made about the invoice. */
  note?: Annotation[];
}
/** Invoice containing collected ChargeItems from an Account with calculated individual and total price for Billing purpose. */
export const Invoice: FhirSchema<Invoice> = domainResource(
  'Invoice',
  'Invoice containing collected ChargeItems from an Account with calculated individual and total price for Billing purpose.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for item.'),
    status: one(
      oneOf('draft', 'issued', 'balanced', 'cancelled', 'entered-in-error'),
      'The current state of the Invoice.'
    ),
    cancelledReason: one(string, 'Reason for cancellation of this Invoice.'),
    type: one(CodeableConcept, 'Type of Invoice.'),
    subject: one(Reference, 'Recipient(s) of goods and services. Refers to: Patient, Group.'),
    recipient: one(Reference, 'Recipient of this invoice. Refers to: Organization, Patient, RelatedPerson.'),
    date: one(dateTime, 'Invoice date / posting date.'),
    participant: many(InvoiceParticipant, 'Participant in creation of this Invoice.'),
    issuer: one(Reference, 'Issuing Organization of Invoice. Refers to: Organization.'),
    account: one(Reference, 'Account that is being balanced. Refers to: Account.'),
    lineItem: many(InvoiceLineItem, 'Line items of this Invoice.'),
    totalPriceComponent: many(InvoiceLineItemPriceComponent, 'Components of Invoice total.'),
    totalNet: one(Money, 'Net total of this Invoice.'),
    totalGross: one(Money, 'Gross total of this Invoice.'),
    paymentTerms: one(markdown, 'Payment details.'),
    note: many(Annotation, 'Comments made about the invoice.'),
  }),
  { required: ['status'] }
);
