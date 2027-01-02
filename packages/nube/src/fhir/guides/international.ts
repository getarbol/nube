/**
 * The International Patient Summary (IPS), the document a person takes to another country, as HL7 asks for it, and its profiles.
 *
 * Written by scripts/generate-guides.ts from version 2.0.1 (HL7, CC0 1.0): its rules, codes, addresses and titles, and none of its descriptions. Edit the script, not this file.
 */
import type { FhirResource, RelatedPerson } from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { AllergyIntolerance } from '../r4/allergy-intolerance';
import { CarePlan } from '../r4/care-plan';
import { ClinicalImpression } from '../r4/clinical-impression';
import { Composition } from '../r4/composition';
import { Condition } from '../r4/condition';
import { Consent } from '../r4/consent';
import { Device } from '../r4/device';
import { DeviceUseStatement } from '../r4/device-use-statement';
import { DiagnosticReport } from '../r4/diagnostic-report';
import { DocumentReference } from '../r4/document-reference';
import { Flag } from '../r4/flag';
import { ImagingStudy } from '../r4/imaging-study';
import { Immunization } from '../r4/immunization';
import { ImmunizationRecommendation } from '../r4/immunization-recommendation';
import { Medication } from '../r4/medication';
import { MedicationRequest } from '../r4/medication-request';
import { MedicationStatement } from '../r4/medication-statement';
import { Observation } from '../r4/observation';
import { Organization } from '../r4/organization';
import { Patient } from '../r4/patient';
import { Practitioner } from '../r4/practitioner';
import { PractitionerRole } from '../r4/practitioner-role';
import { Procedure } from '../r4/procedure';
import { Specimen } from '../r4/specimen';
import { defineDocument } from './document/document';
import type { DocumentParts, DocumentSchema } from './document/parts';
import { defineProfile } from './profile';
import { ABSENT, fixed, REQUIRED } from './rules';
import type { ElementRule } from './rules';
import type { EmptyReason } from './section';
import { VitalSigns } from './vital-signs';

const extensionNoteRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/StructureDefinition/note') } };
const extensionIndividualGenderIdentityRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/StructureDefinition/individual-genderIdentity') } };
const extensionIndividualPronounsRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/StructureDefinition/individual-pronouns') } };
const extensionAllergyintoleranceAbatementRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/StructureDefinition/allergyintolerance-abatement') } };
const extensionFlagPriorityRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/StructureDefinition/flag-priority') } };
const codesEddMethodUvIps = [
  ['11778-8', 'Delivery date Estimated'],
  ['11779-6', 'Delivery date Estimated from last menstrual period'],
  ['11780-4', 'Delivery date Estimated from ovulation date'],
] as const;
const codesPregnanciesSummaryUvIps = [
  ['11636-8', '[#] Births.live'],
  ['11637-6', '[#] Births.preterm'],
  ['11638-4', '[#] Births.still living'],
  ['11639-2', '[#] Births.term'],
  ['11640-0', '[#] Births total'],
  ['11612-9', '[#] Abortions'],
  ['11613-7', '[#] Abortions.induced'],
  ['11614-5', '[#] Abortions.spontaneous'],
  ['33065-4', '[#] Ectopic pregnancy'],
] as const;
const subjectRule: ElementRule = { min: 1, targets: ['PatientIPS'], parts: { reference: REQUIRED } };
const extensionRule: ElementRule = { list: true, slices: { 'section-note': { from: extensionNoteRule } } };
const authorRule: ElementRule = { list: true, targets: ['Practitioner', 'PractitionerRole', 'Device', 'Patient', 'RelatedPerson', 'Organization'] };
/** `Composition` as `Composition-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Composition-uv-ips. */
export type CompositionIPS = Composition;
export const CompositionIPS: FhirSchema<CompositionIPS> = defineProfile(Composition, {
  name: 'CompositionIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Composition-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    type: fixed({ coding: [{ system: 'http://loinc.org', code: '60591-5' }] }),
    subject: subjectRule,
    encounter: { targets: ['Encounter'] },
    date: REQUIRED,
    author: { list: true, min: 1, targets: ['Practitioner', 'PractitionerRole', 'Device', 'Patient', 'RelatedPerson', 'Organization'] },
    title: REQUIRED,
    attester: { list: true, parts: { mode: REQUIRED, party: { targets: ['Patient', 'RelatedPerson', 'Practitioner', 'PractitionerRole', 'Organization'] } } },
    custodian: { targets: ['Organization'] },
    relatesTo: { list: true, parts: { code: REQUIRED, 'target[x]': { min: 1, targets: ['Composition', 'CompositionIPS'] } } },
    event: {
      list: true,
      slices: {
        careProvisioningEvent: {
          max: 1,
          parts: { code: { list: true, min: 1, max: 1, only: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-ActClass', code: 'PCPR' }] } } },
        },
      },
    },
    section: {
      list: true,
      min: 3,
      parts: { extension: extensionRule, title: REQUIRED, code: REQUIRED, author: authorRule, text: REQUIRED, section: ABSENT },
      slices: {
        sectionProblems: {
          min: 1,
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '11450-4' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: { list: true, targets: ['Condition', 'DocumentReference'], slices: { problem: { targets: ['ConditionIPS'] } } },
          },
        },
        sectionAllergies: {
          min: 1,
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '48765-2' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: { list: true, targets: ['AllergyIntolerance', 'DocumentReference'], slices: { allergyOrIntolerance: { targets: ['AllergyIntoleranceIPS'] } } },
          },
        },
        sectionMedications: {
          min: 1,
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '10160-0' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: {
              list: true,
              targets: ['MedicationStatement', 'MedicationRequest', 'MedicationAdministration', 'MedicationDispense', 'DocumentReference'],
              slices: { medicationStatementOrRequest: { targets: ['MedicationStatementIPS', 'MedicationRequestIPS'] } },
            },
          },
        },
        sectionImmunizations: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '11369-6' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: { list: true, targets: ['Immunization', 'DocumentReference'], slices: { immunization: { targets: ['ImmunizationIPS'] } } },
          },
        },
        sectionResults: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '30954-2' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: {
              list: true,
              targets: ['Observation', 'DiagnosticReport', 'DocumentReference'],
              slices: {
                'results-observation-laboratory-pathology': { targets: ['ObservationResultsLaboratoryPathologyIPS'] },
                'results-observation-radiology': { targets: ['ObservationResultsRadiologyIPS'] },
                'results-diagnosticReport': { targets: ['DiagnosticReportIPS'] },
              },
            },
          },
        },
        sectionProceduresHx: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '47519-4' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: { list: true, targets: ['Procedure', 'DocumentReference'], slices: { procedure: { targets: ['ProcedureIPS'] } } },
          },
        },
        sectionMedicalDevices: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '46264-8' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: { list: true, targets: ['DeviceUseStatement', 'DocumentReference'], slices: { deviceStatement: { targets: ['DeviceUseStatementIPS'] } } },
          },
        },
        sectionAdvanceDirectives: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '42348-3' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: { list: true, targets: ['Consent', 'DocumentReference'], slices: { advanceDirectivesConsent: { targets: ['Consent'] } } },
          },
        },
        sectionAlerts: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '104605-1' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: { list: true, targets: ['Flag', 'DocumentReference'], slices: { alertsFlag: { targets: ['FlagAlertIPS'] } } },
          },
        },
        sectionFunctionalStatus: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '47420-5' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: {
              list: true,
              targets: ['Condition', 'ClinicalImpression', 'DocumentReference'],
              slices: { disability: { targets: ['ConditionIPS'] }, functionalAssessment: { targets: ['ClinicalImpression'] } },
            },
          },
        },
        sectionPastProblems: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '11348-0' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: { list: true, targets: ['Condition', 'DocumentReference'], slices: { pastProblem: { targets: ['ConditionIPS'] } } },
          },
        },
        sectionPregnancyHx: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '10162-6' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: {
              list: true,
              targets: ['Observation', 'DocumentReference'],
              slices: { pregnancyStatus: { targets: ['ObservationPregnancyStatusIPS'] }, pregnancyOutcome: { targets: ['ObservationPregnancyOutcomeIPS'] } },
            },
          },
        },
        sectionPatientStory: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '81338-6' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
          },
        },
        sectionPlanOfCare: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '18776-5' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: {
              list: true,
              targets: ['CarePlan', 'ImmunizationRecommendation', 'DocumentReference'],
              slices: { carePlan: { targets: ['CarePlan'] }, immunizationRecommendation: { targets: ['ImmunizationRecommendation'] } },
            },
          },
        },
        sectionSocialHistory: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '29762-2' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: {
              list: true,
              targets: ['Observation', 'DocumentReference'],
              slices: { smokingTobaccoUse: { max: 1, targets: ['ObservationTobaccoUseIPS'] }, alcoholUse: { max: 1, targets: ['ObservationAlcoholUseIPS'] } },
            },
          },
        },
        sectionVitalSigns: {
          max: 1,
          parts: {
            extension: extensionRule,
            title: REQUIRED,
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '8716-3' }] }),
            author: authorRule,
            text: REQUIRED,
            section: ABSENT,
            entry: { list: true, targets: ['Observation', 'DocumentReference'], slices: { vitalSign: { targets: ['VitalSigns'] } } },
          },
        },
      },
    },
  },
});
/** `Patient` as `Patient-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Patient-uv-ips. */
export type PatientIPS = Patient;
export const PatientIPS: FhirSchema<PatientIPS> = defineProfile(Patient, {
  name: 'PatientIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Patient-uv-ips',
  parts: {
    extension: { list: true, slices: { genderIdentity: { from: extensionIndividualGenderIdentityRule }, personalPronouns: { from: extensionIndividualPronounsRule } } },
    name: { list: true, min: 1 },
    birthDate: REQUIRED,
    communication: { list: true, parts: { language: REQUIRED } },
    link: { list: true, modifies: true, parts: { other: REQUIRED, type: REQUIRED } },
  },
});
/** `AllergyIntolerance` as `AllergyIntolerance-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/AllergyIntolerance-uv-ips. */
export type AllergyIntoleranceIPS = AllergyIntolerance;
export const AllergyIntoleranceIPS: FhirSchema<AllergyIntoleranceIPS> = defineProfile(AllergyIntolerance, {
  name: 'AllergyIntoleranceIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/AllergyIntolerance-uv-ips',
  parts: {
    extension: { list: true, slices: { abatement: { from: extensionAllergyintoleranceAbatementRule, max: 1 } } },
    code: REQUIRED,
    patient: subjectRule,
    reaction: { list: true, parts: { manifestation: { list: true, min: 1 } } },
  },
});
/** `Condition` as `Condition-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Condition-uv-ips. */
export type ConditionIPS = Condition;
export const ConditionIPS: FhirSchema<ConditionIPS> = defineProfile(Condition, {
  name: 'ConditionIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Condition-uv-ips',
  parts: { code: REQUIRED, subject: subjectRule },
});
/** `DeviceUseStatement` as `DeviceUseStatement-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/DeviceUseStatement-uv-ips. */
export type DeviceUseStatementIPS = DeviceUseStatement;
export const DeviceUseStatementIPS: FhirSchema<DeviceUseStatementIPS> = defineProfile(DeviceUseStatement, {
  name: 'DeviceUseStatementIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/DeviceUseStatement-uv-ips',
  parts: { status: { min: 1, modifies: true }, subject: subjectRule, 'timing[x]': { min: 1, types: ['Period', 'DateTime'] }, device: { min: 1, targets: ['DeviceIPS'] } },
});
/** `DiagnosticReport` as `DiagnosticReport-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/DiagnosticReport-uv-ips. */
export type DiagnosticReportIPS = DiagnosticReport;
export const DiagnosticReportIPS: FhirSchema<DiagnosticReportIPS> = defineProfile(DiagnosticReport, {
  name: 'DiagnosticReportIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/DiagnosticReport-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: REQUIRED,
    subject: subjectRule,
    'effective[x]': REQUIRED,
    performer: { list: true, targets: ['PractitionerIPS', 'PractitionerRoleIPS', 'OrganizationIPS'] },
    specimen: { list: true, targets: ['SpecimenIPS'] },
    result: { list: true, slices: { 'observation-results': { targets: ['ObservationResultsLaboratoryPathologyIPS', 'ObservationResultsRadiologyIPS'] } } },
    media: { list: true, parts: { link: REQUIRED } },
  },
});
/** `Flag` as `Flag-alert-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Flag-alert-uv-ips. */
export type FlagAlertIPS = Flag;
export const FlagAlertIPS: FhirSchema<FlagAlertIPS> = defineProfile(Flag, {
  name: 'FlagAlertIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Flag-alert-uv-ips',
  parts: {
    extension: { list: true, slices: { 'flag-priority': { from: extensionFlagPriorityRule, max: 1 } } },
    status: { min: 1, only: 'active', modifies: true },
    code: REQUIRED,
    subject: { min: 1, parts: { reference: REQUIRED } },
  },
});
/** `ImagingStudy` as `ImagingStudy-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/ImagingStudy-uv-ips. */
export type ImagingStudyIPS = ImagingStudy;
export const ImagingStudyIPS: FhirSchema<ImagingStudyIPS> = defineProfile(ImagingStudy, {
  name: 'ImagingStudyIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/ImagingStudy-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    subject: subjectRule,
    series: {
      list: true,
      parts: { uid: REQUIRED, modality: REQUIRED, performer: { list: true, parts: { actor: REQUIRED } }, instance: { list: true, parts: { uid: REQUIRED, sopClass: REQUIRED } } },
    },
  },
});
/** `Immunization` as `Immunization-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Immunization-uv-ips. */
export type ImmunizationIPS = Immunization;
export const ImmunizationIPS: FhirSchema<ImmunizationIPS> = defineProfile(Immunization, {
  name: 'ImmunizationIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Immunization-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    vaccineCode: REQUIRED,
    patient: subjectRule,
    'occurrence[x]': REQUIRED,
    performer: { list: true, parts: { actor: REQUIRED } },
    protocolApplied: { list: true, parts: { 'doseNumber[x]': REQUIRED } },
  },
});
/** `Medication` as `Medication-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Medication-uv-ips. */
export type MedicationIPS = Medication;
export const MedicationIPS: FhirSchema<MedicationIPS> = defineProfile(Medication, {
  name: 'MedicationIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Medication-uv-ips',
  parts: { code: REQUIRED, ingredient: { list: true, parts: { 'item[x]': REQUIRED } } },
});
/** `MedicationRequest` as `MedicationRequest-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/MedicationRequest-uv-ips. */
export type MedicationRequestIPS = MedicationRequest;
export const MedicationRequestIPS: FhirSchema<MedicationRequestIPS> = defineProfile(MedicationRequest, {
  name: 'MedicationRequestIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/MedicationRequest-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    intent: { min: 1, modifies: true },
    doNotPerform: { only: false, modifies: true },
    'medication[x]': { min: 1, targets: ['MedicationIPS'] },
    subject: subjectRule,
    substitution: { parts: { 'allowed[x]': REQUIRED } },
  },
});
/** `MedicationStatement` as `MedicationStatement-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/MedicationStatement-uv-ips. */
export type MedicationStatementIPS = MedicationStatement;
export const MedicationStatementIPS: FhirSchema<MedicationStatementIPS> = defineProfile(MedicationStatement, {
  name: 'MedicationStatementIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/MedicationStatement-uv-ips',
  parts: { status: { min: 1, modifies: true }, 'medication[x]': { min: 1, targets: ['MedicationIPS'] }, subject: subjectRule, 'effective[x]': REQUIRED },
});
/** `Practitioner` as `Practitioner-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Practitioner-uv-ips. */
export type PractitionerIPS = Practitioner;
export const PractitionerIPS: FhirSchema<PractitionerIPS> = defineProfile(Practitioner, {
  name: 'PractitionerIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Practitioner-uv-ips',
  parts: { name: { list: true, min: 1 }, qualification: { list: true, parts: { code: REQUIRED } } },
});
/** `PractitionerRole` as `PractitionerRole-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/PractitionerRole-uv-ips. */
export type PractitionerRoleIPS = PractitionerRole;
export const PractitionerRoleIPS: FhirSchema<PractitionerRoleIPS> = defineProfile(PractitionerRole, {
  name: 'PractitionerRoleIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/PractitionerRole-uv-ips',
  parts: { practitioner: { targets: ['PractitionerIPS'] }, organization: { targets: ['OrganizationIPS'] }, notAvailable: { list: true, parts: { description: REQUIRED } } },
});
/** `Procedure` as `Procedure-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Procedure-uv-ips. */
export type ProcedureIPS = Procedure;
export const ProcedureIPS: FhirSchema<ProcedureIPS> = defineProfile(Procedure, {
  name: 'ProcedureIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Procedure-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: REQUIRED,
    subject: subjectRule,
    'performed[x]': REQUIRED,
    performer: {
      list: true,
      parts: {
        actor: { min: 1, targets: ['PatientIPS', 'DeviceObserverIPS', 'PractitionerIPS', 'PractitionerRoleIPS', 'OrganizationIPS'] },
        onBehalfOf: { targets: ['OrganizationIPS'] },
      },
    },
    focalDevice: { list: true, parts: { manipulated: REQUIRED } },
  },
});
/** `Observation` as `Observation-pregnancy-edd-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-edd-uv-ips. */
export type ObservationPregnancyEddIPS = Observation;
export const ObservationPregnancyEddIPS: FhirSchema<ObservationPregnancyEddIPS> = defineProfile(Observation, {
  name: 'ObservationPregnancyEddIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-edd-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: { min: 1, codes: codesEddMethodUvIps },
    subject: subjectRule,
    'effective[x]': { min: 1, types: ['DateTime'] },
    bodySite: ABSENT,
    method: ABSENT,
    specimen: ABSENT,
    device: ABSENT,
    referenceRange: ABSENT,
    component: ABSENT,
  },
});
/** `Observation` as `Observation-pregnancy-outcome-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-outcome-uv-ips. */
export type ObservationPregnancyOutcomeIPS = Observation;
export const ObservationPregnancyOutcomeIPS: FhirSchema<ObservationPregnancyOutcomeIPS> = defineProfile(Observation, {
  name: 'ObservationPregnancyOutcomeIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-outcome-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: { min: 1, codes: codesPregnanciesSummaryUvIps },
    subject: subjectRule,
    'effective[x]': { min: 1, types: ['DateTime'] },
    bodySite: ABSENT,
    specimen: ABSENT,
    device: ABSENT,
    referenceRange: ABSENT,
    component: ABSENT,
  },
});
/** `Observation` as `Observation-pregnancy-status-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-status-uv-ips. */
export type ObservationPregnancyStatusIPS = Observation;
export const ObservationPregnancyStatusIPS: FhirSchema<ObservationPregnancyStatusIPS> = defineProfile(Observation, {
  name: 'ObservationPregnancyStatusIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-status-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '82810-3' }] }),
    subject: subjectRule,
    'effective[x]': { min: 1, types: ['DateTime'] },
    bodySite: ABSENT,
    specimen: ABSENT,
    device: ABSENT,
    referenceRange: ABSENT,
    hasMember: { list: true, targets: ['ObservationPregnancyEddIPS'], parts: { reference: REQUIRED } },
    component: ABSENT,
  },
});
/** `Observation` as `Observation-alcoholuse-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-alcoholuse-uv-ips. */
export type ObservationAlcoholUseIPS = Observation;
export const ObservationAlcoholUseIPS: FhirSchema<ObservationAlcoholUseIPS> = defineProfile(Observation, {
  name: 'ObservationAlcoholUseIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-alcoholuse-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '74013-4' }] }),
    subject: subjectRule,
    'effective[x]': { min: 1, types: ['DateTime'] },
    component: ABSENT,
  },
});
/** `Observation` as `Observation-tobaccouse-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-tobaccouse-uv-ips. */
export type ObservationTobaccoUseIPS = Observation;
export const ObservationTobaccoUseIPS: FhirSchema<ObservationTobaccoUseIPS> = defineProfile(Observation, {
  name: 'ObservationTobaccoUseIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-tobaccouse-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '72166-2' }] }),
    subject: subjectRule,
    'effective[x]': { min: 1, types: ['DateTime'] },
    component: ABSENT,
  },
});
const performerRule: ElementRule = { list: true, min: 1, targets: ['PractitionerIPS', 'PractitionerRoleIPS', 'OrganizationIPS', 'PatientIPS'] };
/** `Observation` as `Observation-results-laboratory-pathology-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-laboratory-pathology-uv-ips. */
export type ObservationResultsLaboratoryPathologyIPS = Observation;
export const ObservationResultsLaboratoryPathologyIPS: FhirSchema<ObservationResultsLaboratoryPathologyIPS> = defineProfile(Observation, {
  name: 'ObservationResultsLaboratoryPathologyIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-laboratory-pathology-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: { laboratory: { min: 1, max: 1, only: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'laboratory' }] } } },
    },
    code: REQUIRED,
    subject: subjectRule,
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    specimen: { targets: ['SpecimenIPS'] },
    hasMember: { list: true, targets: ['ObservationResultsLaboratoryPathologyIPS'] },
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `Observation-results-radiology-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-radiology-uv-ips. */
export type ObservationResultsRadiologyIPS = Observation;
export const ObservationResultsRadiologyIPS: FhirSchema<ObservationResultsRadiologyIPS> = defineProfile(Observation, {
  name: 'ObservationResultsRadiologyIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-radiology-uv-ips',
  parts: {
    partOf: { list: true, targets: ['ImagingStudyIPS'] },
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: { radiology: { min: 1, max: 1, only: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'imaging' }] } } },
    },
    code: REQUIRED,
    subject: subjectRule,
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    device: { targets: ['DeviceObserverIPS'] },
    hasMember: { list: true, targets: ['ObservationResultsRadiologyIPS'] },
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Organization` as `Organization-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Organization-uv-ips. */
export type OrganizationIPS = Organization;
export const OrganizationIPS: FhirSchema<OrganizationIPS> = defineProfile(Organization, {
  name: 'OrganizationIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Organization-uv-ips',
  parts: { name: REQUIRED },
});
/** `Specimen` as `Specimen-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Specimen-uv-ips. */
export type SpecimenIPS = Specimen;
export const SpecimenIPS: FhirSchema<SpecimenIPS> = defineProfile(Specimen, {
  name: 'SpecimenIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Specimen-uv-ips',
  parts: { type: REQUIRED, subject: { targets: ['PatientIPS'], parts: { reference: REQUIRED } } },
});
/** What the document `Bundle-uv-ips` is written of: http://hl7.org/fhir/uv/ips/StructureDefinition/Bundle-uv-ips. */
export interface SummaryIPS extends DocumentParts {
  /** Where your FHIR resources are, such as `https://api.acme.example/fhir`: the document names each by its address. */
  url: string;
  /** Who wrote it. */
  author: (Device | Organization | Patient | Practitioner | PractitionerRole | RelatedPerson)[];
  /** Problems: LOINC `11450-4`. */
  problems: Condition[] | EmptyReason;
  /** Allergies: LOINC `48765-2`. */
  allergies: AllergyIntolerance[] | EmptyReason;
  /** Medications: LOINC `10160-0`. */
  medications: (MedicationRequest | MedicationStatement)[] | EmptyReason;
  /** Immunizations: LOINC `11369-6`. */
  immunizations?: Immunization[] | EmptyReason;
  /** Results: LOINC `30954-2`. */
  results?: (DiagnosticReport | DocumentReference | Observation)[] | EmptyReason;
  /** ProceduresHx: LOINC `47519-4`. */
  proceduresHx?: Procedure[] | EmptyReason;
  /** MedicalDevices: LOINC `46264-8`. */
  medicalDevices?: DeviceUseStatement[] | EmptyReason;
  /** AdvanceDirectives: LOINC `42348-3`. */
  advanceDirectives?: Consent[] | EmptyReason;
  /** Alerts: LOINC `104605-1`. */
  alerts?: Flag[] | EmptyReason;
  /** FunctionalStatus: LOINC `47420-5`. */
  functionalStatus?: (ClinicalImpression | Condition)[] | EmptyReason;
  /** PastProblems: LOINC `11348-0`. */
  pastProblems?: Condition[] | EmptyReason;
  /** PregnancyHx: LOINC `10162-6`. */
  pregnancyHx?: Observation[] | EmptyReason;
  /** PatientStory: LOINC `81338-6`. */
  patientStory?: FhirResource[] | EmptyReason;
  /** PlanOfCare: LOINC `18776-5`. */
  planOfCare?: (CarePlan | ImmunizationRecommendation)[] | EmptyReason;
  /** SocialHistory: LOINC `29762-2`. */
  socialHistory?: Observation[] | EmptyReason;
  /** VitalSigns: LOINC `8716-3`. */
  vitalSigns?: Observation[] | EmptyReason;
}
export const SummaryIPS: DocumentSchema<SummaryIPS> = defineDocument({
  name: 'SummaryIPS',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Bundle-uv-ips',
  title: 'International Patient Summary',
  composition: CompositionIPS,
  profiles: [
    PatientIPS,
    AllergyIntoleranceIPS,
    CarePlan,
    ClinicalImpression,
    ConditionIPS,
    Consent,
    Device,
    DeviceUseStatementIPS,
    DiagnosticReportIPS,
    DocumentReference,
    FlagAlertIPS,
    ImagingStudyIPS,
    ImmunizationIPS,
    ImmunizationRecommendation,
    MedicationIPS,
    MedicationRequestIPS,
    MedicationStatementIPS,
    PractitionerIPS,
    PractitionerRoleIPS,
    ProcedureIPS,
    ObservationPregnancyEddIPS,
    ObservationPregnancyOutcomeIPS,
    ObservationPregnancyStatusIPS,
    ObservationAlcoholUseIPS,
    ObservationTobaccoUseIPS,
    ObservationResultsLaboratoryPathologyIPS,
    ObservationResultsRadiologyIPS,
    VitalSigns,
    OrganizationIPS,
    SpecimenIPS,
  ],
  required: ['PatientIPS'],
});
