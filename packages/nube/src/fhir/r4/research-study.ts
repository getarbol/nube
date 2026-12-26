// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { many, markdown, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, ContactDetail, Identifier, Period, Reference, RelatedArtifact } from './datatypes';

/** Defined path through the study for a subject. */
export type ResearchStudyArm = R4.ResearchStudyArm;
export const ResearchStudyArm: FhirSchema<ResearchStudyArm> = backbone("ResearchStudyArm", "Defined path through the study for a subject.", () => ({
  name: one(string, "Label for study arm."),
  type: one(CodeableConcept, "Categorization of study arm."),
  description: one(string, "Short explanation of study path."),
}), { required: ["name"] });

/** A goal for the study. */
export type ResearchStudyObjective = R4.ResearchStudyObjective;
export const ResearchStudyObjective: FhirSchema<ResearchStudyObjective> = backbone("ResearchStudyObjective", "A goal for the study.", () => ({
  name: one(string, "Label for the objective."),
  type: one(CodeableConcept, "The kind of study objective."),
}));

/** A process where a researcher or organization plans and then executes a series of steps intended to increase the field of healthcare-related knowledge. */
export type ResearchStudy = R4.ResearchStudy;
export const ResearchStudy: FhirSchema<ResearchStudy> = domainResource("ResearchStudy", "A process where a researcher or organization plans and then executes a series of steps intended to increase the field of healthcare-related knowledge.", () => ({
  identifier: many(Identifier, "Business Identifier for study."),
  title: one(string, "Name for this study."),
  protocol: many(Reference, "Steps followed in executing study. Refers to: PlanDefinition."),
  partOf: many(Reference, "Part of larger study. Refers to: ResearchStudy."),
  status: one(oneOf("active", "administratively-completed", "approved", "closed-to-accrual", "closed-to-accrual-and-intervention", "completed", "disapproved", "in-review", "temporarily-closed-to-accrual", "temporarily-closed-to-accrual-and-intervention", "withdrawn"), "The current state of the study."),
  primaryPurposeType: one(CodeableConcept, "The type of study based upon the intent of the study's activities."),
  phase: one(CodeableConcept, "The stage in the progression of a therapy from initial experimental use in humans in clinical trials to post-market evaluation."),
  category: many(CodeableConcept, "Classifications for the study."),
  focus: many(CodeableConcept, "Drugs, devices, etc. under study."),
  condition: many(CodeableConcept, "Condition being studied."),
  contact: many(ContactDetail, "Contact details for the study."),
  relatedArtifact: many(RelatedArtifact, "References and dependencies."),
  keyword: many(CodeableConcept, "Used to search for the study."),
  location: many(CodeableConcept, "Geographic region(s) for study."),
  description: one(markdown, "What this is study doing."),
  enrollment: many(Reference, "Inclusion & exclusion criteria. Refers to: Group."),
  period: one(Period, "When the study began and ended."),
  sponsor: one(Reference, "Organization that initiates and is legally responsible for the study. Refers to: Organization."),
  principalInvestigator: one(Reference, "Researcher who oversees multiple aspects of the study. Refers to: Practitioner, PractitionerRole."),
  site: many(Reference, "Facility where study activities are conducted. Refers to: Location."),
  reasonStopped: one(CodeableConcept, "A description and/or code explaining the premature termination of the study."),
  note: many(Annotation, "Comments made about the study."),
  arm: many(ResearchStudyArm, "Defined path through the study for a subject."),
  objective: many(ResearchStudyObjective, "A goal for the study."),
}), { required: ["status"] });

