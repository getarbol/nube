// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, ContactPoint, Identifier, Period, Reference } from './datatypes';

/** Defines an affiliation/assotiation/relationship between 2 distinct oganizations, that is not a part-of relationship/sub-division relationship. */
export interface OrganizationAffiliation extends DomainResource {
  /** Which resource it is. */
  resourceType: 'OrganizationAffiliation';
  /** Business identifiers that are specific to this role. */
  identifier?: Identifier[];
  /** Whether this organization affiliation record is in active use. */
  active?: boolean;
  /** The id and the extensions of active. */
  _active?: Element;
  /** The period during which the participatingOrganization is affiliated with the primary organization. */
  period?: Period;
  /** Organization where the role is available. Refers to: Organization. */
  organization?: Reference;
  /** Organization that provides/performs the role (e.g. providing services or is a member of). Refers to: Organization. */
  participatingOrganization?: Reference;
  /** Health insurance provider network in which the participatingOrganization provides the role's services (if defined) at the indicated locations (if defined). Refers to: Organization. */
  network?: Reference[];
  /** Definition of the role the participatingOrganization plays. */
  code?: CodeableConcept[];
  /** Specific specialty of the participatingOrganization in the context of the role. */
  specialty?: CodeableConcept[];
  /** The location(s) at which the role occurs. Refers to: Location. */
  location?: Reference[];
  /** Healthcare services provided through the role. Refers to: HealthcareService. */
  healthcareService?: Reference[];
  /** Contact details at the participatingOrganization relevant to this Affiliation. */
  telecom?: ContactPoint[];
  /** Technical endpoints providing access to services operated for this role. Refers to: Endpoint. */
  endpoint?: Reference[];
}
/** Defines an affiliation/assotiation/relationship between 2 distinct oganizations, that is not a part-of relationship/sub-division relationship. */
export const OrganizationAffiliation: FhirSchema<OrganizationAffiliation> = domainResource(
  'OrganizationAffiliation',
  'Defines an affiliation/assotiation/relationship between 2 distinct oganizations, that is not a part-of relationship/sub-division relationship.',
  () => ({
    identifier: many(Identifier, 'Business identifiers that are specific to this role.'),
    active: one(boolean, 'Whether this organization affiliation record is in active use.'),
    period: one(
      Period,
      'The period during which the participatingOrganization is affiliated with the primary organization.'
    ),
    organization: one(Reference, 'Organization where the role is available. Refers to: Organization.'),
    participatingOrganization: one(
      Reference,
      'Organization that provides/performs the role (e.g. providing services or is a member of). Refers to: Organization.'
    ),
    network: many(
      Reference,
      "Health insurance provider network in which the participatingOrganization provides the role's services (if defined) at the indicated locations (if defined). Refers to: Organization."
    ),
    code: many(CodeableConcept, 'Definition of the role the participatingOrganization plays.'),
    specialty: many(
      CodeableConcept,
      'Specific specialty of the participatingOrganization in the context of the role.'
    ),
    location: many(Reference, 'The location(s) at which the role occurs. Refers to: Location.'),
    healthcareService: many(
      Reference,
      'Healthcare services provided through the role. Refers to: HealthcareService.'
    ),
    telecom: many(
      ContactPoint,
      'Contact details at the participatingOrganization relevant to this Affiliation.'
    ),
    endpoint: many(
      Reference,
      'Technical endpoints providing access to services operated for this role. Refers to: Endpoint.'
    ),
  })
);
