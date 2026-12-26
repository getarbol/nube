// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { date, dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Money, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Settlement particulars. */
export interface PaymentReconciliationDetail extends BackboneElement {
  /** Business identifier of the payment detail. */
  identifier?: Identifier;
  /** Business identifier of the prior payment detail. */
  predecessor?: Identifier;
  /** Category of payment. */
  type: CodeableConcept;
  /** Request giving rise to the payment. */
  request?: Reference;
  /** Submitter of the request. Refers to: Practitioner, PractitionerRole, Organization. */
  submitter?: Reference;
  /** Response committing to a payment. */
  response?: Reference;
  /** Date of commitment to pay. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Contact for the response. Refers to: PractitionerRole. */
  responsible?: Reference;
  /** Recipient of the payment. Refers to: Practitioner, PractitionerRole, Organization. */
  payee?: Reference;
  /** Amount allocated to this payable. */
  amount?: Money;
}
/** Settlement particulars. */
export const PaymentReconciliationDetail: FhirSchema<PaymentReconciliationDetail> = backbone(
  'PaymentReconciliationDetail',
  'Settlement particulars.',
  () => ({
    identifier: one(Identifier, 'Business identifier of the payment detail.'),
    predecessor: one(Identifier, 'Business identifier of the prior payment detail.'),
    type: one(CodeableConcept, 'Category of payment.'),
    request: one(Reference, 'Request giving rise to the payment.'),
    submitter: one(
      Reference,
      'Submitter of the request. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    response: one(Reference, 'Response committing to a payment.'),
    date: one(date, 'Date of commitment to pay.'),
    responsible: one(Reference, 'Contact for the response. Refers to: PractitionerRole.'),
    payee: one(
      Reference,
      'Recipient of the payment. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    amount: one(Money, 'Amount allocated to this payable.'),
  }),
  { required: ['type'] }
);

/** Note concerning processing. */
export interface PaymentReconciliationProcessNote extends BackboneElement {
  /** The business purpose of the note text. */
  type?: 'display' | 'print' | 'printoper';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Note explanatory text. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
}
/** Note concerning processing. */
export const PaymentReconciliationProcessNote: FhirSchema<PaymentReconciliationProcessNote> = backbone(
  'PaymentReconciliationProcessNote',
  'Note concerning processing.',
  () => ({
    type: one(oneOf('display', 'print', 'printoper'), 'The business purpose of the note text.'),
    text: one(string, 'Note explanatory text.'),
  })
);

/** This resource provides the details including amount of a payment and allocates the payment items being paid. */
export interface PaymentReconciliation extends DomainResource {
  /** Which resource it is. */
  resourceType: 'PaymentReconciliation';
  /** Business Identifier for a payment reconciliation. */
  identifier?: Identifier[];
  /** The status of the resource instance. */
  status: 'active' | 'cancelled' | 'draft' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Period covered. */
  period?: Period;
  /** Creation date. */
  created: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Party generating payment. Refers to: Organization. */
  paymentIssuer?: Reference;
  /** Reference to requesting resource. Refers to: Task. */
  request?: Reference;
  /** Responsible practitioner. Refers to: Practitioner, PractitionerRole, Organization. */
  requestor?: Reference;
  /** The outcome of a request for a reconciliation. */
  outcome?: 'queued' | 'complete' | 'error' | 'partial';
  /** The id and the extensions of outcome. */
  _outcome?: Element;
  /** Disposition message. */
  disposition?: string;
  /** The id and the extensions of disposition. */
  _disposition?: Element;
  /** When payment issued. */
  paymentDate: string;
  /** The id and the extensions of paymentDate. */
  _paymentDate?: Element;
  /** Total amount of Payment. */
  paymentAmount: Money;
  /** Business identifier for the payment. */
  paymentIdentifier?: Identifier;
  /** Settlement particulars. */
  detail?: PaymentReconciliationDetail[];
  /** Printed form identifier. */
  formCode?: CodeableConcept;
  /** Note concerning processing. */
  processNote?: PaymentReconciliationProcessNote[];
}
/** This resource provides the details including amount of a payment and allocates the payment items being paid. */
export const PaymentReconciliation: FhirSchema<PaymentReconciliation> = domainResource(
  'PaymentReconciliation',
  'This resource provides the details including amount of a payment and allocates the payment items being paid.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for a payment reconciliation.'),
    status: one(
      oneOf('active', 'cancelled', 'draft', 'entered-in-error'),
      'The status of the resource instance.'
    ),
    period: one(Period, 'Period covered.'),
    created: one(dateTime, 'Creation date.'),
    paymentIssuer: one(Reference, 'Party generating payment. Refers to: Organization.'),
    request: one(Reference, 'Reference to requesting resource. Refers to: Task.'),
    requestor: one(
      Reference,
      'Responsible practitioner. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    outcome: one(
      oneOf('queued', 'complete', 'error', 'partial'),
      'The outcome of a request for a reconciliation.'
    ),
    disposition: one(string, 'Disposition message.'),
    paymentDate: one(date, 'When payment issued.'),
    paymentAmount: one(Money, 'Total amount of Payment.'),
    paymentIdentifier: one(Identifier, 'Business identifier for the payment.'),
    detail: many(PaymentReconciliationDetail, 'Settlement particulars.'),
    formCode: one(CodeableConcept, 'Printed form identifier.'),
    processNote: many(PaymentReconciliationProcessNote, 'Note concerning processing.'),
  }),
  { required: ['status', 'created', 'paymentDate', 'paymentAmount'] }
);
