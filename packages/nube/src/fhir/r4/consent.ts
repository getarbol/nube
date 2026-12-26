// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, itself, many, one, oneOf, uri } from '../fields';
import { domainResource } from '../resource';
import { Attachment, CodeableConcept, Coding, Identifier, Period, Reference } from './datatypes';

/** Policies covered by this consent. */
export type ConsentPolicy = R4.ConsentPolicy;
export const ConsentPolicy: FhirSchema<ConsentPolicy> = backbone("ConsentPolicy", "Policies covered by this consent.", () => ({
  authority: one(uri, "Enforcement source for policy."),
  uri: one(uri, "Specific policy covered by this consent."),
}));

/** Consent Verified by patient or family. */
export type ConsentVerification = R4.ConsentVerification;
export const ConsentVerification: FhirSchema<ConsentVerification> = backbone("ConsentVerification", "Consent Verified by patient or family.", () => ({
  verified: one(boolean, "Has been verified."),
  verifiedWith: one(Reference, "Person who verified. Refers to: Patient, RelatedPerson."),
  verificationDate: one(dateTime, "When consent verified."),
}), { required: ["verified"] });

/** Who or what is controlled by this rule. */
export type ConsentProvisionActor = R4.ConsentProvisionActor;
export const ConsentProvisionActor: FhirSchema<ConsentProvisionActor> = backbone("ConsentProvisionActor", "Who or what is controlled by this rule.", () => ({
  role: one(CodeableConcept, "How the actor is involved."),
  reference: one(Reference, "Resource for the actor (or group, by role). Refers to: Device, Group, CareTeam, Organization, Patient, Practitioner, RelatedPerson, PractitionerRole."),
}), { required: ["role", "reference"] });

/** Data controlled by this rule. */
export type ConsentProvisionData = R4.ConsentProvisionData;
export const ConsentProvisionData: FhirSchema<ConsentProvisionData> = backbone("ConsentProvisionData", "Data controlled by this rule.", () => ({
  meaning: one(oneOf("instance", "related", "dependents", "authoredby"), "How the resource reference is interpreted when testing consent restrictions."),
  reference: one(Reference, "The actual data reference."),
}), { required: ["meaning", "reference"] });

/** Constraints to the base Consent.policyRule. */
export type ConsentProvision = R4.ConsentProvision;
export const ConsentProvision: FhirSchema<ConsentProvision> = backbone("ConsentProvision", "Constraints to the base Consent.policyRule.", () => ({
  type: one(oneOf("deny", "permit"), "Action to take - permit or deny - when the rule conditions are met."),
  period: one(Period, "Timeframe for this rule."),
  actor: many(ConsentProvisionActor, "Who or what is controlled by this rule."),
  action: many(CodeableConcept, "Actions controlled by this rule."),
  securityLabel: many(Coding, "Security Labels that define affected resources."),
  purpose: many(Coding, "Context of activities covered by this rule."),
  class: many(Coding, "e.g. Resource Type, Profile, CDA, etc."),
  code: many(CodeableConcept, "e.g. LOINC or SNOMED CT code, etc. in the content."),
  dataPeriod: one(Period, "Timeframe for data controlled by this rule."),
  data: many(ConsentProvisionData, "Data controlled by this rule."),
  provision: many(itself("ConsentProvision"), "Nested Exception Rules."),
}));

/** A record of a healthcare consumer’s choices, which permits or denies identified recipient(s) or recipient role(s) to perform one or more actions within a given policy context, for specific purposes and periods of time. */
export type Consent = R4.Consent;
export const Consent: FhirSchema<Consent> = domainResource("Consent", "A record of a healthcare consumer’s choices, which permits or denies identified recipient(s) or recipient role(s) to perform one or more actions within a given policy context, for specific purposes and periods of time.", () => ({
  identifier: many(Identifier, "Identifier for this record (external references)."),
  status: one(oneOf("draft", "proposed", "active", "rejected", "inactive", "entered-in-error"), "Indicates the current state of this consent."),
  scope: one(CodeableConcept, "Which of the four areas this resource covers (extensible)."),
  category: many(CodeableConcept, "Classification of the consent statement - for indexing/retrieval."),
  patient: one(Reference, "Who the consent applies to. Refers to: Patient."),
  dateTime: one(dateTime, "When this Consent was created or indexed."),
  performer: many(Reference, "Who is agreeing to the policy and rules. Refers to: Organization, Patient, Practitioner, RelatedPerson, PractitionerRole."),
  organization: many(Reference, "Custodian of the consent. Refers to: Organization."),
  sourceAttachment: one(Attachment, "Source from which this consent is taken. Refers to: Consent, DocumentReference, Contract, QuestionnaireResponse."),
  sourceReference: one(Reference, "Source from which this consent is taken. Refers to: Consent, DocumentReference, Contract, QuestionnaireResponse."),
  policy: many(ConsentPolicy, "Policies covered by this consent."),
  policyRule: one(CodeableConcept, "Regulation that this consents to."),
  verification: many(ConsentVerification, "Consent Verified by patient or family."),
  provision: one(ConsentProvision, "Constraints to the base Consent.policyRule."),
}), { required: ["status", "scope", "category"], choices: { "source[x]": ["sourceAttachment", "sourceReference"] } });

