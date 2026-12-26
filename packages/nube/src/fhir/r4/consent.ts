// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, itself, many, one, oneOf, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Attachment, CodeableConcept, Coding, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Policies covered by this consent. */
export interface ConsentPolicy extends BackboneElement {
  /** Enforcement source for policy. */
  authority?: string;
  /** The id and the extensions of authority. */
  _authority?: Element;
  /** Specific policy covered by this consent. */
  uri?: string;
  /** The id and the extensions of uri. */
  _uri?: Element;
}
/** Policies covered by this consent. */
export const ConsentPolicy: FhirSchema<ConsentPolicy> = backbone(
  'ConsentPolicy',
  'Policies covered by this consent.',
  () => ({
    authority: one(uri, 'Enforcement source for policy.'),
    uri: one(uri, 'Specific policy covered by this consent.'),
  })
);

/** Consent Verified by patient or family. */
export interface ConsentVerification extends BackboneElement {
  /** Has been verified. */
  verified: boolean;
  /** The id and the extensions of verified. */
  _verified?: Element;
  /** Person who verified. Refers to: Patient, RelatedPerson. */
  verifiedWith?: Reference;
  /** When consent verified. */
  verificationDate?: string;
  /** The id and the extensions of verificationDate. */
  _verificationDate?: Element;
}
/** Consent Verified by patient or family. */
export const ConsentVerification: FhirSchema<ConsentVerification> = backbone(
  'ConsentVerification',
  'Consent Verified by patient or family.',
  () => ({
    verified: one(boolean, 'Has been verified.'),
    verifiedWith: one(Reference, 'Person who verified. Refers to: Patient, RelatedPerson.'),
    verificationDate: one(dateTime, 'When consent verified.'),
  }),
  { required: ['verified'] }
);

/** Who or what is controlled by this rule. */
export interface ConsentProvisionActor extends BackboneElement {
  /** How the actor is involved. */
  role: CodeableConcept;
  /** Resource for the actor (or group, by role). Refers to: Device, Group, CareTeam, Organization, Patient, Practitioner, RelatedPerson, PractitionerRole. */
  reference: Reference;
}
/** Who or what is controlled by this rule. */
export const ConsentProvisionActor: FhirSchema<ConsentProvisionActor> = backbone(
  'ConsentProvisionActor',
  'Who or what is controlled by this rule.',
  () => ({
    role: one(CodeableConcept, 'How the actor is involved.'),
    reference: one(
      Reference,
      'Resource for the actor (or group, by role). Refers to: Device, Group, CareTeam, Organization, Patient, Practitioner, RelatedPerson, PractitionerRole.'
    ),
  }),
  { required: ['role', 'reference'] }
);

/** Data controlled by this rule. */
export interface ConsentProvisionData extends BackboneElement {
  /** How the resource reference is interpreted when testing consent restrictions. */
  meaning: 'instance' | 'related' | 'dependents' | 'authoredby';
  /** The id and the extensions of meaning. */
  _meaning?: Element;
  /** The actual data reference. */
  reference: Reference;
}
/** Data controlled by this rule. */
export const ConsentProvisionData: FhirSchema<ConsentProvisionData> = backbone(
  'ConsentProvisionData',
  'Data controlled by this rule.',
  () => ({
    meaning: one(
      oneOf('instance', 'related', 'dependents', 'authoredby'),
      'How the resource reference is interpreted when testing consent restrictions.'
    ),
    reference: one(Reference, 'The actual data reference.'),
  }),
  { required: ['meaning', 'reference'] }
);

/** Constraints to the base Consent.policyRule. */
export interface ConsentProvision extends BackboneElement {
  /** Action to take - permit or deny - when the rule conditions are met. */
  type?: 'deny' | 'permit';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Timeframe for this rule. */
  period?: Period;
  /** Who or what is controlled by this rule. */
  actor?: ConsentProvisionActor[];
  /** Actions controlled by this rule. */
  action?: CodeableConcept[];
  /** Security Labels that define affected resources. */
  securityLabel?: Coding[];
  /** Context of activities covered by this rule. */
  purpose?: Coding[];
  /** e.g. Resource Type, Profile, CDA, etc. */
  class?: Coding[];
  /** e.g. LOINC or SNOMED CT code, etc. in the content. */
  code?: CodeableConcept[];
  /** Timeframe for data controlled by this rule. */
  dataPeriod?: Period;
  /** Data controlled by this rule. */
  data?: ConsentProvisionData[];
  /** Nested Exception Rules. */
  provision?: ConsentProvision[];
}
/** Constraints to the base Consent.policyRule. */
export const ConsentProvision: FhirSchema<ConsentProvision> = backbone(
  'ConsentProvision',
  'Constraints to the base Consent.policyRule.',
  () => ({
    type: one(oneOf('deny', 'permit'), 'Action to take - permit or deny - when the rule conditions are met.'),
    period: one(Period, 'Timeframe for this rule.'),
    actor: many(ConsentProvisionActor, 'Who or what is controlled by this rule.'),
    action: many(CodeableConcept, 'Actions controlled by this rule.'),
    securityLabel: many(Coding, 'Security Labels that define affected resources.'),
    purpose: many(Coding, 'Context of activities covered by this rule.'),
    class: many(Coding, 'e.g. Resource Type, Profile, CDA, etc.'),
    code: many(CodeableConcept, 'e.g. LOINC or SNOMED CT code, etc. in the content.'),
    dataPeriod: one(Period, 'Timeframe for data controlled by this rule.'),
    data: many(ConsentProvisionData, 'Data controlled by this rule.'),
    provision: many(itself('ConsentProvision'), 'Nested Exception Rules.'),
  })
);

/** A record of a healthcare consumer’s choices, which permits or denies identified recipient(s) or recipient role(s) to perform one or more actions within a given policy context, for specific purposes and periods of time. */
export interface Consent extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Consent';
  /** Identifier for this record (external references). */
  identifier?: Identifier[];
  /** Indicates the current state of this consent. */
  status: 'draft' | 'proposed' | 'active' | 'rejected' | 'inactive' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Which of the four areas this resource covers (extensible). */
  scope: CodeableConcept;
  /** Classification of the consent statement - for indexing/retrieval. */
  category: CodeableConcept[];
  /** Who the consent applies to. Refers to: Patient. */
  patient?: Reference;
  /** When this Consent was created or indexed. */
  dateTime?: string;
  /** The id and the extensions of dateTime. */
  _dateTime?: Element;
  /** Who is agreeing to the policy and rules. Refers to: Organization, Patient, Practitioner, RelatedPerson, PractitionerRole. */
  performer?: Reference[];
  /** Custodian of the consent. Refers to: Organization. */
  organization?: Reference[];
  /** Source from which this consent is taken. Refers to: Consent, DocumentReference, Contract, QuestionnaireResponse. */
  sourceAttachment?: Attachment;
  /** Source from which this consent is taken. Refers to: Consent, DocumentReference, Contract, QuestionnaireResponse. */
  sourceReference?: Reference;
  /** Policies covered by this consent. */
  policy?: ConsentPolicy[];
  /** Regulation that this consents to. */
  policyRule?: CodeableConcept;
  /** Consent Verified by patient or family. */
  verification?: ConsentVerification[];
  /** Constraints to the base Consent.policyRule. */
  provision?: ConsentProvision;
}
/** A record of a healthcare consumer’s choices, which permits or denies identified recipient(s) or recipient role(s) to perform one or more actions within a given policy context, for specific purposes and periods of time. */
export const Consent: FhirSchema<Consent> = domainResource(
  'Consent',
  'A record of a healthcare consumer’s choices, which permits or denies identified recipient(s) or recipient role(s) to perform one or more actions within a given policy context, for specific purposes and periods of time.',
  () => ({
    identifier: many(Identifier, 'Identifier for this record (external references).'),
    status: one(
      oneOf('draft', 'proposed', 'active', 'rejected', 'inactive', 'entered-in-error'),
      'Indicates the current state of this consent.'
    ),
    scope: one(CodeableConcept, 'Which of the four areas this resource covers (extensible).'),
    category: many(CodeableConcept, 'Classification of the consent statement - for indexing/retrieval.'),
    patient: one(Reference, 'Who the consent applies to. Refers to: Patient.'),
    dateTime: one(dateTime, 'When this Consent was created or indexed.'),
    performer: many(
      Reference,
      'Who is agreeing to the policy and rules. Refers to: Organization, Patient, Practitioner, RelatedPerson, PractitionerRole.'
    ),
    organization: many(Reference, 'Custodian of the consent. Refers to: Organization.'),
    sourceAttachment: one(
      Attachment,
      'Source from which this consent is taken. Refers to: Consent, DocumentReference, Contract, QuestionnaireResponse.'
    ),
    sourceReference: one(
      Reference,
      'Source from which this consent is taken. Refers to: Consent, DocumentReference, Contract, QuestionnaireResponse.'
    ),
    policy: many(ConsentPolicy, 'Policies covered by this consent.'),
    policyRule: one(CodeableConcept, 'Regulation that this consents to.'),
    verification: many(ConsentVerification, 'Consent Verified by patient or family.'),
    provision: one(ConsentProvision, 'Constraints to the base Consent.policyRule.'),
  }),
  {
    required: ['status', 'scope', 'category'],
    choices: { 'source[x]': ['sourceAttachment', 'sourceReference'] },
  }
);
