// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { date, dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Reference, Signature, Timing } from './datatypes';
import type { BackboneElement } from './extension';

/** Information about the primary source(s) involved in validation. */
export interface VerificationResultPrimarySource extends BackboneElement {
  /** Reference to the primary source. Refers to: Organization, Practitioner, PractitionerRole. */
  who?: Reference;
  /** Type of primary source (License Board; Primary Education; Continuing Education; Postal Service; Relationship owner; Registration Authority; legal source; issuing source; authoritative source). */
  type?: CodeableConcept[];
  /** Method for exchanging information with the primary source. */
  communicationMethod?: CodeableConcept[];
  /** Status of the validation of the target against the primary source (successful; failed; unknown). */
  validationStatus?: CodeableConcept;
  /** When the target was validated against the primary source. */
  validationDate?: string;
  /** The id and the extensions of validationDate. */
  _validationDate?: Element;
  /** Ability of the primary source to push updates/alerts (yes; no; undetermined). */
  canPushUpdates?: CodeableConcept;
  /** Type of alerts/updates the primary source can send (specific requested changes; any changes; as defined by source). */
  pushTypeAvailable?: CodeableConcept[];
}
/** Information about the primary source(s) involved in validation. */
export const VerificationResultPrimarySource: FhirSchema<VerificationResultPrimarySource> = backbone(
  'VerificationResultPrimarySource',
  'Information about the primary source(s) involved in validation.',
  () => ({
    who: one(
      Reference,
      'Reference to the primary source. Refers to: Organization, Practitioner, PractitionerRole.'
    ),
    type: many(
      CodeableConcept,
      'Type of primary source (License Board; Primary Education; Continuing Education; Postal Service; Relationship owner; Registration Authority; legal source; issuing source; authoritative source).'
    ),
    communicationMethod: many(CodeableConcept, 'Method for exchanging information with the primary source.'),
    validationStatus: one(
      CodeableConcept,
      'Status of the validation of the target against the primary source (successful; failed; unknown).'
    ),
    validationDate: one(dateTime, 'When the target was validated against the primary source.'),
    canPushUpdates: one(
      CodeableConcept,
      'Ability of the primary source to push updates/alerts (yes; no; undetermined).'
    ),
    pushTypeAvailable: many(
      CodeableConcept,
      'Type of alerts/updates the primary source can send (specific requested changes; any changes; as defined by source).'
    ),
  })
);

/** Information about the entity attesting to information. */
export interface VerificationResultAttestation extends BackboneElement {
  /** The individual or organization attesting to information. Refers to: Practitioner, PractitionerRole, Organization. */
  who?: Reference;
  /** When the who is asserting on behalf of another (organization or individual). Refers to: Organization, Practitioner, PractitionerRole. */
  onBehalfOf?: Reference;
  /** The method by which attested information was submitted/retrieved. */
  communicationMethod?: CodeableConcept;
  /** The date the information was attested to. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** A digital identity certificate associated with the attestation source. */
  sourceIdentityCertificate?: string;
  /** The id and the extensions of sourceIdentityCertificate. */
  _sourceIdentityCertificate?: Element;
  /** A digital identity certificate associated with the proxy entity submitting attested information on behalf of the attestation source. */
  proxyIdentityCertificate?: string;
  /** The id and the extensions of proxyIdentityCertificate. */
  _proxyIdentityCertificate?: Element;
  /** Proxy signature. */
  proxySignature?: Signature;
  /** Attester signature. */
  sourceSignature?: Signature;
}
/** Information about the entity attesting to information. */
export const VerificationResultAttestation: FhirSchema<VerificationResultAttestation> = backbone(
  'VerificationResultAttestation',
  'Information about the entity attesting to information.',
  () => ({
    who: one(
      Reference,
      'The individual or organization attesting to information. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    onBehalfOf: one(
      Reference,
      'When the who is asserting on behalf of another (organization or individual). Refers to: Organization, Practitioner, PractitionerRole.'
    ),
    communicationMethod: one(
      CodeableConcept,
      'The method by which attested information was submitted/retrieved.'
    ),
    date: one(date, 'The date the information was attested to.'),
    sourceIdentityCertificate: one(
      string,
      'A digital identity certificate associated with the attestation source.'
    ),
    proxyIdentityCertificate: one(
      string,
      'A digital identity certificate associated with the proxy entity submitting attested information on behalf of the attestation source.'
    ),
    proxySignature: one(Signature, 'Proxy signature.'),
    sourceSignature: one(Signature, 'Attester signature.'),
  })
);

/** Information about the entity validating information. */
export interface VerificationResultValidator extends BackboneElement {
  /** Reference to the organization validating information. Refers to: Organization. */
  organization: Reference;
  /** A digital identity certificate associated with the validator. */
  identityCertificate?: string;
  /** The id and the extensions of identityCertificate. */
  _identityCertificate?: Element;
  /** Validator signature. */
  attestationSignature?: Signature;
}
/** Information about the entity validating information. */
export const VerificationResultValidator: FhirSchema<VerificationResultValidator> = backbone(
  'VerificationResultValidator',
  'Information about the entity validating information.',
  () => ({
    organization: one(
      Reference,
      'Reference to the organization validating information. Refers to: Organization.'
    ),
    identityCertificate: one(string, 'A digital identity certificate associated with the validator.'),
    attestationSignature: one(Signature, 'Validator signature.'),
  }),
  { required: ['organization'] }
);

/** Describes validation requirements, source(s), status and dates for one or more elements. */
export interface VerificationResult extends DomainResource {
  /** Which resource it is. */
  resourceType: 'VerificationResult';
  /** A resource that was validated. */
  target?: Reference[];
  /** The fhirpath location(s) within the resource that was validated. */
  targetLocation?: string[];
  /** The id and the extensions of targetLocation. */
  _targetLocation?: (Element | null)[];
  /** The frequency with which the target must be validated (none; initial; periodic). */
  need?: CodeableConcept;
  /** The validation status of the target (attested; validated; in process; requires revalidation; validation failed; revalidation failed). */
  status: 'attested' | 'validated' | 'in-process' | 'req-revalid' | 'val-fail' | 'reval-fail';
  /** The id and the extensions of status. */
  _status?: Element;
  /** When the validation status was updated. */
  statusDate?: string;
  /** The id and the extensions of statusDate. */
  _statusDate?: Element;
  /** What the target is validated against (nothing; primary source; multiple sources). */
  validationType?: CodeableConcept;
  /** The primary process by which the target is validated (edit check; value set; primary source; multiple sources; standalone; in context). */
  validationProcess?: CodeableConcept[];
  /** Frequency of revalidation. */
  frequency?: Timing;
  /** The date/time validation was last completed (including failed validations). */
  lastPerformed?: string;
  /** The id and the extensions of lastPerformed. */
  _lastPerformed?: Element;
  /** The date when target is next validated, if appropriate. */
  nextScheduled?: string;
  /** The id and the extensions of nextScheduled. */
  _nextScheduled?: Element;
  /** The result if validation fails (fatal; warning; record only; none). */
  failureAction?: CodeableConcept;
  /** Information about the primary source(s) involved in validation. */
  primarySource?: VerificationResultPrimarySource[];
  /** Information about the entity attesting to information. */
  attestation?: VerificationResultAttestation;
  /** Information about the entity validating information. */
  validator?: VerificationResultValidator[];
}
/** Describes validation requirements, source(s), status and dates for one or more elements. */
export const VerificationResult: FhirSchema<VerificationResult> = domainResource(
  'VerificationResult',
  'Describes validation requirements, source(s), status and dates for one or more elements.',
  () => ({
    target: many(Reference, 'A resource that was validated.'),
    targetLocation: many(string, 'The fhirpath location(s) within the resource that was validated.'),
    need: one(
      CodeableConcept,
      'The frequency with which the target must be validated (none; initial; periodic).'
    ),
    status: one(
      oneOf('attested', 'validated', 'in-process', 'req-revalid', 'val-fail', 'reval-fail'),
      'The validation status of the target (attested; validated; in process; requires revalidation; validation failed; revalidation failed).'
    ),
    statusDate: one(dateTime, 'When the validation status was updated.'),
    validationType: one(
      CodeableConcept,
      'What the target is validated against (nothing; primary source; multiple sources).'
    ),
    validationProcess: many(
      CodeableConcept,
      'The primary process by which the target is validated (edit check; value set; primary source; multiple sources; standalone; in context).'
    ),
    frequency: one(Timing, 'Frequency of revalidation.'),
    lastPerformed: one(
      dateTime,
      'The date/time validation was last completed (including failed validations).'
    ),
    nextScheduled: one(date, 'The date when target is next validated, if appropriate.'),
    failureAction: one(
      CodeableConcept,
      'The result if validation fails (fatal; warning; record only; none).'
    ),
    primarySource: many(
      VerificationResultPrimarySource,
      'Information about the primary source(s) involved in validation.'
    ),
    attestation: one(VerificationResultAttestation, 'Information about the entity attesting to information.'),
    validator: many(VerificationResultValidator, 'Information about the entity validating information.'),
  }),
  { required: ['status'] }
);
