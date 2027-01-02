/**
 * US Core, what every health record of the United States answers in FHIR: its profiles.
 *
 * Written by scripts/generate-guides.ts from version 9.0.0 (HL7, CC0 1.0): its rules, codes, addresses and titles, and none of its descriptions. Edit the script, not this file.
 */
import type { Coding, Reference } from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { AllergyIntolerance } from '../r4/allergy-intolerance';
import { CarePlan } from '../r4/care-plan';
import { CareTeam } from '../r4/care-team';
import { Condition } from '../r4/condition';
import { Coverage } from '../r4/coverage';
import { Device } from '../r4/device';
import { DiagnosticReport } from '../r4/diagnostic-report';
import { DocumentReference } from '../r4/document-reference';
import { Encounter } from '../r4/encounter';
import { FamilyMemberHistory } from '../r4/family-member-history';
import { Goal } from '../r4/goal';
import { Immunization } from '../r4/immunization';
import { Location } from '../r4/location';
import { Medication } from '../r4/medication';
import { MedicationDispense } from '../r4/medication-dispense';
import { MedicationRequest } from '../r4/medication-request';
import { Observation } from '../r4/observation';
import { Organization } from '../r4/organization';
import { Patient } from '../r4/patient';
import { Practitioner } from '../r4/practitioner';
import { PractitionerRole } from '../r4/practitioner-role';
import { Procedure } from '../r4/procedure';
import { Provenance } from '../r4/provenance';
import { QuestionnaireResponse } from '../r4/questionnaire-response';
import { RelatedPerson } from '../r4/related-person';
import { ServiceRequest } from '../r4/service-request';
import { Specimen } from '../r4/specimen';
import { defineExtension } from './extension';
import type { CodeExtension, GuideExtension } from './extension';
import { defineProfile } from './profile';
import { ABSENT, fixed, REQUIRED } from './rules';
import type { ElementRule } from './rules';

const extensionDocumentReferenceAttesterRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/5.0/StructureDefinition/extension-DocumentReference.attester') } };
const codesUsCoreNarrativeStatus = [
  ['additional', 'additional'],
  ['generated', 'generated'],
] as const;
const extensionConditionAssertedDateRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/StructureDefinition/condition-assertedDate') } };
const codesUsCoreDiagnosticreportCategory = [
  ['LP29684-5', 'Radiology'],
  ['LP29708-2', 'Cardiology'],
  ['LP7839-6', 'Pathology'],
] as const;
const codesUsCoreDocumentreferenceCategory = [['clinical-note', 'Clinical Note']] as const;
const extensionUsCoreInterpreterNeededRule: ElementRule = {
  parts: { extension: ABSENT, url: fixed('http://hl7.org/fhir/us/core/StructureDefinition/us-core-interpreter-needed'), 'value[x]': { min: 1, types: ['Coding'] } },
};
/** The extension `us-core-interpreter-needed`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-interpreter-needed. */
export const extensionUsCoreInterpreterNeeded: CodeExtension = defineExtension(extensionUsCoreInterpreterNeededRule);
const extensionUsCoreFamilymemberhistoryRecorderRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('http://hl7.org/fhir/us/core/StructureDefinition/us-core-familymemberhistory-recorder'),
    'value[x]': { min: 1, types: ['Reference'] },
    valueReference: { targets: ['UsCorePractitioner', 'UsCorePractitionerRole', 'UsCorePatient', 'UsCoreRelatedPerson'] },
  },
};
/** The extension `us-core-familymemberhistory-recorder`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-familymemberhistory-recorder. */
export const extensionUsCoreFamilymemberhistoryRecorder: GuideExtension<Reference> = defineExtension(extensionUsCoreFamilymemberhistoryRecorderRule);
const extensionUsCoreMedicationAdherenceRule: ElementRule = {
  parts: {
    extension: {
      list: true,
      min: 2,
      slices: {
        medicationAdherence: { min: 1, max: 1, parts: { url: fixed('medicationAdherence'), 'value[x]': { min: 1, types: ['CodeableConcept'] } } },
        dateAsserted: { min: 1, max: 1, parts: { url: fixed('dateAsserted'), 'value[x]': { min: 1, types: ['DateTime'] } } },
        informationSource: { parts: { url: fixed('informationSource'), 'value[x]': { min: 1, types: ['CodeableConcept'] } } },
      },
    },
    url: fixed('http://hl7.org/fhir/us/core/StructureDefinition/us-core-medication-adherence'),
    'value[x]': ABSENT,
  },
};
/** The extension `us-core-medication-adherence`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-medication-adherence. */
export const extensionUsCoreMedicationAdherence: GuideExtension<{ medicationAdherence: Coding; dateAsserted: string; informationSource?: Coding[] }> =
  defineExtension(extensionUsCoreMedicationAdherenceRule);
const urlRule: ElementRule = fixed('http://hl7.org/fhir/StructureDefinition/workflow-supportingInfo');
const extensionWorkflowSupportingInfoRule: ElementRule = { parts: { url: urlRule } };
const codesUsCoreClinicalResultObservationCategory = [
  ['laboratory', 'Laboratory'],
  ['exam', 'Exam'],
  ['therapy', 'Therapy'],
  ['imaging', 'Imaging'],
  ['procedure', 'Procedure'],
  ['vital-signs', 'Vital Signs'],
  ['activity', 'Activity'],
] as const;
const detailedRule: ElementRule = { parts: { url: fixed('detailed'), 'value[x]': { min: 1, types: ['Coding'] } } };
const textRule: ElementRule = { min: 1, max: 1, parts: { url: fixed('text'), 'value[x]': { min: 1, types: ['String'] } } };
const extensionUsCoreRaceRule: ElementRule = {
  parts: {
    extension: {
      list: true,
      min: 1,
      slices: { ombCategory: { max: 6, parts: { url: fixed('ombCategory'), 'value[x]': { min: 1, types: ['Coding'] } } }, detailed: detailedRule, text: textRule },
    },
    url: fixed('http://hl7.org/fhir/us/core/StructureDefinition/us-core-race'),
    'value[x]': ABSENT,
  },
};
/** The extension `us-core-race`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-race. */
export const extensionUsCoreRace: GuideExtension<{ ombCategory?: Coding[]; detailed?: Coding[]; text: string }> = defineExtension(extensionUsCoreRaceRule);
const extensionUsCoreEthnicityRule: ElementRule = {
  parts: {
    extension: {
      list: true,
      min: 1,
      slices: { ombCategory: { max: 1, parts: { url: fixed('ombCategory'), 'value[x]': { min: 1, types: ['Coding'] } } }, detailed: detailedRule, text: textRule },
    },
    url: fixed('http://hl7.org/fhir/us/core/StructureDefinition/us-core-ethnicity'),
    'value[x]': ABSENT,
  },
};
/** The extension `us-core-ethnicity`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-ethnicity. */
export const extensionUsCoreEthnicity: GuideExtension<{ ombCategory?: Coding; detailed?: Coding[]; text: string }> = defineExtension(extensionUsCoreEthnicityRule);
const extensionUsCoreTribalAffiliationRule: ElementRule = {
  parts: {
    extension: {
      list: true,
      min: 1,
      slices: {
        tribalAffiliation: { min: 1, max: 1, parts: { url: fixed('tribalAffiliation'), 'value[x]': { min: 1, types: ['CodeableConcept'] } } },
        isEnrolled: { max: 1, parts: { url: fixed('isEnrolled'), 'value[x]': { min: 1, types: ['Boolean'] } } },
      },
    },
    url: fixed('http://hl7.org/fhir/us/core/StructureDefinition/us-core-tribal-affiliation'),
    'value[x]': ABSENT,
  },
};
/** The extension `us-core-tribal-affiliation`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-tribal-affiliation. */
export const extensionUsCoreTribalAffiliation: GuideExtension<{ tribalAffiliation: Coding; isEnrolled?: boolean }> = defineExtension(extensionUsCoreTribalAffiliationRule);
const extensionUsCoreIndividualSexRule: ElementRule = {
  parts: { url: fixed('http://hl7.org/fhir/us/core/StructureDefinition/us-core-individual-sex'), 'value[x]': { min: 1, types: ['Coding'] } },
};
/** The extension `us-core-individual-sex`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-individual-sex. */
export const extensionUsCoreIndividualSex: CodeExtension = defineExtension(extensionUsCoreIndividualSexRule);
const urlRule2: ElementRule = fixed('http://hl7.org/fhir/StructureDefinition/workflow-adheresTo');
const extensionWorkflowAdheresToRule: ElementRule = { parts: { url: urlRule2 } };
const urlRule3: ElementRule = fixed('http://hl7.org/fhir/StructureDefinition/workflow-triggeredBy');
const extensionWorkflowTriggeredByRule: ElementRule = { parts: { url: urlRule3 } };
const extensionQuestionnaireresponseSignatureRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/StructureDefinition/questionnaireresponse-signature') } };
const extensionQuestionnaireresponseCompletionModeRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/StructureDefinition/questionnaireresponse-completionMode') } };
const extensionDisplayRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/StructureDefinition/display') } };
const extensionUsCoreExtensionQuestionnaireUriRule: ElementRule = {
  parts: { url: fixed('http://hl7.org/fhir/us/core/StructureDefinition/us-core-extension-questionnaire-uri'), 'value[x]': { types: ['Uri'] } },
};
/** The extension `us-core-extension-questionnaire-uri`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-extension-questionnaire-uri. */
export const extensionUsCoreExtensionQuestionnaireUri: GuideExtension<string> = defineExtension(extensionUsCoreExtensionQuestionnaireUriRule);
const urlRule4: ElementRule = fixed('http://hl7.org/fhir/StructureDefinition/alternate-reference');
const extensionAlternateReferenceRule: ElementRule = { parts: { url: urlRule4 } };
const extensionSdcQuestionnaireItemMediaRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-itemMedia') } };
const extensionSdcQuestionnaireItemAnswerMediaRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-itemAnswerMedia') } };
const extensionItemWeightRule: ElementRule = { parts: { url: fixed('http://hl7.org/fhir/StructureDefinition/itemWeight') } };
const categoryRule: ElementRule = {
  list: true,
  min: 1,
  slices: {
    VSCat: {
      min: 1,
      max: 1,
      parts: { coding: { list: true, min: 1, parts: { system: fixed('http://terminology.hl7.org/CodeSystem/observation-category'), code: fixed('vital-signs') } } },
    },
  },
};
const performerRule: ElementRule = { list: true, targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCorePatient', 'UsCoreCareTeam', 'UsCoreRelatedPerson'] };
const valueQuantityRule: ElementRule = { parts: { value: REQUIRED, unit: REQUIRED, system: fixed('http://unitsofmeasure.org'), code: fixed('%') } };
/** `Observation` as `head-occipital-frontal-circumference-percentile` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/head-occipital-frontal-circumference-percentile. */
export type UsCoreHeadOccipitalFrontalCircumferencePercentile = Observation;
export const UsCoreHeadOccipitalFrontalCircumferencePercentile: FhirSchema<UsCoreHeadOccipitalFrontalCircumferencePercentile> = defineProfile(Observation, {
  name: 'UsCoreHeadOccipitalFrontalCircumferencePercentile',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/head-occipital-frontal-circumference-percentile',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '8289-1' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    valueQuantity: valueQuantityRule,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `pediatric-bmi-for-age` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/pediatric-bmi-for-age. */
export type UsCorePediatricBMIforAge = Observation;
export const UsCorePediatricBMIforAge: FhirSchema<UsCorePediatricBMIforAge> = defineProfile(Observation, {
  name: 'UsCorePediatricBMIforAge',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/pediatric-bmi-for-age',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '59576-9' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    valueQuantity: valueQuantityRule,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `pediatric-weight-for-height` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/pediatric-weight-for-height. */
export type UsCorePediatricWeightForHeight = Observation;
export const UsCorePediatricWeightForHeight: FhirSchema<UsCorePediatricWeightForHeight> = defineProfile(Observation, {
  name: 'UsCorePediatricWeightForHeight',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/pediatric-weight-for-height',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '77606-2' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    valueQuantity: valueQuantityRule,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
const authorRule: ElementRule = {
  list: true,
  targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCorePatient', 'UsCorePractitionerRole', 'UsCoreRelatedPerson', 'UsCoreDevice'],
};
const relatesToRule: ElementRule = { list: true, parts: { code: REQUIRED, target: REQUIRED } };
/** `DocumentReference` as `us-core-adi-documentreference` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-adi-documentreference. */
export type UsCoreADIDocumentReference = DocumentReference;
export const UsCoreADIDocumentReference: FhirSchema<UsCoreADIDocumentReference> = defineProfile(DocumentReference, {
  name: 'UsCoreADIDocumentReference',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-adi-documentreference',
  parts: {
    extension: { list: true, slices: { 'fhir5-attester': { from: extensionDocumentReferenceAttesterRule } } },
    status: { min: 1, modifies: true },
    type: REQUIRED,
    category: { list: true, min: 1, slices: { adi: {} } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    author: authorRule,
    relatesTo: relatesToRule,
    content: { list: true, min: 1, parts: { attachment: REQUIRED } },
  },
});
const recorderRule: ElementRule = { targets: ['UsCorePractitioner', 'UsCorePatient', 'UsCoreRelatedPerson'] };
/** `AllergyIntolerance` as `us-core-allergyintolerance` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-allergyintolerance. */
export type UsCoreAllergyIntolerance = AllergyIntolerance;
export const UsCoreAllergyIntolerance: FhirSchema<UsCoreAllergyIntolerance> = defineProfile(AllergyIntolerance, {
  name: 'UsCoreAllergyIntolerance',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-allergyintolerance',
  parts: { code: REQUIRED, patient: { min: 1, targets: ['UsCorePatient'] }, recorder: recorderRule, reaction: { list: true, parts: { manifestation: { list: true, min: 1 } } } },
});
const valueQuantityRule2: ElementRule = { parts: { value: REQUIRED, unit: REQUIRED, system: fixed('http://unitsofmeasure.org'), code: fixed('mm[Hg]') } };
/** `Observation` as `us-core-average-blood-pressure` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-average-blood-pressure. */
export type UsCoreAverageBloodPressure = Observation;
export const UsCoreAverageBloodPressure: FhirSchema<UsCoreAverageBloodPressure> = defineProfile(Observation, {
  name: 'UsCoreAverageBloodPressure',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-average-blood-pressure',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '96607-7' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    'value[x]': ABSENT,
    component: {
      list: true,
      min: 2,
      parts: { code: REQUIRED },
      slices: {
        systolic: {
          min: 1,
          max: 1,
          parts: { code: fixed({ coding: [{ system: 'http://loinc.org', code: '96608-5' }] }), 'value[x]': { types: ['Quantity'] }, valueQuantity: valueQuantityRule2 },
        },
        diastolic: {
          min: 1,
          max: 1,
          parts: { code: fixed({ coding: [{ system: 'http://loinc.org', code: '96609-3' }] }), 'value[x]': { types: ['Quantity'] }, valueQuantity: valueQuantityRule2 },
        },
      },
    },
  },
});
/** `Observation` as `us-core-blood-pressure` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-blood-pressure. */
export type UsCoreBloodPressure = Observation;
export const UsCoreBloodPressure: FhirSchema<UsCoreBloodPressure> = defineProfile(Observation, {
  name: 'UsCoreBloodPressure',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-blood-pressure',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '85354-9' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    component: {
      list: true,
      min: 2,
      parts: { code: REQUIRED },
      slices: {
        systolic: {
          min: 1,
          max: 1,
          parts: { code: fixed({ coding: [{ system: 'http://loinc.org', code: '8480-6' }] }), 'value[x]': { types: ['Quantity'] }, valueQuantity: valueQuantityRule2 },
        },
        diastolic: {
          min: 1,
          max: 1,
          parts: { code: fixed({ coding: [{ system: 'http://loinc.org', code: '8462-4' }] }), 'value[x]': { types: ['Quantity'] }, valueQuantity: valueQuantityRule2 },
        },
      },
    },
  },
});
/** `Observation` as `us-core-bmi` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-bmi. */
export type UsCoreBMI = Observation;
export const UsCoreBMI: FhirSchema<UsCoreBMI> = defineProfile(Observation, {
  name: 'UsCoreBMI',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-bmi',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '39156-5' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    valueQuantity: { parts: { value: REQUIRED, unit: REQUIRED, system: fixed('http://unitsofmeasure.org'), code: fixed('kg/m2') } },
    component: { list: true, parts: { code: REQUIRED } },
  },
});
const valueQuantityRule3: ElementRule = { parts: { value: REQUIRED, unit: REQUIRED, system: fixed('http://unitsofmeasure.org'), code: REQUIRED } };
/** `Observation` as `us-core-body-height` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-height. */
export type UsCoreBodyHeight = Observation;
export const UsCoreBodyHeight: FhirSchema<UsCoreBodyHeight> = defineProfile(Observation, {
  name: 'UsCoreBodyHeight',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-height',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '8302-2' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    valueQuantity: valueQuantityRule3,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `us-core-body-temperature` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-temperature. */
export type UsCoreBodyTemperature = Observation;
export const UsCoreBodyTemperature: FhirSchema<UsCoreBodyTemperature> = defineProfile(Observation, {
  name: 'UsCoreBodyTemperature',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-temperature',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '8310-5' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    valueQuantity: valueQuantityRule3,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `us-core-body-weight` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-weight. */
export type UsCoreBodyWeight = Observation;
export const UsCoreBodyWeight: FhirSchema<UsCoreBodyWeight> = defineProfile(Observation, {
  name: 'UsCoreBodyWeight',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-weight',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '29463-7' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    valueQuantity: valueQuantityRule3,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `us-core-care-experience-preference` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-care-experience-preference. */
export type UsCoreCareExperiencePreference = Observation;
export const UsCoreCareExperiencePreference: FhirSchema<UsCoreCareExperiencePreference> = defineProfile(Observation, {
  name: 'UsCoreCareExperiencePreference',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-care-experience-preference',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      slices: { 'us-core': { max: 1, only: { coding: [{ system: 'http://hl7.org/fhir/us/core/CodeSystem/us-core-category', code: 'care-experience-preference' }] } } },
    },
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '95541-9' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    performer: performerRule,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `CarePlan` as `us-core-careplan` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-careplan. */
export type UsCoreCarePlan = CarePlan;
export const UsCoreCarePlan: FhirSchema<UsCoreCarePlan> = defineProfile(CarePlan, {
  name: 'UsCoreCarePlan',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-careplan',
  parts: {
    text: { parts: { status: { min: 1, codes: codesUsCoreNarrativeStatus }, div: REQUIRED } },
    status: { min: 1, modifies: true },
    intent: { min: 1, modifies: true },
    subject: { min: 1, targets: ['UsCorePatient'] },
    contributor: { list: true, targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCorePatient', 'UsCoreCareTeam', 'UsCoreRelatedPerson', 'UsCoreDevice'] },
    addresses: { list: true, targets: ['UsCoreConditionProblemsHealthConcerns'] },
    activity: { list: true, parts: { detail: { parts: { status: REQUIRED } } } },
  },
});
/** `CareTeam` as `us-core-careteam` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-careteam. */
export type UsCoreCareTeam = CareTeam;
export const UsCoreCareTeam: FhirSchema<UsCoreCareTeam> = defineProfile(CareTeam, {
  name: 'UsCoreCareTeam',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-careteam',
  parts: {
    subject: { min: 1, targets: ['UsCorePatient'] },
    participant: {
      list: true,
      min: 1,
      parts: {
        role: { list: true, min: 1, max: 1 },
        member: { min: 1, targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCorePatient', 'UsCorePractitionerRole', 'UsCoreCareTeam', 'UsCoreRelatedPerson'] },
      },
    },
  },
});
/** `Condition` as `us-core-condition-encounter-diagnosis` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-condition-encounter-diagnosis. */
export type UsCoreConditionEncounterDiagnosis = Condition;
export const UsCoreConditionEncounterDiagnosis: FhirSchema<UsCoreConditionEncounterDiagnosis> = defineProfile(Condition, {
  name: 'UsCoreConditionEncounterDiagnosis',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-condition-encounter-diagnosis',
  parts: {
    category: {
      list: true,
      min: 1,
      slices: { 'us-core': { min: 1, max: 1, only: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-category', code: 'encounter-diagnosis' }] } } },
    },
    code: REQUIRED,
    subject: { min: 1, targets: ['UsCorePatient'] },
    encounter: { targets: ['UsCoreEncounter'] },
    recorder: recorderRule,
  },
});
/** `Condition` as `us-core-condition-problems-health-concerns` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-condition-problems-health-concerns. */
export type UsCoreConditionProblemsHealthConcerns = Condition;
export const UsCoreConditionProblemsHealthConcerns: FhirSchema<UsCoreConditionProblemsHealthConcerns> = defineProfile(Condition, {
  name: 'UsCoreConditionProblemsHealthConcerns',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-condition-problems-health-concerns',
  parts: {
    extension: { list: true, slices: { assertedDate: { from: extensionConditionAssertedDateRule, max: 1 } } },
    category: { list: true, min: 1, slices: { 'us-core': REQUIRED, 'screening-assessment': {} } },
    code: REQUIRED,
    subject: { min: 1, targets: ['UsCorePatient'] },
    recorder: recorderRule,
  },
});
/** `Coverage` as `us-core-coverage` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-coverage. */
export type UsCoreCoverage = Coverage;
export const UsCoreCoverage: FhirSchema<UsCoreCoverage> = defineProfile(Coverage, {
  name: 'UsCoreCoverage',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-coverage',
  parts: {
    identifier: { list: true, slices: { memberid: { max: 1, parts: { type: fixed({ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v2-0203', code: 'MB' }] }) } } } },
    status: { min: 1, modifies: true },
    beneficiary: { min: 1, targets: ['UsCorePatient'] },
    relationship: REQUIRED,
    payor: { list: true, min: 1, max: 1, targets: ['UsCoreOrganization', 'UsCorePatient', 'UsCoreRelatedPerson'] },
    class: {
      list: true,
      parts: { type: REQUIRED, value: REQUIRED },
      slices: {
        group: { max: 1, parts: { type: fixed({ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/coverage-class', code: 'group' }] }), value: REQUIRED } },
        plan: { max: 1, parts: { type: fixed({ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/coverage-class', code: 'plan' }] }), value: REQUIRED } },
      },
    },
    costToBeneficiary: { list: true, parts: { 'value[x]': REQUIRED, exception: { list: true, parts: { type: REQUIRED } } } },
  },
});
/** `Device` as `us-core-device` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-device. */
export type UsCoreDevice = Device;
export const UsCoreDevice: FhirSchema<UsCoreDevice> = defineProfile(Device, {
  name: 'UsCoreDevice',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-device',
  parts: {
    udiCarrier: { list: true, max: 1, parts: { deviceIdentifier: REQUIRED } },
    deviceName: { list: true, parts: { name: REQUIRED, type: REQUIRED } },
    type: REQUIRED,
    specialization: { list: true, parts: { systemType: REQUIRED } },
    version: { list: true, parts: { value: REQUIRED } },
    property: { list: true, parts: { type: REQUIRED } },
    patient: { targets: ['UsCorePatient'] },
  },
});
const subjectRule: ElementRule = { min: 1, targets: ['UsCorePatient', 'UsCoreDevice', 'UsCoreLocation'] };
const resultsInterpreterRule: ElementRule = { list: true, targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCoreCareTeam'] };
/** `DiagnosticReport` as `us-core-diagnosticreport-lab` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-diagnosticreport-lab. */
export type UsCoreDiagnosticReportLab = DiagnosticReport;
export const UsCoreDiagnosticReportLab: FhirSchema<UsCoreDiagnosticReportLab> = defineProfile(DiagnosticReport, {
  name: 'UsCoreDiagnosticReportLab',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-diagnosticreport-lab',
  parts: {
    status: { min: 1, modifies: true },
    category: { list: true, min: 1, slices: { LaboratorySlice: { min: 1, max: 1, only: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v2-0074', code: 'LAB' }] } } } },
    code: REQUIRED,
    subject: subjectRule,
    encounter: { targets: ['UsCoreEncounter'] },
    performer: { list: true, targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCoreCareTeam', 'UsCorePractitionerRole'] },
    resultsInterpreter: resultsInterpreterRule,
    result: { list: true, targets: ['UsCoreObservationLab'] },
    media: { list: true, parts: { link: REQUIRED } },
  },
});
/** `DiagnosticReport` as `us-core-diagnosticreport-note` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-diagnosticreport-note. */
export type UsCoreDiagnosticReportNote = DiagnosticReport;
export const UsCoreDiagnosticReportNote: FhirSchema<UsCoreDiagnosticReportNote> = defineProfile(DiagnosticReport, {
  name: 'UsCoreDiagnosticReportNote',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-diagnosticreport-note',
  parts: {
    status: { min: 1, modifies: true },
    category: { list: true, min: 1, slices: { 'us-core': { codes: codesUsCoreDiagnosticreportCategory } } },
    code: REQUIRED,
    subject: subjectRule,
    encounter: { targets: ['UsCoreEncounter'] },
    performer: { list: true, targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCorePractitionerRole', 'UsCoreCareTeam'] },
    resultsInterpreter: resultsInterpreterRule,
    result: { list: true, targets: ['UsCoreObservationClinicalResult', 'UsCoreObservationLab'] },
    media: { list: true, parts: { link: REQUIRED } },
  },
});
/** `DocumentReference` as `us-core-documentreference` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-documentreference. */
export type UsCoreDocumentReference = DocumentReference;
export const UsCoreDocumentReference: FhirSchema<UsCoreDocumentReference> = defineProfile(DocumentReference, {
  name: 'UsCoreDocumentReference',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-documentreference',
  parts: {
    status: { min: 1, modifies: true },
    type: REQUIRED,
    category: { list: true, min: 1, slices: { uscore: { codes: codesUsCoreDocumentreferenceCategory } } },
    subject: { min: 1, targets: ['UsCorePatient', 'UsCoreDevice'] },
    author: authorRule,
    relatesTo: relatesToRule,
    content: { list: true, min: 1, parts: { attachment: REQUIRED } },
    context: { parts: { encounter: { list: true, max: 1, targets: ['UsCoreEncounter'] } } },
  },
});
const identifierRule: ElementRule = { list: true, parts: { system: REQUIRED, value: REQUIRED } };
/** `Encounter` as `us-core-encounter` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-encounter. */
export type UsCoreEncounter = Encounter;
export const UsCoreEncounter: FhirSchema<UsCoreEncounter> = defineProfile(Encounter, {
  name: 'UsCoreEncounter',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-encounter',
  parts: {
    extension: { list: true, slices: { interpreterRequired: { from: extensionUsCoreInterpreterNeededRule, max: 1 } } },
    identifier: identifierRule,
    status: { min: 1, modifies: true },
    statusHistory: { list: true, parts: { status: REQUIRED, period: REQUIRED } },
    class: REQUIRED,
    classHistory: { list: true, parts: { class: REQUIRED, period: REQUIRED } },
    type: { list: true, min: 1 },
    subject: { min: 1, targets: ['UsCorePatient'] },
    participant: { list: true, parts: { individual: { targets: ['UsCorePractitioner', 'UsCorePractitionerRole', 'UsCoreRelatedPerson'] } } },
    reasonReference: { list: true, targets: ['UsCoreConditionProblemsHealthConcerns', 'UsCoreConditionEncounterDiagnosis', 'UsCoreProcedure'] },
    diagnosis: { list: true, parts: { condition: REQUIRED } },
    location: { list: true, parts: { location: { min: 1, targets: ['UsCoreLocation'] } } },
    serviceProvider: { targets: ['UsCoreOrganization'] },
  },
});
/** `FamilyMemberHistory` as `us-core-familymemberhistory` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-familymemberhistory. */
export type UsCoreFamilyMemberHistory = FamilyMemberHistory;
export const UsCoreFamilyMemberHistory: FhirSchema<UsCoreFamilyMemberHistory> = defineProfile(FamilyMemberHistory, {
  name: 'UsCoreFamilyMemberHistory',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-familymemberhistory',
  parts: {
    extension: { list: true, slices: { recorder: { from: extensionUsCoreFamilymemberhistoryRecorderRule, max: 1 } } },
    status: { min: 1, modifies: true },
    patient: { min: 1, targets: ['UsCorePatient'] },
    relationship: REQUIRED,
    condition: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Goal` as `us-core-goal` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-goal. */
export type UsCoreGoal = Goal;
export const UsCoreGoal: FhirSchema<UsCoreGoal> = defineProfile(Goal, {
  name: 'UsCoreGoal',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-goal',
  parts: { lifecycleStatus: { min: 1, modifies: true }, description: REQUIRED, subject: { min: 1, targets: ['UsCorePatient'] }, expressedBy: recorderRule },
});
/** `Observation` as `us-core-head-circumference` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-head-circumference. */
export type UsCoreHeadCircumference = Observation;
export const UsCoreHeadCircumference: FhirSchema<UsCoreHeadCircumference> = defineProfile(Observation, {
  name: 'UsCoreHeadCircumference',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-head-circumference',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '9843-4' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    valueQuantity: valueQuantityRule3,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
const valueQuantityRule4: ElementRule = { parts: { value: REQUIRED, unit: REQUIRED, system: fixed('http://unitsofmeasure.org'), code: fixed('/min') } };
/** `Observation` as `us-core-heart-rate` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-heart-rate. */
export type UsCoreHeartRate = Observation;
export const UsCoreHeartRate: FhirSchema<UsCoreHeartRate> = defineProfile(Observation, {
  name: 'UsCoreHeartRate',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-heart-rate',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '8867-4' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    valueQuantity: valueQuantityRule4,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Immunization` as `us-core-immunization` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-immunization. */
export type UsCoreImmunization = Immunization;
export const UsCoreImmunization: FhirSchema<UsCoreImmunization> = defineProfile(Immunization, {
  name: 'UsCoreImmunization',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-immunization',
  parts: {
    status: { min: 1, modifies: true },
    vaccineCode: REQUIRED,
    patient: { min: 1, targets: ['UsCorePatient'] },
    encounter: { targets: ['UsCoreEncounter'] },
    'occurrence[x]': REQUIRED,
    location: { targets: ['UsCoreLocation'] },
    performer: { list: true, parts: { actor: { min: 1, targets: ['UsCorePractitioner', 'UsCorePractitionerRole', 'UsCoreOrganization'] } } },
    protocolApplied: { list: true, parts: { 'doseNumber[x]': REQUIRED } },
  },
});
/** `Location` as `us-core-location` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-location. */
export type UsCoreLocation = Location;
export const UsCoreLocation: FhirSchema<UsCoreLocation> = defineProfile(Location, {
  name: 'UsCoreLocation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-location',
  parts: {
    name: REQUIRED,
    type: { list: true, parts: { coding: { list: true, min: 1, parts: { system: REQUIRED, code: REQUIRED } } } },
    position: { parts: { longitude: REQUIRED, latitude: REQUIRED } },
    managingOrganization: { targets: ['UsCoreOrganization'] },
  },
});
/** `Medication` as `us-core-medication` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-medication. */
export type UsCoreMedication = Medication;
export const UsCoreMedication: FhirSchema<UsCoreMedication> = defineProfile(Medication, {
  name: 'UsCoreMedication',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-medication',
  parts: { code: REQUIRED, ingredient: { list: true, parts: { 'item[x]': REQUIRED } } },
});
const actorRule: ElementRule = { min: 1, targets: ['UsCoreOrganization', 'UsCorePractitioner', 'UsCorePatient', 'UsCorePractitionerRole', 'UsCoreRelatedPerson', 'UsCoreDevice'] };
/** `MedicationDispense` as `us-core-medicationdispense` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-medicationdispense. */
export type UsCoreMedicationDispense = MedicationDispense;
export const UsCoreMedicationDispense: FhirSchema<UsCoreMedicationDispense> = defineProfile(MedicationDispense, {
  name: 'UsCoreMedicationDispense',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-medicationdispense',
  parts: {
    status: { min: 1, modifies: true },
    'medication[x]': { min: 1, targets: ['UsCoreMedication'] },
    subject: { min: 1, targets: ['UsCorePatient'] },
    context: { targets: ['UsCoreEncounter'] },
    performer: { list: true, parts: { actor: actorRule } },
    authorizingPrescription: { list: true, targets: ['UsCoreMedicationRequest'] },
    substitution: { parts: { wasSubstituted: REQUIRED } },
  },
});
/** `MedicationRequest` as `us-core-medicationrequest` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-medicationrequest. */
export type UsCoreMedicationRequest = MedicationRequest;
export const UsCoreMedicationRequest: FhirSchema<UsCoreMedicationRequest> = defineProfile(MedicationRequest, {
  name: 'UsCoreMedicationRequest',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-medicationrequest',
  parts: {
    extension: { list: true, slices: { medicationAdherence: { from: extensionUsCoreMedicationAdherenceRule } } },
    status: { min: 1, modifies: true },
    intent: { min: 1, modifies: true },
    category: { list: true, slices: { 'us-core': {} } },
    'reported[x]': { targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCorePatient', 'UsCorePractitionerRole', 'UsCoreRelatedPerson'] },
    'medication[x]': { min: 1, targets: ['UsCoreMedication'] },
    subject: { min: 1, targets: ['UsCorePatient'] },
    encounter: { targets: ['UsCoreEncounter'] },
    requester: { targets: ['UsCorePractitioner', 'UsCorePatient', 'UsCoreOrganization', 'UsCorePractitionerRole', 'UsCoreRelatedPerson', 'UsCoreDevice'] },
    substitution: { parts: { 'allowed[x]': REQUIRED } },
  },
});
/** `Observation` as `us-core-observation-adi-documentation` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-adi-documentation. */
export type UsCoreObservationADIDocumentation = Observation;
export const UsCoreObservationADIDocumentation: FhirSchema<UsCoreObservationADIDocumentation> = defineProfile(Observation, {
  name: 'UsCoreObservationADIDocumentation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-adi-documentation',
  parts: {
    extension: {
      list: true,
      slices: {
        'supporting-info': {
          from: extensionWorkflowSupportingInfoRule,
          parts: { extension: ABSENT, url: urlRule, 'value[x]': { min: 1, types: ['Reference'] }, valueReference: { targets: ['UsCoreADIDocumentReference'] } },
        },
      },
    },
    status: { min: 1, modifies: true },
    category: {
      list: true,
      slices: { 'us-core': { max: 1, only: { coding: [{ system: 'http://hl7.org/fhir/us/core/CodeSystem/us-core-category', code: 'observation-adi-documentation' }] } } },
    },
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '45473-6' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    performer: performerRule,
    'value[x]': { types: ['CodeableConcept'] },
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `us-core-observation-clinical-result` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-clinical-result. */
export type UsCoreObservationClinicalResult = Observation;
export const UsCoreObservationClinicalResult: FhirSchema<UsCoreObservationClinicalResult> = defineProfile(Observation, {
  name: 'UsCoreObservationClinicalResult',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-clinical-result',
  parts: {
    status: { min: 1, modifies: true },
    category: { list: true, min: 1, slices: { 'us-core': { codes: codesUsCoreClinicalResultObservationCategory } } },
    code: REQUIRED,
    subject: subjectRule,
    encounter: { targets: ['UsCoreEncounter'] },
    performer: performerRule,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `us-core-observation-lab` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-lab. */
export type UsCoreObservationLab = Observation;
export const UsCoreObservationLab: FhirSchema<UsCoreObservationLab> = defineProfile(Observation, {
  name: 'UsCoreObservationLab',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-lab',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        'us-core': {
          min: 1,
          max: 1,
          only: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'laboratory' }] },
          codes: codesUsCoreClinicalResultObservationCategory,
        },
      },
    },
    code: REQUIRED,
    subject: subjectRule,
    encounter: { targets: ['UsCoreEncounter'] },
    performer: performerRule,
    specimen: { targets: ['UsCoreSpecimen'] },
    component: { list: true, parts: { code: REQUIRED } },
  },
});
const socialhistoryRule: ElementRule = { max: 1, only: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'social-history' }] } };
/** `Observation` as `us-core-observation-occupation` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-occupation. */
export type UsCoreObservationOccupation = Observation;
export const UsCoreObservationOccupation: FhirSchema<UsCoreObservationOccupation> = defineProfile(Observation, {
  name: 'UsCoreObservationOccupation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-occupation',
  parts: {
    status: { min: 1, modifies: true },
    category: { list: true, slices: { socialhistory: socialhistoryRule } },
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '11341-5' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    performer: performerRule,
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: REQUIRED,
    component: {
      list: true,
      parts: { code: REQUIRED },
      slices: { industry: { max: 1, parts: { code: fixed({ coding: [{ system: 'http://loinc.org', code: '86188-0' }] }), 'value[x]': { min: 1, types: ['CodeableConcept'] } } } },
    },
  },
});
const categoryRule2: ElementRule = { list: true, slices: { SocialHistory: socialhistoryRule } };
/** `Observation` as `us-core-observation-pregnancyintent` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-pregnancyintent. */
export type UsCoreObservationPregnancyIntent = Observation;
export const UsCoreObservationPregnancyIntent: FhirSchema<UsCoreObservationPregnancyIntent> = defineProfile(Observation, {
  name: 'UsCoreObservationPregnancyIntent',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-pregnancyintent',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule2,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '86645-9' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime'] },
    effectiveDateTime: REQUIRED,
    performer: performerRule,
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: REQUIRED,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `us-core-observation-pregnancystatus` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-pregnancystatus. */
export type UsCoreObservationPregnancyStatus = Observation;
export const UsCoreObservationPregnancyStatus: FhirSchema<UsCoreObservationPregnancyStatus> = defineProfile(Observation, {
  name: 'UsCoreObservationPregnancyStatus',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-pregnancystatus',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule2,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '82810-3' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime'] },
    effectiveDateTime: REQUIRED,
    performer: performerRule,
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: REQUIRED,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
const performerRule2: ElementRule = { list: true, targets: ['UsCorePractitioner', 'UsCorePatient', 'UsCoreOrganization', 'UsCoreCareTeam', 'UsCoreRelatedPerson'] };
/** `Observation` as `us-core-observation-screening-assessment` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-screening-assessment. */
export type UsCoreObservationScreeningAssessment = Observation;
export const UsCoreObservationScreeningAssessment: FhirSchema<UsCoreObservationScreeningAssessment> = defineProfile(Observation, {
  name: 'UsCoreObservationScreeningAssessment',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-screening-assessment',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        survey: { min: 1, max: 1, only: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'survey' }] } },
        'screening-assessment': {},
      },
    },
    code: REQUIRED,
    subject: subjectRule,
    performer: performerRule2,
    hasMember: { list: true, targets: ['UsCoreObservationScreeningAssessment'] },
    derivedFrom: { list: true, targets: ['UsCoreObservationScreeningAssessment', 'UsCoreQuestionnaireResponse', 'UsCoreDocumentReference'] },
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `us-core-observation-sexual-orientation` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-sexual-orientation. */
export type UsCoreObservationSexualOrientation = Observation;
export const UsCoreObservationSexualOrientation: FhirSchema<UsCoreObservationSexualOrientation> = defineProfile(Observation, {
  name: 'UsCoreObservationSexualOrientation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-sexual-orientation',
  parts: {
    status: { min: 1, modifies: true },
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '76690-7' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Organization` as `us-core-organization` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-organization. */
export type UsCoreOrganization = Organization;
export const UsCoreOrganization: FhirSchema<UsCoreOrganization> = defineProfile(Organization, {
  name: 'UsCoreOrganization',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-organization',
  parts: {
    identifier: {
      list: true,
      slices: {
        NPI: { only: { system: 'http://hl7.org/fhir/sid/us-npi' } },
        CLIA: { only: { system: 'urn:oid:2.16.840.1.113883.4.7' } },
        NAIC: { only: { system: 'urn:oid:2.16.840.1.113883.6.300' } },
      },
    },
    active: { min: 1, modifies: true },
    name: REQUIRED,
    address: { list: true, parts: { line: { list: true, max: 4 } } },
  },
});
/** `Patient` as `us-core-patient` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-patient. */
export type UsCorePatient = Patient;
export const UsCorePatient: FhirSchema<UsCorePatient> = defineProfile(Patient, {
  name: 'UsCorePatient',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-patient',
  parts: {
    extension: {
      list: true,
      slices: {
        race: { from: extensionUsCoreRaceRule, max: 1 },
        ethnicity: { from: extensionUsCoreEthnicityRule, max: 1 },
        tribalAffiliation: { from: extensionUsCoreTribalAffiliationRule },
        sex: { from: extensionUsCoreIndividualSexRule, max: 1 },
        interpreterRequired: { from: extensionUsCoreInterpreterNeededRule, max: 1 },
      },
    },
    identifier: { list: true, min: 1, parts: { system: REQUIRED, value: REQUIRED } },
    name: { list: true, min: 1 },
    telecom: identifierRule,
    communication: { list: true, parts: { language: REQUIRED } },
    link: { list: true, modifies: true, parts: { other: REQUIRED, type: REQUIRED } },
  },
});
/** `Practitioner` as `us-core-practitioner` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-practitioner. */
export type UsCorePractitioner = Practitioner;
export const UsCorePractitioner: FhirSchema<UsCorePractitioner> = defineProfile(Practitioner, {
  name: 'UsCorePractitioner',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-practitioner',
  parts: {
    identifier: {
      list: true,
      min: 1,
      parts: { system: REQUIRED, value: REQUIRED },
      slices: {
        NPI: { only: { system: 'http://hl7.org/fhir/sid/us-npi' }, parts: { system: REQUIRED, value: REQUIRED } },
        NCSBNID: { only: { system: 'http://terminology.hl7.org/NamingSystem/NCSBNID' }, parts: { system: REQUIRED, value: REQUIRED } },
      },
    },
    name: { list: true, min: 1, parts: { family: REQUIRED } },
    address: { list: true, parts: { line: { list: true, max: 4 } } },
    qualification: { list: true, parts: { code: REQUIRED } },
  },
});
/** `PractitionerRole` as `us-core-practitionerrole` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-practitionerrole. */
export type UsCorePractitionerRole = PractitionerRole;
export const UsCorePractitionerRole: FhirSchema<UsCorePractitionerRole> = defineProfile(PractitionerRole, {
  name: 'UsCorePractitionerRole',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-practitionerrole',
  parts: {
    practitioner: { targets: ['UsCorePractitioner'] },
    organization: { targets: ['UsCoreOrganization'] },
    location: { list: true, targets: ['UsCoreLocation'] },
    telecom: identifierRule,
    notAvailable: { list: true, parts: { description: REQUIRED } },
  },
});
/** `Procedure` as `us-core-procedure` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-procedure. */
export type UsCoreProcedure = Procedure;
export const UsCoreProcedure: FhirSchema<UsCoreProcedure> = defineProfile(Procedure, {
  name: 'UsCoreProcedure',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-procedure',
  parts: {
    basedOn: { list: true, targets: ['UsCoreCarePlan', 'UsCoreServiceRequest'] },
    status: { min: 1, modifies: true },
    code: REQUIRED,
    subject: { min: 1, targets: ['UsCorePatient'] },
    encounter: { targets: ['UsCoreEncounter'] },
    performer: {
      list: true,
      parts: { actor: { min: 1, targets: ['UsCorePractitioner', 'UsCorePractitionerRole', 'UsCoreOrganization', 'UsCorePatient', 'UsCoreRelatedPerson', 'UsCoreDevice'] } },
    },
    focalDevice: { list: true, parts: { manipulated: REQUIRED } },
  },
});
/** `Provenance` as `us-core-provenance` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-provenance. */
export type UsCoreProvenance = Provenance;
export const UsCoreProvenance: FhirSchema<UsCoreProvenance> = defineProfile(Provenance, {
  name: 'UsCoreProvenance',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-provenance',
  parts: {
    target: { list: true, min: 1 },
    recorded: REQUIRED,
    agent: {
      list: true,
      min: 1,
      parts: { who: actorRule, onBehalfOf: { targets: ['UsCoreOrganization'] } },
      slices: {
        ProvenanceAuthor: {
          parts: {
            who: actorRule,
            onBehalfOf: { targets: ['UsCoreOrganization'] },
            type: fixed({ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/provenance-participant-type', code: 'author' }] }),
          },
        },
        ProvenanceTransmitter: {
          parts: {
            who: actorRule,
            onBehalfOf: { targets: ['UsCoreOrganization'] },
            type: fixed({ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/provenance-participant-type', code: 'transmitter' }] }),
          },
        },
      },
    },
    entity: { list: true, parts: { role: REQUIRED, what: REQUIRED } },
  },
});
/** `Observation` as `us-core-pulse-oximetry` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-pulse-oximetry. */
export type UsCorePulseOximetry = Observation;
export const UsCorePulseOximetry: FhirSchema<UsCorePulseOximetry> = defineProfile(Observation, {
  name: 'UsCorePulseOximetry',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-pulse-oximetry',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 2,
          slices: {
            PulseOx: { min: 1, max: 1, only: { system: 'http://loinc.org', code: '59408-5' } },
            O2Sat: { min: 1, max: 1, only: { system: 'http://loinc.org', code: '2708-6' } },
          },
        },
      },
    },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    valueQuantity: valueQuantityRule,
    component: {
      list: true,
      parts: { code: REQUIRED },
      slices: {
        FlowRate: {
          max: 1,
          parts: {
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '3151-8' }] }),
            'value[x]': { types: ['Quantity'] },
            valueQuantity: { parts: { value: REQUIRED, unit: REQUIRED, system: fixed('http://unitsofmeasure.org'), code: fixed('L/min') } },
          },
        },
        Concentration: {
          max: 1,
          parts: { code: fixed({ coding: [{ system: 'http://loinc.org', code: '3150-0' }] }), 'value[x]': { types: ['Quantity'] }, valueQuantity: valueQuantityRule },
        },
      },
    },
  },
});
/** `QuestionnaireResponse` as `us-core-questionnaireresponse` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-questionnaireresponse. */
export type UsCoreQuestionnaireResponse = QuestionnaireResponse;
export const UsCoreQuestionnaireResponse: FhirSchema<UsCoreQuestionnaireResponse> = defineProfile(QuestionnaireResponse, {
  name: 'UsCoreQuestionnaireResponse',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-questionnaireresponse',
  parts: {
    extension: {
      list: true,
      slices: {
        adheresTo: { from: extensionWorkflowAdheresToRule, parts: { extension: ABSENT, url: urlRule2, 'value[x]': { min: 1, types: ['Canonical', 'Reference', 'Uri'] } } },
        triggeredBy: {
          from: extensionWorkflowTriggeredByRule,
          max: 1,
          parts: { extension: ABSENT, url: urlRule3, 'value[x]': { min: 1, types: ['Canonical', 'Reference', 'Uri'] } },
        },
        signature: { from: extensionQuestionnaireresponseSignatureRule },
        completionMode: { from: extensionQuestionnaireresponseCompletionModeRule, max: 1 },
      },
    },
    questionnaire: REQUIRED,
    _questionnaire: {
      parts: {
        extension: { list: true, slices: { questionnaireDisplay: { from: extensionDisplayRule, max: 1 }, url: { from: extensionUsCoreExtensionQuestionnaireUriRule, max: 1 } } },
      },
    },
    status: { min: 1, modifies: true },
    subject: { min: 1, targets: ['UsCorePatient'] },
    authored: REQUIRED,
    author: { targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCorePatient', 'UsCoreDevice', 'UsCoreRelatedPerson'] },
    source: {
      parts: {
        extension: {
          list: true,
          slices: { r5Source: { from: extensionAlternateReferenceRule, max: 1, parts: { extension: ABSENT, url: urlRule4, 'value[x]': { min: 1, types: ['Reference'] } } } },
        },
      },
    },
    item: {
      list: true,
      parts: {
        extension: {
          list: true,
          slices: { itemMedia: { from: extensionSdcQuestionnaireItemMediaRule, max: 1 }, ItemSignature: { from: extensionQuestionnaireresponseSignatureRule } },
        },
        linkId: REQUIRED,
        answer: {
          list: true,
          parts: {
            extension: {
              list: true,
              slices: { itemAnswerMedia: { from: extensionSdcQuestionnaireItemAnswerMediaRule, max: 1 }, itemWeight: { from: extensionItemWeightRule, max: 1 } },
            },
          },
        },
      },
    },
  },
});
/** `RelatedPerson` as `us-core-relatedperson` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-relatedperson. */
export type UsCoreRelatedPerson = RelatedPerson;
export const UsCoreRelatedPerson: FhirSchema<UsCoreRelatedPerson> = defineProfile(RelatedPerson, {
  name: 'UsCoreRelatedPerson',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-relatedperson',
  parts: { active: { min: 1, modifies: true }, patient: { min: 1, targets: ['UsCorePatient'] }, communication: { list: true, parts: { language: REQUIRED } } },
});
/** `Observation` as `us-core-respiratory-rate` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-respiratory-rate. */
export type UsCoreRespiratoryRate = Observation;
export const UsCoreRespiratoryRate: FhirSchema<UsCoreRespiratoryRate> = defineProfile(Observation, {
  name: 'UsCoreRespiratoryRate',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-respiratory-rate',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '9279-1' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    valueQuantity: valueQuantityRule4,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `ServiceRequest` as `us-core-servicerequest` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-servicerequest. */
export type UsCoreServiceRequest = ServiceRequest;
export const UsCoreServiceRequest: FhirSchema<UsCoreServiceRequest> = defineProfile(ServiceRequest, {
  name: 'UsCoreServiceRequest',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-servicerequest',
  parts: {
    status: { min: 1, modifies: true },
    intent: { min: 1, modifies: true },
    category: { list: true, slices: { 'us-core': {} } },
    code: REQUIRED,
    subject: { min: 1, targets: ['UsCorePatient', 'UsCoreLocation', 'UsCoreDevice'] },
    encounter: { targets: ['UsCoreEncounter'] },
    requester: { targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCorePatient', 'UsCoreRelatedPerson', 'UsCoreDevice'] },
  },
});
/** `Observation` as `us-core-simple-observation` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-simple-observation. */
export type UsCoreSimpleObservation = Observation;
export const UsCoreSimpleObservation: FhirSchema<UsCoreSimpleObservation> = defineProfile(Observation, {
  name: 'UsCoreSimpleObservation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-simple-observation',
  parts: {
    status: { min: 1, modifies: true },
    category: { list: true, min: 1, slices: { 'us-core': {} } },
    code: REQUIRED,
    subject: subjectRule,
    performer: performerRule2,
    derivedFrom: { list: true, targets: ['UsCoreDocumentReference', 'UsCoreQuestionnaireResponse'] },
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `us-core-smokingstatus` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-smokingstatus. */
export type UsCoreSmokingStatus = Observation;
export const UsCoreSmokingStatus: FhirSchema<UsCoreSmokingStatus> = defineProfile(Observation, {
  name: 'UsCoreSmokingStatus',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-smokingstatus',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: { SocialHistory: { min: 1, max: 1, only: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'social-history' }] } } },
    },
    code: REQUIRED,
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    'value[x]': REQUIRED,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Specimen` as `us-core-specimen` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-specimen. */
export type UsCoreSpecimen = Specimen;
export const UsCoreSpecimen: FhirSchema<UsCoreSpecimen> = defineProfile(Specimen, {
  name: 'UsCoreSpecimen',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-specimen',
  parts: { type: REQUIRED, subject: { targets: ['UsCorePatient', 'UsCoreDevice', 'UsCoreLocation'] } },
});
/** `Observation` as `us-core-treatment-intervention-preference` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-treatment-intervention-preference. */
export type UsCoreTreatmentInterventionPreference = Observation;
export const UsCoreTreatmentInterventionPreference: FhirSchema<UsCoreTreatmentInterventionPreference> = defineProfile(Observation, {
  name: 'UsCoreTreatmentInterventionPreference',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-treatment-intervention-preference',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      slices: { 'us-core': { max: 1, only: { coding: [{ system: 'http://hl7.org/fhir/us/core/CodeSystem/us-core-category', code: 'treatment-intervention-preference' }] } } },
    },
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '75773-2' }] }),
    subject: { min: 1, targets: ['UsCorePatient'] },
    performer: performerRule,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
/** `Observation` as `us-core-vital-signs` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-vital-signs. */
export type UsCoreVitalSigns = Observation;
export const UsCoreVitalSigns: FhirSchema<UsCoreVitalSigns> = defineProfile(Observation, {
  name: 'UsCoreVitalSigns',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-vital-signs',
  parts: {
    status: { min: 1, modifies: true },
    category: categoryRule,
    code: REQUIRED,
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: performerRule,
    component: { list: true, parts: { code: REQUIRED } },
  },
});
