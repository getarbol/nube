// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { Identifier, Period, Reference } from './datatypes';

/** A physical entity which is the primary unit of operational and/or administrative interest in a study. */
export type ResearchSubject = R4.ResearchSubject;
export const ResearchSubject: FhirSchema<ResearchSubject> = domainResource("ResearchSubject", "A physical entity which is the primary unit of operational and/or administrative interest in a study.", () => ({
  identifier: many(Identifier, "Business Identifier for research subject in a study."),
  status: one(oneOf("candidate", "eligible", "follow-up", "ineligible", "not-registered", "off-study", "on-study", "on-study-intervention", "on-study-observation", "pending-on-study", "potential-candidate", "screening", "withdrawn"), "The current state of the subject."),
  period: one(Period, "Start and end of participation."),
  study: one(Reference, "Study subject is part of. Refers to: ResearchStudy."),
  individual: one(Reference, "Who is part of study. Refers to: Patient."),
  assignedArm: one(string, "What path should be followed."),
  actualArm: one(string, "What path was followed."),
  consent: one(Reference, "Agreement to participate in study. Refers to: Consent."),
}), { required: ["status", "study", "individual"] });

