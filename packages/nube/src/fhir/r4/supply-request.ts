// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, choice, dateTime, listedCode, many, one, required } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Quantity, Range, Reference, Timing } from './datatypes';

/** Ordered item details. */
export type SupplyRequestParameter = R4.SupplyRequestParameter;
export const SupplyRequestParameter: FhirSchema<SupplyRequestParameter> = backbone("SupplyRequestParameter", "Ordered item details.", () => ({
  code: one(CodeableConcept, "Item detail."),
  value: choice({ CodeableConcept, Quantity, Range, boolean }, "Value of detail."),
}));

/** A record of a request for a medication, substance or device used in the healthcare setting. */
export type SupplyRequest = R4.SupplyRequest;
export const SupplyRequest: FhirSchema<SupplyRequest> = domainResource("SupplyRequest", "A record of a request for a medication, substance or device used in the healthcare setting.", () => ({
  identifier: many(Identifier, "Business Identifier for SupplyRequest."),
  status: one(listedCode("draft", "active", "suspended", "cancelled", "completed", "entered-in-error", "unknown"), "Status of the supply request."),
  category: one(CodeableConcept, "The kind of supply (central, non-stock, etc.)."),
  priority: one(listedCode("routine", "urgent", "asap", "stat"), "Indicates how quickly this SupplyRequest should be addressed with respect to other requests."),
  item: required(choice({ CodeableConcept, Reference }, "Medication, Substance, or Device requested to be supplied. Refers to: Medication, Substance, Device.")),
  quantity: required(one(Quantity, "The requested amount of the item indicated.")),
  parameter: many(SupplyRequestParameter),
  occurrence: choice({ dateTime, Period, Timing }, "When the request should be fulfilled."),
  authoredOn: one(dateTime, "When the request was made."),
  requester: one(Reference, "Individual making the request. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device."),
  supplier: many(Reference, "Who is intended to fulfill the request. Refers to: Organization, HealthcareService."),
  reasonCode: many(CodeableConcept, "The reason why the supply item was requested."),
  reasonReference: many(Reference, "The reason why the supply item was requested. Refers to: Condition, Observation, DiagnosticReport, DocumentReference."),
  deliverFrom: one(Reference, "The origin of the supply. Refers to: Organization, Location."),
  deliverTo: one(Reference, "The destination of the supply. Refers to: Organization, Location, Patient."),
}));

