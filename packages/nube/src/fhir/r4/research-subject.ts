// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Identifier, Period, Reference } from './datatypes';

/** A physical entity which is the primary unit of operational and/or administrative interest in a study. */
export interface ResearchSubject extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ResearchSubject';
  /** Business Identifier for research subject in a study. */
  identifier?: Identifier[];
  /** The current state of the subject. */
  status:
    | 'candidate'
    | 'eligible'
    | 'follow-up'
    | 'ineligible'
    | 'not-registered'
    | 'off-study'
    | 'on-study'
    | 'on-study-intervention'
    | 'on-study-observation'
    | 'pending-on-study'
    | 'potential-candidate'
    | 'screening'
    | 'withdrawn';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Start and end of participation. */
  period?: Period;
  /** Study subject is part of. Refers to: ResearchStudy. */
  study: Reference;
  /** Who is part of study. Refers to: Patient. */
  individual: Reference;
  /** What path should be followed. */
  assignedArm?: string;
  /** The id and the extensions of assignedArm. */
  _assignedArm?: Element;
  /** What path was followed. */
  actualArm?: string;
  /** The id and the extensions of actualArm. */
  _actualArm?: Element;
  /** Agreement to participate in study. Refers to: Consent. */
  consent?: Reference;
}
/** A physical entity which is the primary unit of operational and/or administrative interest in a study. */
export const ResearchSubject: FhirSchema<ResearchSubject> = domainResource(
  'ResearchSubject',
  'A physical entity which is the primary unit of operational and/or administrative interest in a study.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for research subject in a study.'),
    status: one(
      oneOf(
        'candidate',
        'eligible',
        'follow-up',
        'ineligible',
        'not-registered',
        'off-study',
        'on-study',
        'on-study-intervention',
        'on-study-observation',
        'pending-on-study',
        'potential-candidate',
        'screening',
        'withdrawn'
      ),
      'The current state of the subject.'
    ),
    period: one(Period, 'Start and end of participation.'),
    study: one(Reference, 'Study subject is part of. Refers to: ResearchStudy.'),
    individual: one(Reference, 'Who is part of study. Refers to: Patient.'),
    assignedArm: one(string, 'What path should be followed.'),
    actualArm: one(string, 'What path was followed.'),
    consent: one(Reference, 'Agreement to participate in study. Refers to: Consent.'),
  }),
  { required: ['status', 'study', 'individual'] }
);
