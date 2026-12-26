/**
 * The International Patient Summary (IPS), the document a person takes to another country, as HL7 asks for it, and its profiles.
 *
 * Written by scripts/generate-guides.ts from version 2.0.1 (HL7, CC0 1.0): its rules, codes and addresses, and none
 * of its texts. Edit the script, not this file.
 */
import type {
  AllergyIntolerance,
  Composition,
  Condition,
  DeviceUseStatement,
  DiagnosticReport,
  Flag,
  ImagingStudy,
  Immunization,
  Medication,
  MedicationRequest,
  MedicationStatement,
  Observation,
  Organization,
  Patient,
  Practitioner,
  PractitionerRole,
  Procedure,
  Specimen,
} from '../r4/index';
import { defineDocument } from './document';
import type { DocumentGuide } from './document';
import { defineExtension } from './extension';
import type { ExtensionProfile } from './extension';
import { defineProfile, VitalSigns } from './profile';
import type { Profile } from './profile';
import type { Codes } from './rules';

/** The extension `note`: http://hl7.org/fhir/StructureDefinition/note. */
export const ExtensionNote: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/note' } },
});
/** The extension `individual-genderIdentity`: http://hl7.org/fhir/StructureDefinition/individual-genderIdentity. */
export const ExtensionIndividualGenderIdentity: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/individual-genderIdentity' } },
});
/** The extension `individual-pronouns`: http://hl7.org/fhir/StructureDefinition/individual-pronouns. */
export const ExtensionIndividualPronouns: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/individual-pronouns' } },
});
/** The extension `allergyintolerance-abatement`: http://hl7.org/fhir/StructureDefinition/allergyintolerance-abatement. */
export const ExtensionAllergyintoleranceAbatement: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/allergyintolerance-abatement' } },
});
/** The extension `flag-priority`: http://hl7.org/fhir/StructureDefinition/flag-priority. */
export const ExtensionFlagPriority: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/flag-priority' } },
});
const codesEddMethodUvIps: Codes = [
  ['11778-8', 'Delivery date Estimated'],
  ['11779-6', 'Delivery date Estimated from last menstrual period'],
  ['11780-4', 'Delivery date Estimated from ovulation date'],
];
const codesPregnanciesSummaryUvIps: Codes = [
  ['11636-8', '[#] Births.live'],
  ['11637-6', '[#] Births.preterm'],
  ['11638-4', '[#] Births.still living'],
  ['11639-2', '[#] Births.term'],
  ['11640-0', '[#] Births total'],
  ['11612-9', '[#] Abortions'],
  ['11613-7', '[#] Abortions.induced'],
  ['11614-5', '[#] Abortions.spontaneous'],
  ['33065-4', '[#] Ectopic pregnancy'],
];
/** `Composition` as `Composition-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Composition-uv-ips. */
export const CompositionIPS: Profile<Composition> = defineProfile({
  name: 'CompositionIPS',
  resourceType: 'Composition',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Composition-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    type: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '60591-5' }] } },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    date: { min: 1 },
    author: { list: true, min: 1 },
    title: { min: 1 },
    attester: { list: true, parts: { mode: { min: 1 } } },
    relatesTo: {
      list: true,
      parts: { code: { min: 1 }, 'target[x]': { min: 1, targets: ['CompositionIPS'] } },
    },
    event: {
      list: true,
      slices: {
        careProvisioningEvent: {
          max: 1,
          parts: {
            code: {
              list: true,
              min: 1,
              max: 1,
              only: {
                coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-ActClass', code: 'PCPR' }],
              },
            },
          },
        },
      },
    },
    section: {
      list: true,
      min: 3,
      parts: {
        extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
        title: { min: 1 },
        code: { min: 1 },
        author: {
          list: true,
          targets: ['Practitioner', 'PractitionerRole', 'Device', 'Patient', 'RelatedPerson', 'Organization'],
        },
        text: { min: 1 },
        section: { list: true, max: 0 },
      },
      slices: {
        sectionProblems: {
          min: 1,
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '11450-4' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['Condition', 'DocumentReference'],
              slices: { problem: { targets: ['ConditionIPS'] } },
            },
          },
        },
        sectionAllergies: {
          min: 1,
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '48765-2' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['AllergyIntolerance', 'DocumentReference'],
              slices: { allergyOrIntolerance: { targets: ['AllergyIntoleranceIPS'] } },
            },
          },
        },
        sectionMedications: {
          min: 1,
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '10160-0' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: [
                'MedicationStatement',
                'MedicationRequest',
                'MedicationAdministration',
                'MedicationDispense',
                'DocumentReference',
              ],
              slices: {
                medicationStatementOrRequest: { targets: ['MedicationStatementIPS', 'MedicationRequestIPS'] },
              },
            },
          },
        },
        sectionImmunizations: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '11369-6' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['Immunization', 'DocumentReference'],
              slices: { immunization: { targets: ['ImmunizationIPS'] } },
            },
          },
        },
        sectionResults: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '30954-2' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['Observation', 'DiagnosticReport', 'DocumentReference'],
              slices: {
                'results-observation-laboratory-pathology': {
                  targets: ['ObservationResultsLaboratoryPathologyIPS'],
                },
                'results-observation-radiology': { targets: ['ObservationResultsRadiologyIPS'] },
                'results-diagnosticReport': { targets: ['DiagnosticReportIPS'] },
              },
            },
          },
        },
        sectionProceduresHx: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '47519-4' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['Procedure', 'DocumentReference'],
              slices: { procedure: { targets: ['ProcedureIPS'] } },
            },
          },
        },
        sectionMedicalDevices: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '46264-8' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['DeviceUseStatement', 'DocumentReference'],
              slices: { deviceStatement: { targets: ['DeviceUseStatementIPS'] } },
            },
          },
        },
        sectionAdvanceDirectives: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '42348-3' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['Consent', 'DocumentReference'],
              slices: { advanceDirectivesConsent: { targets: ['Consent'] } },
            },
          },
        },
        sectionAlerts: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '104605-1' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['Flag', 'DocumentReference'],
              slices: { alertsFlag: { targets: ['FlagAlertIPS'] } },
            },
          },
        },
        sectionFunctionalStatus: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '47420-5' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['Condition', 'ClinicalImpression', 'DocumentReference'],
              slices: {
                disability: { targets: ['ConditionIPS'] },
                functionalAssessment: { targets: ['ClinicalImpression'] },
              },
            },
          },
        },
        sectionPastProblems: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '11348-0' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['Condition', 'DocumentReference'],
              slices: { pastProblem: { targets: ['ConditionIPS'] } },
            },
          },
        },
        sectionPregnancyHx: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '10162-6' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['Observation', 'DocumentReference'],
              slices: {
                pregnancyStatus: { targets: ['ObservationPregnancyStatusIPS'] },
                pregnancyOutcome: { targets: ['ObservationPregnancyOutcomeIPS'] },
              },
            },
          },
        },
        sectionPatientStory: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '81338-6' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
          },
        },
        sectionPlanOfCare: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '18776-5' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['CarePlan', 'ImmunizationRecommendation', 'DocumentReference'],
              slices: {
                carePlan: { targets: ['CarePlan'] },
                immunizationRecommendation: { targets: ['ImmunizationRecommendation'] },
              },
            },
          },
        },
        sectionSocialHistory: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '29762-2' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['Observation', 'DocumentReference'],
              slices: {
                smokingTobaccoUse: { max: 1, targets: ['ObservationTobaccoUseIPS'] },
                alcoholUse: { max: 1, targets: ['ObservationAlcoholUseIPS'] },
              },
            },
          },
        },
        sectionVitalSigns: {
          max: 1,
          parts: {
            extension: { list: true, slices: { 'section-note': { from: ExtensionNote } } },
            title: { min: 1 },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '8716-3' }] } },
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            text: { min: 1 },
            section: { list: true, max: 0 },
            entry: {
              list: true,
              targets: ['Observation', 'DocumentReference'],
              slices: { vitalSign: { targets: ['VitalSigns'] } },
            },
          },
        },
      },
    },
  },
});
/** `Patient` as `Patient-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Patient-uv-ips. */
export const PatientIPS: Profile<Patient> = defineProfile({
  name: 'PatientIPS',
  resourceType: 'Patient',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Patient-uv-ips',
  parts: {
    extension: {
      list: true,
      slices: {
        genderIdentity: { from: ExtensionIndividualGenderIdentity },
        personalPronouns: { from: ExtensionIndividualPronouns },
      },
    },
    name: { list: true, min: 1 },
    birthDate: { min: 1 },
    communication: { list: true, parts: { language: { min: 1 } } },
    link: { list: true, modifies: true, parts: { other: { min: 1 }, type: { min: 1 } } },
  },
});
/** `AllergyIntolerance` as `AllergyIntolerance-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/AllergyIntolerance-uv-ips. */
export const AllergyIntoleranceIPS: Profile<AllergyIntolerance> = defineProfile({
  name: 'AllergyIntoleranceIPS',
  resourceType: 'AllergyIntolerance',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/AllergyIntolerance-uv-ips',
  parts: {
    extension: { list: true, slices: { abatement: { from: ExtensionAllergyintoleranceAbatement, max: 1 } } },
    code: { min: 1 },
    patient: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    reaction: { list: true, parts: { manifestation: { list: true, min: 1 } } },
  },
});
/** `Condition` as `Condition-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Condition-uv-ips. */
export const ConditionIPS: Profile<Condition> = defineProfile({
  name: 'ConditionIPS',
  resourceType: 'Condition',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Condition-uv-ips',
  parts: { code: { min: 1 }, subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } } },
});
/** `DeviceUseStatement` as `DeviceUseStatement-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/DeviceUseStatement-uv-ips. */
export const DeviceUseStatementIPS: Profile<DeviceUseStatement> = defineProfile({
  name: 'DeviceUseStatementIPS',
  resourceType: 'DeviceUseStatement',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/DeviceUseStatement-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'timing[x]': { min: 1, types: ['Period', 'DateTime'] },
    device: { min: 1, targets: ['DeviceIPS'] },
  },
});
/** `DiagnosticReport` as `DiagnosticReport-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/DiagnosticReport-uv-ips. */
export const DiagnosticReportIPS: Profile<DiagnosticReport> = defineProfile({
  name: 'DiagnosticReportIPS',
  resourceType: 'DiagnosticReport',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/DiagnosticReport-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: { min: 1 },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'effective[x]': { min: 1 },
    performer: { list: true, targets: ['PractitionerIPS', 'PractitionerRoleIPS', 'OrganizationIPS'] },
    specimen: { list: true, targets: ['SpecimenIPS'] },
    result: {
      list: true,
      slices: {
        'observation-results': {
          targets: ['ObservationResultsLaboratoryPathologyIPS', 'ObservationResultsRadiologyIPS'],
        },
      },
    },
    media: { list: true, parts: { link: { min: 1 } } },
  },
});
/** `Flag` as `Flag-alert-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Flag-alert-uv-ips. */
export const FlagAlertIPS: Profile<Flag> = defineProfile({
  name: 'FlagAlertIPS',
  resourceType: 'Flag',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Flag-alert-uv-ips',
  parts: {
    extension: { list: true, slices: { 'flag-priority': { from: ExtensionFlagPriority, max: 1 } } },
    status: { min: 1, only: 'active', modifies: true },
    code: { min: 1 },
    subject: { min: 1, parts: { reference: { min: 1 } } },
  },
});
/** `ImagingStudy` as `ImagingStudy-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/ImagingStudy-uv-ips. */
export const ImagingStudyIPS: Profile<ImagingStudy> = defineProfile({
  name: 'ImagingStudyIPS',
  resourceType: 'ImagingStudy',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/ImagingStudy-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    series: {
      list: true,
      parts: {
        uid: { min: 1 },
        modality: { min: 1 },
        performer: { list: true, parts: { actor: { min: 1 } } },
        instance: { list: true, parts: { uid: { min: 1 }, sopClass: { min: 1 } } },
      },
    },
  },
});
/** `Immunization` as `Immunization-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Immunization-uv-ips. */
export const ImmunizationIPS: Profile<Immunization> = defineProfile({
  name: 'ImmunizationIPS',
  resourceType: 'Immunization',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Immunization-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    vaccineCode: { min: 1 },
    patient: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'occurrence[x]': { min: 1 },
    performer: { list: true, parts: { actor: { min: 1 } } },
    protocolApplied: { list: true, parts: { 'doseNumber[x]': { min: 1 } } },
  },
});
/** `Medication` as `Medication-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Medication-uv-ips. */
export const MedicationIPS: Profile<Medication> = defineProfile({
  name: 'MedicationIPS',
  resourceType: 'Medication',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Medication-uv-ips',
  parts: { code: { min: 1 }, ingredient: { list: true, parts: { 'item[x]': { min: 1 } } } },
});
/** `MedicationRequest` as `MedicationRequest-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/MedicationRequest-uv-ips. */
export const MedicationRequestIPS: Profile<MedicationRequest> = defineProfile({
  name: 'MedicationRequestIPS',
  resourceType: 'MedicationRequest',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/MedicationRequest-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    intent: { min: 1, modifies: true },
    doNotPerform: { only: false, modifies: true },
    'medication[x]': { min: 1, targets: ['MedicationIPS'] },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    substitution: { parts: { 'allowed[x]': { min: 1 } } },
  },
});
/** `MedicationStatement` as `MedicationStatement-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/MedicationStatement-uv-ips. */
export const MedicationStatementIPS: Profile<MedicationStatement> = defineProfile({
  name: 'MedicationStatementIPS',
  resourceType: 'MedicationStatement',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/MedicationStatement-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    'medication[x]': { min: 1, targets: ['MedicationIPS'] },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'effective[x]': { min: 1 },
  },
});
/** `Practitioner` as `Practitioner-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Practitioner-uv-ips. */
export const PractitionerIPS: Profile<Practitioner> = defineProfile({
  name: 'PractitionerIPS',
  resourceType: 'Practitioner',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Practitioner-uv-ips',
  parts: { name: { list: true, min: 1 }, qualification: { list: true, parts: { code: { min: 1 } } } },
});
/** `PractitionerRole` as `PractitionerRole-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/PractitionerRole-uv-ips. */
export const PractitionerRoleIPS: Profile<PractitionerRole> = defineProfile({
  name: 'PractitionerRoleIPS',
  resourceType: 'PractitionerRole',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/PractitionerRole-uv-ips',
  parts: {
    practitioner: { targets: ['PractitionerIPS'] },
    organization: { targets: ['OrganizationIPS'] },
    notAvailable: { list: true, parts: { description: { min: 1 } } },
  },
});
/** `Procedure` as `Procedure-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Procedure-uv-ips. */
export const ProcedureIPS: Profile<Procedure> = defineProfile({
  name: 'ProcedureIPS',
  resourceType: 'Procedure',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Procedure-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: { min: 1 },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'performed[x]': { min: 1 },
    performer: {
      list: true,
      parts: {
        actor: {
          min: 1,
          targets: [
            'PatientIPS',
            'DeviceObserverIPS',
            'PractitionerIPS',
            'PractitionerRoleIPS',
            'OrganizationIPS',
          ],
        },
        onBehalfOf: { targets: ['OrganizationIPS'] },
      },
    },
    focalDevice: { list: true, parts: { manipulated: { min: 1 } } },
  },
});
/** `Observation` as `Observation-pregnancy-edd-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-edd-uv-ips. */
export const ObservationPregnancyEddIPS: Profile<Observation> = defineProfile({
  name: 'ObservationPregnancyEddIPS',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-edd-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: { min: 1, codes: codesEddMethodUvIps },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'effective[x]': { min: 1, types: ['DateTime'] },
    bodySite: { max: 0 },
    method: { max: 0 },
    specimen: { max: 0 },
    device: { max: 0 },
    referenceRange: { list: true, max: 0 },
    component: { list: true, max: 0, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `Observation-pregnancy-outcome-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-outcome-uv-ips. */
export const ObservationPregnancyOutcomeIPS: Profile<Observation> = defineProfile({
  name: 'ObservationPregnancyOutcomeIPS',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-outcome-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: { min: 1, codes: codesPregnanciesSummaryUvIps },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'effective[x]': { min: 1, types: ['DateTime'] },
    bodySite: { max: 0 },
    specimen: { max: 0 },
    device: { max: 0 },
    referenceRange: { list: true, max: 0 },
    component: { list: true, max: 0, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `Observation-pregnancy-status-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-status-uv-ips. */
export const ObservationPregnancyStatusIPS: Profile<Observation> = defineProfile({
  name: 'ObservationPregnancyStatusIPS',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-pregnancy-status-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '82810-3' }] } },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'effective[x]': { min: 1, types: ['DateTime'] },
    bodySite: { max: 0 },
    specimen: { max: 0 },
    device: { max: 0 },
    referenceRange: { list: true, max: 0 },
    hasMember: { list: true, targets: ['ObservationPregnancyEddIPS'], parts: { reference: { min: 1 } } },
    component: { list: true, max: 0, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `Observation-alcoholuse-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-alcoholuse-uv-ips. */
export const ObservationAlcoholUseIPS: Profile<Observation> = defineProfile({
  name: 'ObservationAlcoholUseIPS',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-alcoholuse-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '74013-4' }] } },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'effective[x]': { min: 1, types: ['DateTime'] },
    component: { list: true, max: 0, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `Observation-tobaccouse-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-tobaccouse-uv-ips. */
export const ObservationTobaccoUseIPS: Profile<Observation> = defineProfile({
  name: 'ObservationTobaccoUseIPS',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-tobaccouse-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '72166-2' }] } },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'effective[x]': { min: 1, types: ['DateTime'] },
    component: { list: true, max: 0, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `Observation-results-laboratory-pathology-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-laboratory-pathology-uv-ips. */
export const ObservationResultsLaboratoryPathologyIPS: Profile<Observation> = defineProfile({
  name: 'ObservationResultsLaboratoryPathologyIPS',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-laboratory-pathology-uv-ips',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        laboratory: {
          min: 1,
          max: 1,
          only: {
            coding: [
              { system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'laboratory' },
            ],
          },
        },
      },
    },
    code: { min: 1 },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      min: 1,
      targets: ['PractitionerIPS', 'PractitionerRoleIPS', 'OrganizationIPS', 'PatientIPS'],
    },
    specimen: { targets: ['SpecimenIPS'] },
    hasMember: { list: true, targets: ['ObservationResultsLaboratoryPathologyIPS'] },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `Observation-results-radiology-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-radiology-uv-ips. */
export const ObservationResultsRadiologyIPS: Profile<Observation> = defineProfile({
  name: 'ObservationResultsRadiologyIPS',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Observation-results-radiology-uv-ips',
  parts: {
    partOf: { list: true, targets: ['ImagingStudyIPS'] },
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        radiology: {
          min: 1,
          max: 1,
          only: {
            coding: [
              { system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'imaging' },
            ],
          },
        },
      },
    },
    code: { min: 1 },
    subject: { min: 1, targets: ['PatientIPS'], parts: { reference: { min: 1 } } },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      min: 1,
      targets: ['PractitionerIPS', 'PractitionerRoleIPS', 'OrganizationIPS', 'PatientIPS'],
    },
    device: { targets: ['DeviceObserverIPS'] },
    hasMember: { list: true, targets: ['ObservationResultsRadiologyIPS'] },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Organization` as `Organization-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Organization-uv-ips. */
export const OrganizationIPS: Profile<Organization> = defineProfile({
  name: 'OrganizationIPS',
  resourceType: 'Organization',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Organization-uv-ips',
  parts: { name: { min: 1 } },
});
/** `Specimen` as `Specimen-uv-ips` asks for it: http://hl7.org/fhir/uv/ips/StructureDefinition/Specimen-uv-ips. */
export const SpecimenIPS: Profile<Specimen> = defineProfile({
  name: 'SpecimenIPS',
  resourceType: 'Specimen',
  url: 'http://hl7.org/fhir/uv/ips/StructureDefinition/Specimen-uv-ips',
  parts: { type: { min: 1 }, subject: { targets: ['PatientIPS'], parts: { reference: { min: 1 } } } },
});
/** The document `Bundle-uv-ips`, with the profile of each resource it takes. */
export const SummaryIPS: DocumentGuide = defineDocument({
  name: 'SummaryIPS',
  composition: CompositionIPS,
  profiles: [
    PatientIPS,
    AllergyIntoleranceIPS,
    'CarePlan',
    'ClinicalImpression',
    ConditionIPS,
    'Consent',
    'Device',
    DeviceUseStatementIPS,
    DiagnosticReportIPS,
    'DocumentReference',
    FlagAlertIPS,
    ImagingStudyIPS,
    ImmunizationIPS,
    'ImmunizationRecommendation',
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
  past: 'sectionPastProblems',
});
