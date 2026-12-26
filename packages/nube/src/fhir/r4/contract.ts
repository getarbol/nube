// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, dateTime, decimal, integer, itself, many, markdown, one, oneOf, string, time, unsignedInt, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, Attachment, CodeableConcept, Coding, Identifier, Money, Period, Quantity, Reference, Signature, Timing } from './datatypes';

/** Contract precursor content. */
export type ContractContentDefinition = R4.ContractContentDefinition;
export const ContractContentDefinition: FhirSchema<ContractContentDefinition> = backbone("ContractContentDefinition", "Contract precursor content.", () => ({
  type: one(CodeableConcept, "Content structure and use."),
  subType: one(CodeableConcept, "Detailed Content Type Definition."),
  publisher: one(Reference, "Publisher Entity. Refers to: Practitioner, PractitionerRole, Organization."),
  publicationDate: one(dateTime, "When published."),
  publicationStatus: one(oneOf("amended", "appended", "cancelled", "disputed", "entered-in-error", "executable", "executed", "negotiable", "offered", "policy", "rejected", "renewed", "revoked", "resolved", "terminated"), "amended | appended | cancelled | disputed | entered-in-error | executable | executed | negotiable | offered | policy | rejected | renewed | revoked | resolved | terminated."),
  copyright: one(markdown, "Publication Ownership."),
}), { required: ["type", "publicationStatus"] });

/** Protection for the Term. */
export type ContractTermSecurityLabel = R4.ContractTermSecurityLabel;
export const ContractTermSecurityLabel: FhirSchema<ContractTermSecurityLabel> = backbone("ContractTermSecurityLabel", "Protection for the Term.", () => ({
  number: many(unsignedInt, "Link to Security Labels."),
  classification: one(Coding, "Confidentiality Protection."),
  category: many(Coding, "Applicable Policy."),
  control: many(Coding, "Handling Instructions."),
}), { required: ["classification"] });

/** Offer Recipient. */
export type ContractTermOfferParty = R4.ContractTermOfferParty;
export const ContractTermOfferParty: FhirSchema<ContractTermOfferParty> = backbone("ContractTermOfferParty", "Offer Recipient.", () => ({
  reference: many(Reference, "Referenced entity. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole, Device, Group, Organization."),
  role: one(CodeableConcept, "Participant engagement type."),
}), { required: ["reference", "role"] });

/** Response to offer text. */
export type ContractTermOfferAnswer = R4.ContractTermOfferAnswer;
export const ContractTermOfferAnswer: FhirSchema<ContractTermOfferAnswer> = backbone("ContractTermOfferAnswer", "Response to offer text.", () => ({
  valueBoolean: one(boolean, "The actual answer response."),
  valueDecimal: one(decimal, "The actual answer response."),
  valueInteger: one(integer, "The actual answer response."),
  valueDate: one(date, "The actual answer response."),
  valueDateTime: one(dateTime, "The actual answer response."),
  valueTime: one(time, "The actual answer response."),
  valueString: one(string, "The actual answer response."),
  valueUri: one(uri, "The actual answer response."),
  valueAttachment: one(Attachment, "The actual answer response."),
  valueCoding: one(Coding, "The actual answer response."),
  valueQuantity: one(Quantity, "The actual answer response."),
  valueReference: one(Reference, "The actual answer response."),
}), { requiredChoices: { "value[x]": ["valueBoolean", "valueDecimal", "valueInteger", "valueDate", "valueDateTime", "valueTime", "valueString", "valueUri", "valueAttachment", "valueCoding", "valueQuantity", "valueReference"] } });

/** Context of the Contract term. */
export type ContractTermOffer = R4.ContractTermOffer;
export const ContractTermOffer: FhirSchema<ContractTermOffer> = backbone("ContractTermOffer", "Context of the Contract term.", () => ({
  identifier: many(Identifier, "Offer business ID."),
  party: many(ContractTermOfferParty, "Offer Recipient."),
  topic: one(Reference, "Negotiable offer asset."),
  type: one(CodeableConcept, "Contract Offer Type or Form."),
  decision: one(CodeableConcept, "Accepting party choice."),
  decisionMode: many(CodeableConcept, "How decision is conveyed."),
  answer: many(ContractTermOfferAnswer, "Response to offer text."),
  text: one(string, "Human readable offer text."),
  linkId: many(string, "Pointer to text."),
  securityLabelNumber: many(unsignedInt, "Offer restriction numbers."),
}));

/** Circumstance of the asset. */
export type ContractTermAssetContext = R4.ContractTermAssetContext;
export const ContractTermAssetContext: FhirSchema<ContractTermAssetContext> = backbone("ContractTermAssetContext", "Circumstance of the asset.", () => ({
  reference: one(Reference, "Creator,custodian or owner."),
  code: many(CodeableConcept, "Codeable asset context."),
  text: one(string, "Context description."),
}));

/** Contract Valued Item List. */
export type ContractTermAssetValuedItem = R4.ContractTermAssetValuedItem;
export const ContractTermAssetValuedItem: FhirSchema<ContractTermAssetValuedItem> = backbone("ContractTermAssetValuedItem", "Contract Valued Item List.", () => ({
  entityCodeableConcept: one(CodeableConcept, "Contract Valued Item Type."),
  entityReference: one(Reference, "Contract Valued Item Type."),
  identifier: one(Identifier, "Contract Valued Item Number."),
  effectiveTime: one(dateTime, "Contract Valued Item Effective Tiem."),
  quantity: one(Quantity, "Count of Contract Valued Items."),
  unitPrice: one(Money, "Contract Valued Item fee, charge, or cost."),
  factor: one(decimal, "Contract Valued Item Price Scaling Factor."),
  points: one(decimal, "Contract Valued Item Difficulty Scaling Factor."),
  net: one(Money, "Total Contract Valued Item Value."),
  payment: one(string, "Terms of valuation."),
  paymentDate: one(dateTime, "When payment is due."),
  responsible: one(Reference, "Who will make payment. Refers to: Organization, Patient, Practitioner, PractitionerRole, RelatedPerson."),
  recipient: one(Reference, "Who will receive payment. Refers to: Organization, Patient, Practitioner, PractitionerRole, RelatedPerson."),
  linkId: many(string, "Pointer to specific item."),
  securityLabelNumber: many(unsignedInt, "Security Labels that define affected terms."),
}), { choices: { "entity[x]": ["entityCodeableConcept", "entityReference"] } });

/** Contract Term Asset List. */
export type ContractTermAsset = R4.ContractTermAsset;
export const ContractTermAsset: FhirSchema<ContractTermAsset> = backbone("ContractTermAsset", "Contract Term Asset List.", () => ({
  scope: one(CodeableConcept, "Range of asset."),
  type: many(CodeableConcept, "Asset category."),
  typeReference: many(Reference, "Associated entities."),
  subtype: many(CodeableConcept, "Asset sub-category."),
  relationship: one(Coding, "Kinship of the asset."),
  context: many(ContractTermAssetContext, "Circumstance of the asset."),
  condition: one(string, "Quality desctiption of asset."),
  periodType: many(CodeableConcept, "Asset availability types."),
  period: many(Period, "Time period of the asset."),
  usePeriod: many(Period, "Time period."),
  text: one(string, "Asset clause or question text."),
  linkId: many(string, "Pointer to asset text."),
  answer: many(ContractTermOfferAnswer, "Response to assets."),
  securityLabelNumber: many(unsignedInt, "Asset restriction numbers."),
  valuedItem: many(ContractTermAssetValuedItem, "Contract Valued Item List."),
}));

/** Entity of the action. */
export type ContractTermActionSubject = R4.ContractTermActionSubject;
export const ContractTermActionSubject: FhirSchema<ContractTermActionSubject> = backbone("ContractTermActionSubject", "Entity of the action.", () => ({
  reference: many(Reference, "Entity of the action. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole, Device, Group, Organization."),
  role: one(CodeableConcept, "Role type of the agent."),
}), { required: ["reference"] });

/** Entity being ascribed responsibility. */
export type ContractTermAction = R4.ContractTermAction;
export const ContractTermAction: FhirSchema<ContractTermAction> = backbone("ContractTermAction", "Entity being ascribed responsibility.", () => ({
  doNotPerform: one(boolean, "True if the term prohibits the action."),
  type: one(CodeableConcept, "Type or form of the action."),
  subject: many(ContractTermActionSubject, "Entity of the action."),
  intent: one(CodeableConcept, "Purpose for the Contract Term Action."),
  linkId: many(string, "Pointer to specific item."),
  status: one(CodeableConcept, "State of the action."),
  context: one(Reference, "Episode associated with action. Refers to: Encounter, EpisodeOfCare."),
  contextLinkId: many(string, "Pointer to specific item."),
  occurrenceDateTime: one(dateTime, "When action happens."),
  occurrencePeriod: one(Period, "When action happens."),
  occurrenceTiming: one(Timing, "When action happens."),
  requester: many(Reference, "Who asked for action. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole, Device, Group, Organization."),
  requesterLinkId: many(string, "Pointer to specific item."),
  performerType: many(CodeableConcept, "Kind of service performer."),
  performerRole: one(CodeableConcept, "Competency of the performer."),
  performer: one(Reference, "Actor that wil execute (or not) the action. Refers to: RelatedPerson, Patient, Practitioner, PractitionerRole, CareTeam, Device, Substance, Organization, Location."),
  performerLinkId: many(string, "Pointer to specific item."),
  reasonCode: many(CodeableConcept, "Why is action (not) needed?"),
  reasonReference: many(Reference, "Why is action (not) needed? Refers to: Condition, Observation, DiagnosticReport, DocumentReference, Questionnaire, QuestionnaireResponse."),
  reason: many(string, "Why action is to be performed."),
  reasonLinkId: many(string, "Pointer to specific item."),
  note: many(Annotation, "Comments about the action."),
  securityLabelNumber: many(unsignedInt, "Action restriction numbers."),
}), { required: ["type", "intent", "status"], choices: { "occurrence[x]": ["occurrenceDateTime", "occurrencePeriod", "occurrenceTiming"] } });

/** Contract Term List. */
export type ContractTerm = R4.ContractTerm;
export const ContractTerm: FhirSchema<ContractTerm> = backbone("ContractTerm", "Contract Term List.", () => ({
  identifier: one(Identifier, "Contract Term Number."),
  issued: one(dateTime, "Contract Term Issue Date Time."),
  applies: one(Period, "Contract Term Effective Time."),
  topicCodeableConcept: one(CodeableConcept, "Term Concern."),
  topicReference: one(Reference, "Term Concern."),
  type: one(CodeableConcept, "Contract Term Type or Form."),
  subType: one(CodeableConcept, "Contract Term Type specific classification."),
  text: one(string, "Term Statement."),
  securityLabel: many(ContractTermSecurityLabel, "Protection for the Term."),
  offer: one(ContractTermOffer, "Context of the Contract term."),
  asset: many(ContractTermAsset, "Contract Term Asset List."),
  action: many(ContractTermAction, "Entity being ascribed responsibility."),
  group: many(itself("ContractTerm"), "Nested Contract Term Group."),
}), { required: ["offer"], choices: { "topic[x]": ["topicCodeableConcept", "topicReference"] } });

/** Contract Signatory. */
export type ContractSigner = R4.ContractSigner;
export const ContractSigner: FhirSchema<ContractSigner> = backbone("ContractSigner", "Contract Signatory.", () => ({
  type: one(Coding, "Contract Signatory Role."),
  party: one(Reference, "Contract Signatory Party. Refers to: Organization, Patient, Practitioner, PractitionerRole, RelatedPerson."),
  signature: many(Signature, "Contract Documentation Signature."),
}), { required: ["type", "party", "signature"] });

/** Contract Friendly Language. */
export type ContractFriendly = R4.ContractFriendly;
export const ContractFriendly: FhirSchema<ContractFriendly> = backbone("ContractFriendly", "Contract Friendly Language.", () => ({
  contentAttachment: one(Attachment, "Easily comprehended representation of this Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse."),
  contentReference: one(Reference, "Easily comprehended representation of this Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse."),
}), { requiredChoices: { "content[x]": ["contentAttachment", "contentReference"] } });

/** Contract Legal Language. */
export type ContractLegal = R4.ContractLegal;
export const ContractLegal: FhirSchema<ContractLegal> = backbone("ContractLegal", "Contract Legal Language.", () => ({
  contentAttachment: one(Attachment, "Contract Legal Text. Refers to: Composition, DocumentReference, QuestionnaireResponse."),
  contentReference: one(Reference, "Contract Legal Text. Refers to: Composition, DocumentReference, QuestionnaireResponse."),
}), { requiredChoices: { "content[x]": ["contentAttachment", "contentReference"] } });

/** Computable Contract Language. */
export type ContractRule = R4.ContractRule;
export const ContractRule: FhirSchema<ContractRule> = backbone("ContractRule", "Computable Contract Language.", () => ({
  contentAttachment: one(Attachment, "Computable Contract Rules. Refers to: DocumentReference."),
  contentReference: one(Reference, "Computable Contract Rules. Refers to: DocumentReference."),
}), { requiredChoices: { "content[x]": ["contentAttachment", "contentReference"] } });

/** Legally enforceable, formally recorded unilateral or bilateral directive i.e., a policy or agreement. */
export type Contract = R4.Contract;
export const Contract: FhirSchema<Contract> = domainResource("Contract", "Legally enforceable, formally recorded unilateral or bilateral directive i.e., a policy or agreement.", () => ({
  identifier: many(Identifier, "Contract number."),
  url: one(uri, "Basal definition."),
  version: one(string, "Business edition."),
  status: one(oneOf("amended", "appended", "cancelled", "disputed", "entered-in-error", "executable", "executed", "negotiable", "offered", "policy", "rejected", "renewed", "revoked", "resolved", "terminated"), "The status of the resource instance."),
  legalState: one(CodeableConcept, "Negotiation status."),
  instantiatesCanonical: one(Reference, "Source Contract Definition. Refers to: Contract."),
  instantiatesUri: one(uri, "External Contract Definition."),
  contentDerivative: one(CodeableConcept, "Content derived from the basal information."),
  issued: one(dateTime, "When this Contract was issued."),
  applies: one(Period, "Effective time."),
  expirationType: one(CodeableConcept, "Contract cessation cause."),
  subject: many(Reference, "Contract Target Entity."),
  authority: many(Reference, "Authority under which this Contract has standing. Refers to: Organization."),
  domain: many(Reference, "A sphere of control governed by an authoritative jurisdiction, organization, or person. Refers to: Location."),
  site: many(Reference, "Specific Location. Refers to: Location."),
  name: one(string, "Computer friendly designation."),
  title: one(string, "Human Friendly name."),
  subtitle: one(string, "Subordinate Friendly name."),
  alias: many(string, "Acronym or short name."),
  author: one(Reference, "Source of Contract. Refers to: Patient, Practitioner, PractitionerRole, Organization."),
  scope: one(CodeableConcept, "Range of Legal Concerns."),
  topicCodeableConcept: one(CodeableConcept, "Focus of contract interest."),
  topicReference: one(Reference, "Focus of contract interest."),
  type: one(CodeableConcept, "Legal instrument category."),
  subType: many(CodeableConcept, "Subtype within the context of type."),
  contentDefinition: one(ContractContentDefinition, "Contract precursor content."),
  term: many(ContractTerm, "Contract Term List."),
  supportingInfo: many(Reference, "Extra Information."),
  relevantHistory: many(Reference, "Key event in Contract History. Refers to: Provenance."),
  signer: many(ContractSigner, "Contract Signatory."),
  friendly: many(ContractFriendly, "Contract Friendly Language."),
  legal: many(ContractLegal, "Contract Legal Language."),
  rule: many(ContractRule, "Computable Contract Language."),
  legallyBindingAttachment: one(Attachment, "Binding Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse, Contract."),
  legallyBindingReference: one(Reference, "Binding Contract. Refers to: Composition, DocumentReference, QuestionnaireResponse, Contract."),
}), { choices: { "topic[x]": ["topicCodeableConcept", "topicReference"], "legallyBinding[x]": ["legallyBindingAttachment", "legallyBindingReference"] } });

