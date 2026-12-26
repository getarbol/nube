// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { code, many, one, oneOf, string, url } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Coding, ContactPoint, Identifier, Period, Reference } from './datatypes';

/** The technical details of an endpoint that can be used for electronic services, such as for web services providing XDS.b or a REST endpoint for another FHIR server. */
export interface Endpoint extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Endpoint';
  /** Identifies this endpoint across multiple systems. */
  identifier?: Identifier[];
  /** active | suspended | error | off | test. */
  status: 'active' | 'suspended' | 'error' | 'off' | 'entered-in-error' | 'test';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Protocol/Profile/Standard to be used with this endpoint connection. */
  connectionType: Coding;
  /** A name that this endpoint can be identified by. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Organization that manages this endpoint (might not be the organization that exposes the endpoint). Refers to: Organization. */
  managingOrganization?: Reference;
  /** Contact details for source (e.g. troubleshooting). */
  contact?: ContactPoint[];
  /** Interval the endpoint is expected to be operational. */
  period?: Period;
  /** The type of content that may be used at this endpoint (e.g. XDS Discharge summaries). */
  payloadType: CodeableConcept[];
  /** Mimetype to send. */
  payloadMimeType?: string[];
  /** The id and the extensions of payloadMimeType. */
  _payloadMimeType?: (Element | null)[];
  /** The technical base address for connecting to this endpoint. */
  address: string;
  /** The id and the extensions of address. */
  _address?: Element;
  /** Usage depends on the channel type. */
  header?: string[];
  /** The id and the extensions of header. */
  _header?: (Element | null)[];
}
/** The technical details of an endpoint that can be used for electronic services, such as for web services providing XDS.b or a REST endpoint for another FHIR server. */
export const Endpoint: FhirSchema<Endpoint> = domainResource(
  'Endpoint',
  'The technical details of an endpoint that can be used for electronic services, such as for web services providing XDS.b or a REST endpoint for another FHIR server.',
  () => ({
    identifier: many(Identifier, 'Identifies this endpoint across multiple systems.'),
    status: one(
      oneOf('active', 'suspended', 'error', 'off', 'entered-in-error', 'test'),
      'active | suspended | error | off | test.'
    ),
    connectionType: one(Coding, 'Protocol/Profile/Standard to be used with this endpoint connection.'),
    name: one(string, 'A name that this endpoint can be identified by.'),
    managingOrganization: one(
      Reference,
      'Organization that manages this endpoint (might not be the organization that exposes the endpoint). Refers to: Organization.'
    ),
    contact: many(ContactPoint, 'Contact details for source (e.g. troubleshooting).'),
    period: one(Period, 'Interval the endpoint is expected to be operational.'),
    payloadType: many(
      CodeableConcept,
      'The type of content that may be used at this endpoint (e.g. XDS Discharge summaries).'
    ),
    payloadMimeType: many(code, 'Mimetype to send.'),
    address: one(url, 'The technical base address for connecting to this endpoint.'),
    header: many(string, 'Usage depends on the channel type.'),
  }),
  { required: ['status', 'connectionType', 'payloadType', 'address'] }
);
