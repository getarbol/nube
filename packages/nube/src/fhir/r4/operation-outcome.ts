// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept } from './datatypes';
import type { BackboneElement } from './extension';

/** A single issue associated with the action. */
export interface OperationOutcomeIssue extends BackboneElement {
  /** Indicates whether the issue indicates a variation from successful processing. */
  severity: 'fatal' | 'error' | 'warning' | 'information';
  /** The id and the extensions of severity. */
  _severity?: Element;
  /** Error or warning code. */
  code:
    | 'invalid'
    | 'structure'
    | 'required'
    | 'value'
    | 'invariant'
    | 'security'
    | 'login'
    | 'unknown'
    | 'expired'
    | 'forbidden'
    | 'suppressed'
    | 'processing'
    | 'not-supported'
    | 'duplicate'
    | 'multiple-matches'
    | 'not-found'
    | 'deleted'
    | 'too-long'
    | 'code-invalid'
    | 'extension'
    | 'too-costly'
    | 'business-rule'
    | 'conflict'
    | 'transient'
    | 'lock-error'
    | 'no-store'
    | 'exception'
    | 'timeout'
    | 'incomplete'
    | 'throttled'
    | 'informational';
  /** The id and the extensions of code. */
  _code?: Element;
  /** Additional details about the error. */
  details?: CodeableConcept;
  /** Additional diagnostic information about the issue. */
  diagnostics?: string;
  /** The id and the extensions of diagnostics. */
  _diagnostics?: Element;
  /** Deprecated: Path of element(s) related to issue. */
  location?: string[];
  /** The id and the extensions of location. */
  _location?: (Element | null)[];
  /** FHIRPath of element(s) related to issue. */
  expression?: string[];
  /** The id and the extensions of expression. */
  _expression?: (Element | null)[];
}
/** A single issue associated with the action. */
export const OperationOutcomeIssue: FhirSchema<OperationOutcomeIssue> = backbone(
  'OperationOutcomeIssue',
  'A single issue associated with the action.',
  () => ({
    severity: one(
      oneOf('fatal', 'error', 'warning', 'information'),
      'Indicates whether the issue indicates a variation from successful processing.'
    ),
    code: one(
      oneOf(
        'invalid',
        'structure',
        'required',
        'value',
        'invariant',
        'security',
        'login',
        'unknown',
        'expired',
        'forbidden',
        'suppressed',
        'processing',
        'not-supported',
        'duplicate',
        'multiple-matches',
        'not-found',
        'deleted',
        'too-long',
        'code-invalid',
        'extension',
        'too-costly',
        'business-rule',
        'conflict',
        'transient',
        'lock-error',
        'no-store',
        'exception',
        'timeout',
        'incomplete',
        'throttled',
        'informational'
      ),
      'Error or warning code.'
    ),
    details: one(CodeableConcept, 'Additional details about the error.'),
    diagnostics: one(string, 'Additional diagnostic information about the issue.'),
    location: many(string, 'Deprecated: Path of element(s) related to issue.'),
    expression: many(string, 'FHIRPath of element(s) related to issue.'),
  }),
  { required: ['severity', 'code'] }
);

/** A collection of error, warning, or information messages that result from a system action. */
export interface OperationOutcome extends DomainResource {
  /** Which resource it is. */
  resourceType: 'OperationOutcome';
  /** A single issue associated with the action. */
  issue: OperationOutcomeIssue[];
}
/** A collection of error, warning, or information messages that result from a system action. */
export const OperationOutcome: FhirSchema<OperationOutcome> = domainResource(
  'OperationOutcome',
  'A collection of error, warning, or information messages that result from a system action.',
  () => ({
    issue: many(OperationOutcomeIssue, 'A single issue associated with the action.'),
  }),
  { required: ['issue'] }
);
