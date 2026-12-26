// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { code, many, one, oneOf, string, url } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Coding, ContactPoint, Identifier, Period, Reference } from './datatypes';

/** The technical details of an endpoint that can be used for electronic services, such as for web services providing XDS.b or a REST endpoint for another FHIR server. */
export type Endpoint = R4.Endpoint;
export const Endpoint: FhirSchema<Endpoint> = domainResource("Endpoint", "The technical details of an endpoint that can be used for electronic services, such as for web services providing XDS.b or a REST endpoint for another FHIR server.", () => ({
  identifier: many(Identifier, "Identifies this endpoint across multiple systems."),
  status: one(oneOf("active", "suspended", "error", "off", "entered-in-error", "test"), "active | suspended | error | off | test."),
  connectionType: one(Coding, "Protocol/Profile/Standard to be used with this endpoint connection."),
  name: one(string, "A name that this endpoint can be identified by."),
  managingOrganization: one(Reference, "Organization that manages this endpoint (might not be the organization that exposes the endpoint). Refers to: Organization."),
  contact: many(ContactPoint, "Contact details for source (e.g. troubleshooting)."),
  period: one(Period, "Interval the endpoint is expected to be operational."),
  payloadType: many(CodeableConcept, "The type of content that may be used at this endpoint (e.g. XDS Discharge summaries)."),
  payloadMimeType: many(code, "Mimetype to send."),
  address: one(url, "The technical base address for connecting to this endpoint."),
  header: many(string, "Usage depends on the channel type."),
}), { required: ["status", "connectionType", "payloadType", "address"] });

