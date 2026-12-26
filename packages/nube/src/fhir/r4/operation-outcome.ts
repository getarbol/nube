// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept } from './datatypes';

/** A single issue associated with the action. */
export type OperationOutcomeIssue = R4.OperationOutcomeIssue;
export const OperationOutcomeIssue: FhirSchema<OperationOutcomeIssue> = backbone("OperationOutcomeIssue", "A single issue associated with the action.", () => ({
  severity: one(oneOf("fatal", "error", "warning", "information"), "Indicates whether the issue indicates a variation from successful processing."),
  code: one(oneOf("invalid", "structure", "required", "value", "invariant", "security", "login", "unknown", "expired", "forbidden", "suppressed", "processing", "not-supported", "duplicate", "multiple-matches", "not-found", "deleted", "too-long", "code-invalid", "extension", "too-costly", "business-rule", "conflict", "transient", "lock-error", "no-store", "exception", "timeout", "incomplete", "throttled", "informational"), "Error or warning code."),
  details: one(CodeableConcept, "Additional details about the error."),
  diagnostics: one(string, "Additional diagnostic information about the issue."),
  location: many(string, "Deprecated: Path of element(s) related to issue."),
  expression: many(string, "FHIRPath of element(s) related to issue."),
}), { required: ["severity", "code"] });

/** A collection of error, warning, or information messages that result from a system action. */
export type OperationOutcome = R4.OperationOutcome;
export const OperationOutcome: FhirSchema<OperationOutcome> = domainResource("OperationOutcome", "A collection of error, warning, or information messages that result from a system action.", () => ({
  issue: many(OperationOutcomeIssue, "A single issue associated with the action."),
}), { required: ["issue"] });

