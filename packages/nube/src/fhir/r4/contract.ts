// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  date,
  dateTime,
  decimal,
  integer,
  itself,
  many,
  markdown,
  one,
  oneOf,
  string,
  time,
  unsignedInt,
  uri,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Annotation,
  Attachment,
  CodeableConcept,
  Coding,
  Identifier,
  Money,
  Period,
  Quantity,
  Reference,
  Signature,
  Timing,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Contract precursor content. */
export interface ContractContentDefinition extends BackboneElement {
  /** Content structure and use. */
  type: CodeableConcept;
  /** Detailed Content Type Definition. */
  subType?: CodeableConcept;
  /** Publisher Entity. Refers to: Practitioner, PractitionerRole, Organization. */
  publisher?: Reference;
  /** When published. */
  publicationDate?: string;
  /** The id and the extensions of publicationDate. */
  _publicationDate?: Element;
  /** amended | appended | cancelled | disputed | entered-in-error | executable | executed | negotiable | offered | policy | rejected | renewed | revoked | resolved | terminated. */
  publicationStatus:
    | 'amended'
    | 'appended'
    | 'cancelled'
    | 'disputed'
    | 'entered-in-error'
    | 'executable'
    | 'executed'
    | 'negotiable'
    | 'offered'
    | 'policy'
    | 'rejected'
    | 'renewed'
    | 'revoked'
    | 'resolved'
    | 'terminated';
  /** The id and the extensions of publicationStatus. */
  _publicationStatus?: Element;
  /** Publication Ownership. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
}
/** Contract precursor content. */
export const ContractContentDefinition: FhirSchema<ContractContentDefinition> = backbone(
  'ContractContentDefinition',
  'Contract precursor content.',
  () => ({
    type: one(CodeableConcept, 'Content structure and use.'),
    subType: one(CodeableConcept, 'Detailed Content Type Definition.'),
    publisher: one(Reference, 'Publisher Entity. Refers to: Practitioner, PractitionerRole, Organization.'),
    publicationDate: one(dateTime, 'When published.'),
    publicationStatus: one(
      oneOf(
        'amended',
        'appended',
        'cancelled',
        'disputed',
        'entered-in-error',
        'executable',
        'executed',
        'negotiable',
        'offered',
        'policy',
        'rejected',
        'renewed',
        'revoked',
        'resolved',
        'terminated'
      ),
      'amended | appended | cancelled | disputed | entered-in-error | executable | executed | negotiable | offered | policy | rejected | renewed | revoked | resolved | terminated.'
    ),
    copyright: one(markdown, 'Publication Ownership.'),
  }),
  { required: ['type', 'publicationStatus'] }
);

/** Protection for the Term. */
export interface ContractTermSecurityLabel extends BackboneElement {
  /** Link to Security Labels. */
  number?: number[];
  /** The id and the extensions of number. */
  _number?: (Element | null)[];
  /** Confidentiality Protection. */
  classification: Coding;
  /** Applicable Policy. */
  category?: Coding[];
  /** Handling Instructions. */
  control?: Coding[];
}
/** Protection for the Term. */
export const ContractTermSecurityLabel: FhirSchema<ContractTermSecurityLabel> = backbone(
  'ContractTermSecurityLabel',
  'Protection for the Term.',
  () => ({
    number: many(unsignedInt, 'Link to Security Labels.'),
    classification: one(Coding, 'Confidentiality Protection.'),
    category: many(Coding, 'Applicable Policy.'),
    control: many(Coding, 'Handling Instructions.'),
  }),
  { required: ['classification'] }
);

/** Offer Recipient. */
export interface ContractTermOfferParty extends BackboneElement {
  /** Referenced entity. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole, Device, Group, Organization. */
  reference: Reference[];
  /** Participant engagement type. */
  role: CodeableConcept;
}
/** Offer Recipient. */
export const ContractTermOfferParty: FhirSchema<ContractTermOfferParty> = backbone(
  'ContractTermOfferParty',
  'Offer Recipient.',
  () => ({
    reference: many(
      Reference,
      'Referenced entity. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole, Device, Group, Organization.'
    ),
    role: one(CodeableConcept, 'Participant engagement type.'),
  }),
  { required: ['reference', 'role'] }
);

/** Response to offer text. */
export interface ContractTermOfferAnswer extends BackboneElement {
  /** The actual answer response. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** The actual answer response. */
  valueDecimal?: number;
  /** The id and the extensions of valueDecimal. */
  _valueDecimal?: Element;
  /** The actual answer response. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** The actual answer response. */
  valueDate?: string;
  /** The id and the extensions of valueDate. */
  _valueDate?: Element;
  /** The actual answer response. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** The actual answer response. */
  valueTime?: string;
  /** The id and the extensions of valueTime. */
  _valueTime?: Element;
  /** The actual answer response. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** The actual answer response. */
  valueUri?: string;
  /** The id and the extensions of valueUri. */
  _valueUri?: Element;
  /** The actual answer response. */
  valueAttachment?: Attachment;
  /** The actual answer response. */
  valueCoding?: Coding;
  /** The actual answer response. */
  valueQuantity?: Quantity;
  /** The actual answer response. */
  valueReference?: Reference;
}
/** Response to offer text. */
export const ContractTermOfferAnswer: FhirSchema<ContractTermOfferAnswer> = backbone(
  'ContractTermOfferAnswer',
  'Response to offer text.',
  () => ({
    valueBoolean: one(boolean, 'The actual answer response.'),
    valueDecimal: one(decimal, 'The actual answer response.'),
    valueInteger: one(integer, 'The actual answer response.'),
    valueDate: one(date, 'The actual answer response.'),
    valueDateTime: one(dateTime, 'The actual answer response.'),
    valueTime: one(time, 'The actual answer response.'),
    valueString: one(string, 'The actual answer response.'),
    valueUri: one(uri, 'The actual answer response.'),
    valueAttachment: one(Attachment, 'The actual answer response.'),
    valueCoding: one(Coding, 'The actual answer response.'),
    valueQuantity: one(Quantity, 'The actual answer response.'),
    valueReference: one(Reference, 'The actual answer response.'),
  }),
  {
    requiredChoices: {
      'value[x]': [
        'valueBoolean',
        'valueDecimal',
        'valueInteger',
        'valueDate',
        'valueDateTime',
        'valueTime',
        'valueString',
        'valueUri',
        'valueAttachment',
        'valueCoding',
        'valueQuantity',
        'valueReference',
      ],
    },
  }
);

/** Context of the Contract term. */
export interface ContractTermOffer extends BackboneElement {
  /** Offer business ID. */
  identifier?: Identifier[];
  /** Offer Recipient. */
  party?: ContractTermOfferParty[];
  /** Negotiable offer asset. */
  topic?: Reference;
  /** Contract Offer Type or Form. */
  type?: CodeableConcept;
  /** Accepting party choice. */
  decision?: CodeableConcept;
  /** How decision is conveyed. */
  decisionMode?: CodeableConcept[];
  /** Response to offer text. */
  answer?: ContractTermOfferAnswer[];
  /** Human readable offer text. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
  /** Pointer to text. */
  linkId?: string[];
  /** The id and the extensions of linkId. */
  _linkId?: (Element | null)[];
  /** Offer restriction numbers. */
  securityLabelNumber?: number[];
  /** The id and the extensions of securityLabelNumber. */
  _securityLabelNumber?: (Element | null)[];
}
/** Context of the Contract term. */
export const ContractTermOffer: FhirSchema<ContractTermOffer> = backbone(
  'ContractTermOffer',
  'Context of the Contract term.',
  () => ({
    identifier: many(Identifier, 'Offer business ID.'),
    party: many(ContractTermOfferParty, 'Offer Recipient.'),
    topic: one(Reference, 'Negotiable offer asset.'),
    type: one(CodeableConcept, 'Contract Offer Type or Form.'),
    decision: one(CodeableConcept, 'Accepting party choice.'),
    decisionMode: many(CodeableConcept, 'How decision is conveyed.'),
    answer: many(ContractTermOfferAnswer, 'Response to offer text.'),
    text: one(string, 'Human readable offer text.'),
    linkId: many(string, 'Pointer to text.'),
    securityLabelNumber: many(unsignedInt, 'Offer restriction numbers.'),
  })
);

/** Circumstance of the asset. */
export interface ContractTermAssetContext extends BackboneElement {
  /** Creator,custodian or owner. */
  reference?: Reference;
  /** Codeable asset context. */
  code?: CodeableConcept[];
  /** Context description. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
}
/** Circumstance of the asset. */
export const ContractTermAssetContext: FhirSchema<ContractTermAssetContext> = backbone(
  'ContractTermAssetContext',
  'Circumstance of the asset.',
  () => ({
    reference: one(Reference, 'Creator,custodian or owner.'),
    code: many(CodeableConcept, 'Codeable asset context.'),
    text: one(string, 'Context description.'),
  })
);

/** Contract Valued Item List. */
export interface ContractTermAssetValuedItem extends BackboneElement {
  /** Contract Valued Item Type. */
  entityCodeableConcept?: CodeableConcept;
  /** Contract Valued Item Type. */
  entityReference?: Reference;
  /** Contract Valued Item Number. */
  identifier?: Identifier;
  /** Contract Valued Item Effective Tiem. */
  effectiveTime?: string;
  /** The id and the extensions of effectiveTime. */
  _effectiveTime?: Element;
  /** Count of Contract Valued Items. */
  quantity?: Quantity;
  /** Contract Valued Item fee, charge, or cost. */
  unitPrice?: Money;
  /** Contract Valued Item Price Scaling Factor. */
  factor?: number;
  /** The id and the extensions of factor. */
  _factor?: Element;
  /** Contract Valued Item Difficulty Scaling Factor. */
  points?: number;
  /** The id and the extensions of points. */
  _points?: Element;
  /** Total Contract Valued Item Value. */
  net?: Money;
  /** Terms of valuation. */
  payment?: string;
  /** The id and the extensions of payment. */
  _payment?: Element;
  /** When payment is due. */
  paymentDate?: string;
  /** The id and the extensions of paymentDate. */
  _paymentDate?: Element;
  /** Who will make payment. Refers to: Organization, Patient, Practitioner, PractitionerRole, RelatedPerson. */
  responsible?: Reference;
  /** Who will receive payment. Refers to: Organization, Patient, Practitioner, PractitionerRole, RelatedPerson. */
  recipient?: Reference;
  /** Pointer to specific item. */
  linkId?: string[];
  /** The id and the extensions of linkId. */
  _linkId?: (Element | null)[];
  /** Security Labels that define affected terms. */
  securityLabelNumber?: number[];
  /** The id and the extensions of securityLabelNumber. */
  _securityLabelNumber?: (Element | null)[];
}
/** Contract Valued Item List. */
export const ContractTermAssetValuedItem: FhirSchema<ContractTermAssetValuedItem> = backbone(
  'ContractTermAssetValuedItem',
  'Contract Valued Item List.',
  () => ({
    entityCodeableConcept: one(CodeableConcept, 'Contract Valued Item Type.'),
    entityReference: one(Reference, 'Contract Valued Item Type.'),
    identifier: one(Identifier, 'Contract Valued Item Number.'),
    effectiveTime: one(dateTime, 'Contract Valued Item Effective Tiem.'),
    quantity: one(Quantity, 'Count of Contract Valued Items.'),
    unitPrice: one(Money, 'Contract Valued Item fee, charge, or cost.'),
    factor: one(decimal, 'Contract Valued Item Price Scaling Factor.'),
    points: one(decimal, 'Contract Valued Item Difficulty Scaling Factor.'),
    net: one(Money, 'Total Contract Valued Item Value.'),
    payment: one(string, 'Terms of valuation.'),
    paymentDate: one(dateTime, 'When payment is due.'),
    responsible: one(
      Reference,
      'Who will make payment. Refers to: Organization, Patient, Practitioner, PractitionerRole, RelatedPerson.'
    ),
    recipient: one(
      Reference,
      'Who will receive payment. Refers to: Organization, Patient, Practitioner, PractitionerRole, RelatedPerson.'
    ),
    linkId: many(string, 'Pointer to specific item.'),
    securityLabelNumber: many(unsignedInt, 'Security Labels that define affected terms.'),
  }),
  { choices: { 'entity[x]': ['entityCodeableConcept', 'entityReference'] } }
);

/** Contract Term Asset List. */
export interface ContractTermAsset extends BackboneElement {
  /** Range of asset. */
  scope?: CodeableConcept;
  /** Asset category. */
  type?: CodeableConcept[];
  /** Associated entities. */
  typeReference?: Reference[];
  /** Asset sub-category. */
  subtype?: CodeableConcept[];
  /** Kinship of the asset. */
  relationship?: Coding;
  /** Circumstance of the asset. */
  context?: ContractTermAssetContext[];
  /** Quality desctiption of asset. */
  condition?: string;
  /** The id and the extensions of condition. */
  _condition?: Element;
  /** Asset availability types. */
  periodType?: CodeableConcept[];
  /** Time period of the asset. */
  period?: Period[];
  /** Time period. */
  usePeriod?: Period[];
  /** Asset clause or question text. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
  /** Pointer to asset text. */
  linkId?: string[];
  /** The id and the extensions of linkId. */
  _linkId?: (Element | null)[];
  /** Response to assets. */
  answer?: ContractTermOfferAnswer[];
  /** Asset restriction numbers. */
  securityLabelNumber?: number[];
  /** The id and the extensions of securityLabelNumber. */
  _securityLabelNumber?: (Element | null)[];
  /** Contract Valued Item List. */
  valuedItem?: ContractTermAssetValuedItem[];
}
/** Contract Term Asset List. */
export const ContractTermAsset: FhirSchema<ContractTermAsset> = backbone(
  'ContractTermAsset',
  'Contract Term Asset List.',
  () => ({
    scope: one(CodeableConcept, 'Range of asset.'),
    type: many(CodeableConcept, 'Asset category.'),
    typeReference: many(Reference, 'Associated entities.'),
    subtype: many(CodeableConcept, 'Asset sub-category.'),
    relationship: one(Coding, 'Kinship of the asset.'),
    context: many(ContractTermAssetContext, 'Circumstance of the asset.'),
    condition: one(string, 'Quality desctiption of asset.'),
    periodType: many(CodeableConcept, 'Asset availability types.'),
    period: many(Period, 'Time period of the asset.'),
    usePeriod: many(Period, 'Time period.'),
    text: one(string, 'Asset clause or question text.'),
    linkId: many(string, 'Pointer to asset text.'),
    answer: many(ContractTermOfferAnswer, 'Response to assets.'),
    securityLabelNumber: many(unsignedInt, 'Asset restriction numbers.'),
    valuedItem: many(ContractTermAssetValuedItem, 'Contract Valued Item List.'),
  })
);

/** Entity of the action. */
export interface ContractTermActionSubject extends BackboneElement {
  /** Entity of the action. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole, Device, Group, Organization. */
  reference: Reference[];
  /** Role type of the agent. */
  role?: CodeableConcept;
}
/** Entity of the action. */
export const ContractTermActionSubject: FhirSchema<ContractTermActionSubject> = backbone(
  'ContractTermActionSubject',
  'Entity of the action.',
  () => ({
    reference: many(
      Reference,
      'Entity of the action. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole, Device, Group, Organization.'
    ),
    role: one(CodeableConcept, 'Role type of the agent.'),
  }),
  { required: ['reference'] }
);

/** Entity being ascribed responsibility. */
export interface ContractTermAction extends BackboneElement {
  /** True if the term prohibits the action. */
  doNotPerform?: boolean;
  /** The id and the extensions of doNotPerform. */
  _doNotPerform?: Element;
  /** Type or form of the action. */
  type: CodeableConcept;
  /** Entity of the action. */
  subject?: ContractTermActionSubject[];
  /** Purpose for the Contract Term Action. */
  intent: CodeableConcept;
  /** Pointer to specific item. */
  linkId?: string[];
  /** The id and the extensions of linkId. */
  _linkId?: (Element | null)[];
  /** State of the action. */
  status: CodeableConcept;
  /** Episode associated with action. Refers to: Encounter, EpisodeOfCare. */
  context?: Reference;
  /** Pointer to specific item. */
  contextLinkId?: string[];
  /** The id and the extensions of contextLinkId. */
  _contextLinkId?: (Element | null)[];
  /** When action happens. */
  occurrenceDateTime?: string;
  /** The id and the extensions of occurrenceDateTime. */
  _occurrenceDateTime?: Element;
  /** When action happens. */
  occurrencePeriod?: Period;
  /** When action happens. */
  occurrenceTiming?: Timing;
  /** Who asked for action. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole, Device, Group, Organization. */
  requester?: Reference[];
  /** Pointer to specific item. */
  requesterLinkId?: string[];
  /** The id and the extensions of requesterLinkId. */
  _requesterLinkId?: (Element | null)[];
  /** Kind of service performer. */
  performerType?: CodeableConcept[];
  /** Competency of the performer. */
  performerRole?: CodeableConcept;
  /** Actor that wil execute (or not) the action. Refers to: RelatedPerson, Patient, Practitioner, PractitionerRole, CareTeam, Device, Substance, Organization, Location. */
  performer?: Reference;
  /** Pointer to specific item. */
  performerLinkId?: string[];
  /** The id and the extensions of performerLinkId. */
  _performerLinkId?: (Element | null)[];
  /** Why is action (not) needed? */
  reasonCode?: CodeableConcept[];
  /** Why is action (not) needed? Refers to: Condition, Observation, DiagnosticReport, DocumentReference, Questionnaire, QuestionnaireResponse. */
  reasonReference?: Reference[];
  /** Why action is to be performed. */
  reason?: string[];
  /** The id and the extensions of reason. */
  _reason?: (Element | null)[];
  /** Pointer to specific item. */
  reasonLinkId?: string[];
  /** The id and the extensions of reasonLinkId. */
  _reasonLinkId?: (Element | null)[];
  /** Comments about the action. */
  note?: Annotation[];
  /** Action restriction numbers. */
  securityLabelNumber?: number[];
  /** The id and the extensions of securityLabelNumber. */
  _securityLabelNumber?: (Element | null)[];
}
/** Entity being ascribed responsibility. */
export const ContractTermAction: FhirSchema<ContractTermAction> = backbone(
  'ContractTermAction',
  'Entity being ascribed responsibility.',
  () => ({
    doNotPerform: one(boolean, 'True if the term prohibits the action.'),
    type: one(CodeableConcept, 'Type or form of the action.'),
    subject: many(ContractTermActionSubject, 'Entity of the action.'),
    intent: one(CodeableConcept, 'Purpose for the Contract Term Action.'),
    linkId: many(string, 'Pointer to specific item.'),
    status: one(CodeableConcept, 'State of the action.'),
    context: one(Reference, 'Episode associated with action. Refers to: Encounter, EpisodeOfCare.'),
    contextLinkId: many(string, 'Pointer to specific item.'),
    occurrenceDateTime: one(dateTime, 'When action happens.'),
    occurrencePeriod: one(Period, 'When action happens.'),
    occurrenceTiming: one(Timing, 'When action happens.'),
    requester: many(
      Reference,
      'Who asked for action. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole, Device, Group, Organization.'
    ),
    requesterLinkId: many(string, 'Pointer to specific item.'),
    performerType: many(CodeableConcept, 'Kind of service performer.'),
    performerRole: one(CodeableConcept, 'Competency of the performer.'),
    performer: one(
      Reference,
      'Actor that wil execute (or not) the action. Refers to: RelatedPerson, Patient, Practitioner, PractitionerRole, CareTeam, Device, Substance, Organization, Location.'
    ),
    performerLinkId: many(string, 'Pointer to specific item.'),
    reasonCode: many(CodeableConcept, 'Why is action (not) needed?'),
    reasonReference: many(
      Reference,
      'Why is action (not) needed? Refers to: Condition, Observation, DiagnosticReport, DocumentReference, Questionnaire, QuestionnaireResponse.'
    ),
    reason: many(string, 'Why action is to be performed.'),
    reasonLinkId: many(string, 'Pointer to specific item.'),
    note: many(Annotation, 'Comments about the action.'),
    securityLabelNumber: many(unsignedInt, 'Action restriction numbers.'),
  }),
  {
    required: ['type', 'intent', 'status'],
    choices: { 'occurrence[x]': ['occurrenceDateTime', 'occurrencePeriod', 'occurrenceTiming'] },
  }
);

/** Contract Term List. */
export interface ContractTerm extends BackboneElement {
  /** Contract Term Number. */
  identifier?: Identifier;
  /** Contract Term Issue Date Time. */
  issued?: string;
  /** The id and the extensions of issued. */
  _issued?: Element;
  /** Contract Term Effective Time. */
  applies?: Period;
  /** Term Concern. */
  topicCodeableConcept?: CodeableConcept;
  /** Term Concern. */
  topicReference?: Reference;
  /** Contract Term Type or Form. */
  type?: CodeableConcept;
  /** Contract Term Type specific classification. */
  subType?: CodeableConcept;
  /** Term Statement. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
  /** Protection for the Term. */
  securityLabel?: ContractTermSecurityLabel[];
  /** Context of the Contract term. */
  offer: ContractTermOffer;
  /** Contract Term Asset List. */
  asset?: ContractTermAsset[];
  /** Entity being ascribed responsibility. */
  action?: ContractTermAction[];
  /** Nested Contract Term Group. */
  group?: ContractTerm[];
}
/** Contract Term List. */
export const ContractTerm: FhirSchema<ContractTerm> = backbone(
  'ContractTerm',
  'Contract Term List.',
  () => ({
    identifier: one(Identifier, 'Contract Term Number.'),
    issued: one(dateTime, 'Contract Term Issue Date Time.'),
    applies: one(Period, 'Contract Term Effective Time.'),
    topicCodeableConcept: one(CodeableConcept, 'Term Concern.'),
    topicReference: one(Reference, 'Term Concern.'),
    type: one(CodeableConcept, 'Contract Term Type or Form.'),
    subType: one(CodeableConcept, 'Contract Term Type specific classification.'),
    text: one(string, 'Term Statement.'),
    securityLabel: many(ContractTermSecurityLabel, 'Protection for the Term.'),
    offer: one(ContractTermOffer, 'Context of the Contract term.'),
    asset: many(ContractTermAsset, 'Contract Term Asset List.'),
    action: many(ContractTermAction, 'Entity being ascribed responsibility.'),
    group: many(itself('ContractTerm'), 'Nested Contract Term Group.'),
  }),
  { required: ['offer'], choices: { 'topic[x]': ['topicCodeableConcept', 'topicReference'] } }
);

/** Contract Signatory. */
export interface ContractSigner extends BackboneElement {
  /** Contract Signatory Role. */
  type: Coding;
  /** Contract Signatory Party. Refers to: Organization, Patient, Practitioner, PractitionerRole, RelatedPerson. */
  party: Reference;
  /** Contract Documentation Signature. */
  signature: Signature[];
}
/** Contract Signatory. */
export const ContractSigner: FhirSchema<ContractSigner> = backbone(
  'ContractSigner',
  'Contract Signatory.',
  () => ({
    type: one(Coding, 'Contract Signatory Role.'),
    party: one(
      Reference,
      'Contract Signatory Party. Refers to: Organization, Patient, Practitioner, PractitionerRole, RelatedPerson.'
    ),
    signature: many(Signature, 'Contract Documentation Signature.'),
  }),
  { required: ['type', 'party', 'signature'] }
);

/** Contract Friendly Language. */
export interface ContractFriendly extends BackboneElement {
  /** Easily comprehended representation of this Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse. */
  contentAttachment?: Attachment;
  /** Easily comprehended representation of this Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse. */
  contentReference?: Reference;
}
/** Contract Friendly Language. */
export const ContractFriendly: FhirSchema<ContractFriendly> = backbone(
  'ContractFriendly',
  'Contract Friendly Language.',
  () => ({
    contentAttachment: one(
      Attachment,
      'Easily comprehended representation of this Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse.'
    ),
    contentReference: one(
      Reference,
      'Easily comprehended representation of this Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse.'
    ),
  }),
  { requiredChoices: { 'content[x]': ['contentAttachment', 'contentReference'] } }
);

/** Contract Legal Language. */
export interface ContractLegal extends BackboneElement {
  /** Contract Legal Text. Refers to: Composition, DocumentReference, QuestionnaireResponse. */
  contentAttachment?: Attachment;
  /** Contract Legal Text. Refers to: Composition, DocumentReference, QuestionnaireResponse. */
  contentReference?: Reference;
}
/** Contract Legal Language. */
export const ContractLegal: FhirSchema<ContractLegal> = backbone(
  'ContractLegal',
  'Contract Legal Language.',
  () => ({
    contentAttachment: one(
      Attachment,
      'Contract Legal Text. Refers to: Composition, DocumentReference, QuestionnaireResponse.'
    ),
    contentReference: one(
      Reference,
      'Contract Legal Text. Refers to: Composition, DocumentReference, QuestionnaireResponse.'
    ),
  }),
  { requiredChoices: { 'content[x]': ['contentAttachment', 'contentReference'] } }
);

/** Computable Contract Language. */
export interface ContractRule extends BackboneElement {
  /** Computable Contract Rules. Refers to: DocumentReference. */
  contentAttachment?: Attachment;
  /** Computable Contract Rules. Refers to: DocumentReference. */
  contentReference?: Reference;
}
/** Computable Contract Language. */
export const ContractRule: FhirSchema<ContractRule> = backbone(
  'ContractRule',
  'Computable Contract Language.',
  () => ({
    contentAttachment: one(Attachment, 'Computable Contract Rules. Refers to: DocumentReference.'),
    contentReference: one(Reference, 'Computable Contract Rules. Refers to: DocumentReference.'),
  }),
  { requiredChoices: { 'content[x]': ['contentAttachment', 'contentReference'] } }
);

/** Legally enforceable, formally recorded unilateral or bilateral directive i.e., a policy or agreement. */
export interface Contract extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Contract';
  /** Contract number. */
  identifier?: Identifier[];
  /** Basal definition. */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Business edition. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** The status of the resource instance. */
  status?:
    | 'amended'
    | 'appended'
    | 'cancelled'
    | 'disputed'
    | 'entered-in-error'
    | 'executable'
    | 'executed'
    | 'negotiable'
    | 'offered'
    | 'policy'
    | 'rejected'
    | 'renewed'
    | 'revoked'
    | 'resolved'
    | 'terminated';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Negotiation status. */
  legalState?: CodeableConcept;
  /** Source Contract Definition. Refers to: Contract. */
  instantiatesCanonical?: Reference;
  /** External Contract Definition. */
  instantiatesUri?: string;
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: Element;
  /** Content derived from the basal information. */
  contentDerivative?: CodeableConcept;
  /** When this Contract was issued. */
  issued?: string;
  /** The id and the extensions of issued. */
  _issued?: Element;
  /** Effective time. */
  applies?: Period;
  /** Contract cessation cause. */
  expirationType?: CodeableConcept;
  /** Contract Target Entity. */
  subject?: Reference[];
  /** Authority under which this Contract has standing. Refers to: Organization. */
  authority?: Reference[];
  /** A sphere of control governed by an authoritative jurisdiction, organization, or person. Refers to: Location. */
  domain?: Reference[];
  /** Specific Location. Refers to: Location. */
  site?: Reference[];
  /** Computer friendly designation. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Human Friendly name. */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Subordinate Friendly name. */
  subtitle?: string;
  /** The id and the extensions of subtitle. */
  _subtitle?: Element;
  /** Acronym or short name. */
  alias?: string[];
  /** The id and the extensions of alias. */
  _alias?: (Element | null)[];
  /** Source of Contract. Refers to: Patient, Practitioner, PractitionerRole, Organization. */
  author?: Reference;
  /** Range of Legal Concerns. */
  scope?: CodeableConcept;
  /** Focus of contract interest. */
  topicCodeableConcept?: CodeableConcept;
  /** Focus of contract interest. */
  topicReference?: Reference;
  /** Legal instrument category. */
  type?: CodeableConcept;
  /** Subtype within the context of type. */
  subType?: CodeableConcept[];
  /** Contract precursor content. */
  contentDefinition?: ContractContentDefinition;
  /** Contract Term List. */
  term?: ContractTerm[];
  /** Extra Information. */
  supportingInfo?: Reference[];
  /** Key event in Contract History. Refers to: Provenance. */
  relevantHistory?: Reference[];
  /** Contract Signatory. */
  signer?: ContractSigner[];
  /** Contract Friendly Language. */
  friendly?: ContractFriendly[];
  /** Contract Legal Language. */
  legal?: ContractLegal[];
  /** Computable Contract Language. */
  rule?: ContractRule[];
  /** Binding Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse, Contract. */
  legallyBindingAttachment?: Attachment;
  /** Binding Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse, Contract. */
  legallyBindingReference?: Reference;
}
/** Legally enforceable, formally recorded unilateral or bilateral directive i.e., a policy or agreement. */
export const Contract: FhirSchema<Contract> = domainResource(
  'Contract',
  'Legally enforceable, formally recorded unilateral or bilateral directive i.e., a policy or agreement.',
  () => ({
    identifier: many(Identifier, 'Contract number.'),
    url: one(uri, 'Basal definition.'),
    version: one(string, 'Business edition.'),
    status: one(
      oneOf(
        'amended',
        'appended',
        'cancelled',
        'disputed',
        'entered-in-error',
        'executable',
        'executed',
        'negotiable',
        'offered',
        'policy',
        'rejected',
        'renewed',
        'revoked',
        'resolved',
        'terminated'
      ),
      'The status of the resource instance.'
    ),
    legalState: one(CodeableConcept, 'Negotiation status.'),
    instantiatesCanonical: one(Reference, 'Source Contract Definition. Refers to: Contract.'),
    instantiatesUri: one(uri, 'External Contract Definition.'),
    contentDerivative: one(CodeableConcept, 'Content derived from the basal information.'),
    issued: one(dateTime, 'When this Contract was issued.'),
    applies: one(Period, 'Effective time.'),
    expirationType: one(CodeableConcept, 'Contract cessation cause.'),
    subject: many(Reference, 'Contract Target Entity.'),
    authority: many(Reference, 'Authority under which this Contract has standing. Refers to: Organization.'),
    domain: many(
      Reference,
      'A sphere of control governed by an authoritative jurisdiction, organization, or person. Refers to: Location.'
    ),
    site: many(Reference, 'Specific Location. Refers to: Location.'),
    name: one(string, 'Computer friendly designation.'),
    title: one(string, 'Human Friendly name.'),
    subtitle: one(string, 'Subordinate Friendly name.'),
    alias: many(string, 'Acronym or short name.'),
    author: one(
      Reference,
      'Source of Contract. Refers to: Patient, Practitioner, PractitionerRole, Organization.'
    ),
    scope: one(CodeableConcept, 'Range of Legal Concerns.'),
    topicCodeableConcept: one(CodeableConcept, 'Focus of contract interest.'),
    topicReference: one(Reference, 'Focus of contract interest.'),
    type: one(CodeableConcept, 'Legal instrument category.'),
    subType: many(CodeableConcept, 'Subtype within the context of type.'),
    contentDefinition: one(ContractContentDefinition, 'Contract precursor content.'),
    term: many(ContractTerm, 'Contract Term List.'),
    supportingInfo: many(Reference, 'Extra Information.'),
    relevantHistory: many(Reference, 'Key event in Contract History. Refers to: Provenance.'),
    signer: many(ContractSigner, 'Contract Signatory.'),
    friendly: many(ContractFriendly, 'Contract Friendly Language.'),
    legal: many(ContractLegal, 'Contract Legal Language.'),
    rule: many(ContractRule, 'Computable Contract Language.'),
    legallyBindingAttachment: one(
      Attachment,
      'Binding Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse, Contract.'
    ),
    legallyBindingReference: one(
      Reference,
      'Binding Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse, Contract.'
    ),
  }),
  {
    choices: {
      'topic[x]': ['topicCodeableConcept', 'topicReference'],
      'legallyBinding[x]': ['legallyBindingAttachment', 'legallyBindingReference'],
    },
  }
);
