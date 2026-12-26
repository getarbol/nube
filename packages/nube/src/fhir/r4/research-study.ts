// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { many, markdown, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Annotation,
  CodeableConcept,
  ContactDetail,
  Identifier,
  Period,
  Reference,
  RelatedArtifact,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Defined path through the study for a subject. */
export interface ResearchStudyArm extends BackboneElement {
  /** Label for study arm. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Categorization of study arm. */
  type?: CodeableConcept;
  /** Short explanation of study path. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
}
/** Defined path through the study for a subject. */
export const ResearchStudyArm: FhirSchema<ResearchStudyArm> = backbone(
  'ResearchStudyArm',
  'Defined path through the study for a subject.',
  () => ({
    name: one(string, 'Label for study arm.'),
    type: one(CodeableConcept, 'Categorization of study arm.'),
    description: one(string, 'Short explanation of study path.'),
  }),
  { required: ['name'] }
);

/** A goal for the study. */
export interface ResearchStudyObjective extends BackboneElement {
  /** Label for the objective. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** The kind of study objective. */
  type?: CodeableConcept;
}
/** A goal for the study. */
export const ResearchStudyObjective: FhirSchema<ResearchStudyObjective> = backbone(
  'ResearchStudyObjective',
  'A goal for the study.',
  () => ({
    name: one(string, 'Label for the objective.'),
    type: one(CodeableConcept, 'The kind of study objective.'),
  })
);

/** A process where a researcher or organization plans and then executes a series of steps intended to increase the field of healthcare-related knowledge. */
export interface ResearchStudy extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ResearchStudy';
  /** Business Identifier for study. */
  identifier?: Identifier[];
  /** Name for this study. */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Steps followed in executing study. Refers to: PlanDefinition. */
  protocol?: Reference[];
  /** Part of larger study. Refers to: ResearchStudy. */
  partOf?: Reference[];
  /** The current state of the study. */
  status:
    | 'active'
    | 'administratively-completed'
    | 'approved'
    | 'closed-to-accrual'
    | 'closed-to-accrual-and-intervention'
    | 'completed'
    | 'disapproved'
    | 'in-review'
    | 'temporarily-closed-to-accrual'
    | 'temporarily-closed-to-accrual-and-intervention'
    | 'withdrawn';
  /** The id and the extensions of status. */
  _status?: Element;
  /** The type of study based upon the intent of the study's activities. */
  primaryPurposeType?: CodeableConcept;
  /** The stage in the progression of a therapy from initial experimental use in humans in clinical trials to post-market evaluation. */
  phase?: CodeableConcept;
  /** Classifications for the study. */
  category?: CodeableConcept[];
  /** Drugs, devices, etc. under study. */
  focus?: CodeableConcept[];
  /** Condition being studied. */
  condition?: CodeableConcept[];
  /** Contact details for the study. */
  contact?: ContactDetail[];
  /** References and dependencies. */
  relatedArtifact?: RelatedArtifact[];
  /** Used to search for the study. */
  keyword?: CodeableConcept[];
  /** Geographic region(s) for study. */
  location?: CodeableConcept[];
  /** What this is study doing. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Inclusion & exclusion criteria. Refers to: Group. */
  enrollment?: Reference[];
  /** When the study began and ended. */
  period?: Period;
  /** Organization that initiates and is legally responsible for the study. Refers to: Organization. */
  sponsor?: Reference;
  /** Researcher who oversees multiple aspects of the study. Refers to: Practitioner, PractitionerRole. */
  principalInvestigator?: Reference;
  /** Facility where study activities are conducted. Refers to: Location. */
  site?: Reference[];
  /** A description and/or code explaining the premature termination of the study. */
  reasonStopped?: CodeableConcept;
  /** Comments made about the study. */
  note?: Annotation[];
  /** Defined path through the study for a subject. */
  arm?: ResearchStudyArm[];
  /** A goal for the study. */
  objective?: ResearchStudyObjective[];
}
/** A process where a researcher or organization plans and then executes a series of steps intended to increase the field of healthcare-related knowledge. */
export const ResearchStudy: FhirSchema<ResearchStudy> = domainResource(
  'ResearchStudy',
  'A process where a researcher or organization plans and then executes a series of steps intended to increase the field of healthcare-related knowledge.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for study.'),
    title: one(string, 'Name for this study.'),
    protocol: many(Reference, 'Steps followed in executing study. Refers to: PlanDefinition.'),
    partOf: many(Reference, 'Part of larger study. Refers to: ResearchStudy.'),
    status: one(
      oneOf(
        'active',
        'administratively-completed',
        'approved',
        'closed-to-accrual',
        'closed-to-accrual-and-intervention',
        'completed',
        'disapproved',
        'in-review',
        'temporarily-closed-to-accrual',
        'temporarily-closed-to-accrual-and-intervention',
        'withdrawn'
      ),
      'The current state of the study.'
    ),
    primaryPurposeType: one(
      CodeableConcept,
      "The type of study based upon the intent of the study's activities."
    ),
    phase: one(
      CodeableConcept,
      'The stage in the progression of a therapy from initial experimental use in humans in clinical trials to post-market evaluation.'
    ),
    category: many(CodeableConcept, 'Classifications for the study.'),
    focus: many(CodeableConcept, 'Drugs, devices, etc. under study.'),
    condition: many(CodeableConcept, 'Condition being studied.'),
    contact: many(ContactDetail, 'Contact details for the study.'),
    relatedArtifact: many(RelatedArtifact, 'References and dependencies.'),
    keyword: many(CodeableConcept, 'Used to search for the study.'),
    location: many(CodeableConcept, 'Geographic region(s) for study.'),
    description: one(markdown, 'What this is study doing.'),
    enrollment: many(Reference, 'Inclusion & exclusion criteria. Refers to: Group.'),
    period: one(Period, 'When the study began and ended.'),
    sponsor: one(
      Reference,
      'Organization that initiates and is legally responsible for the study. Refers to: Organization.'
    ),
    principalInvestigator: one(
      Reference,
      'Researcher who oversees multiple aspects of the study. Refers to: Practitioner, PractitionerRole.'
    ),
    site: many(Reference, 'Facility where study activities are conducted. Refers to: Location.'),
    reasonStopped: one(
      CodeableConcept,
      'A description and/or code explaining the premature termination of the study.'
    ),
    note: many(Annotation, 'Comments made about the study.'),
    arm: many(ResearchStudyArm, 'Defined path through the study for a subject.'),
    objective: many(ResearchStudyObjective, 'A goal for the study.'),
  }),
  { required: ['status'] }
);
