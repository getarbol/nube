/**
 * US Core, what every health record of the United States answers in FHIR: its profiles.
 *
 * Written by scripts/generate-guides.ts from version 9.0.0 (HL7, CC0 1.0): its rules, codes and addresses, and none
 * of its texts. Edit the script, not this file.
 */
import type {
  AllergyIntolerance,
  CarePlan,
  CareTeam,
  Condition,
  Coverage,
  Device,
  DiagnosticReport,
  DocumentReference,
  Encounter,
  FamilyMemberHistory,
  Goal,
  Immunization,
  Location,
  Medication,
  MedicationDispense,
  MedicationRequest,
  Observation,
  Organization,
  Patient,
  Practitioner,
  PractitionerRole,
  Procedure,
  Provenance,
  QuestionnaireResponse,
  RelatedPerson,
  ServiceRequest,
  Specimen,
} from '../r4/index';
import { defineExtension } from './extension';
import type { ExtensionProfile } from './extension';
import { defineProfile } from './profile';
import type { Profile } from './profile';
import type { Codes } from './rules';

/** The extension `extension-DocumentReference.attester`: http://hl7.org/fhir/5.0/StructureDefinition/extension-DocumentReference.attester. */
export const ExtensionDocumentReferenceAttester: ExtensionProfile = defineExtension({
  parts: {
    url: { min: 1, only: 'http://hl7.org/fhir/5.0/StructureDefinition/extension-DocumentReference.attester' },
  },
});
const codesUsCoreNarrativeStatus: Codes = [
  ['additional', 'additional'],
  ['generated', 'generated'],
];
/** The extension `condition-assertedDate`: http://hl7.org/fhir/StructureDefinition/condition-assertedDate. */
export const ExtensionConditionAssertedDate: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/condition-assertedDate' } },
});
const codesUsCoreDiagnosticreportCategory: Codes = [
  ['LP29684-5', 'Radiology'],
  ['LP29708-2', 'Cardiology'],
  ['LP7839-6', 'Pathology'],
];
const codesUsCoreDocumentreferenceCategory: Codes = [['clinical-note', 'Clinical Note']];
/** The extension `us-core-interpreter-needed`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-interpreter-needed. */
export const ExtensionUsCoreInterpreterNeeded: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-interpreter-needed' },
    'value[x]': { min: 1 },
  },
});
/** The extension `us-core-familymemberhistory-recorder`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-familymemberhistory-recorder. */
export const ExtensionUsCoreFamilymemberhistoryRecorder: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: {
      min: 1,
      only: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-familymemberhistory-recorder',
    },
    'value[x]': { min: 1 },
    valueReference: {
      targets: ['UsCorePractitioner', 'UsCorePractitionerRole', 'UsCorePatient', 'UsCoreRelatedPerson'],
    },
  },
});
/** The extension `us-core-medication-adherence`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-medication-adherence. */
export const ExtensionUsCoreMedicationAdherence: ExtensionProfile = defineExtension({
  parts: {
    extension: {
      list: true,
      min: 2,
      slices: {
        medicationAdherence: {
          min: 1,
          max: 1,
          parts: { url: { min: 1, only: 'medicationAdherence' }, 'value[x]': { min: 1 } },
        },
        dateAsserted: {
          min: 1,
          max: 1,
          parts: { url: { min: 1, only: 'dateAsserted' }, 'value[x]': { min: 1 } },
        },
        informationSource: { parts: { url: { min: 1, only: 'informationSource' }, 'value[x]': { min: 1 } } },
      },
    },
    url: { min: 1, only: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-medication-adherence' },
    'value[x]': { max: 0 },
  },
});
/** The extension `workflow-supportingInfo`: http://hl7.org/fhir/StructureDefinition/workflow-supportingInfo. */
export const ExtensionWorkflowSupportingInfo: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/workflow-supportingInfo' } },
});
const codesUsCoreClinicalResultObservationCategory: Codes = [
  ['laboratory', 'Laboratory'],
  ['exam', 'Exam'],
  ['therapy', 'Therapy'],
  ['imaging', 'Imaging'],
  ['procedure', 'Procedure'],
  ['vital-signs', 'Vital Signs'],
  ['activity', 'Activity'],
];
/** The extension `us-core-race`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-race. */
export const ExtensionUsCoreRace: ExtensionProfile = defineExtension({
  parts: {
    extension: {
      list: true,
      min: 1,
      slices: {
        ombCategory: { max: 6, parts: { url: { min: 1, only: 'ombCategory' }, 'value[x]': { min: 1 } } },
        detailed: { parts: { url: { min: 1, only: 'detailed' }, 'value[x]': { min: 1 } } },
        text: { min: 1, max: 1, parts: { url: { min: 1, only: 'text' }, 'value[x]': { min: 1 } } },
      },
    },
    url: { min: 1, only: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-race' },
    'value[x]': { max: 0 },
  },
});
/** The extension `us-core-ethnicity`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-ethnicity. */
export const ExtensionUsCoreEthnicity: ExtensionProfile = defineExtension({
  parts: {
    extension: {
      list: true,
      min: 1,
      slices: {
        ombCategory: { max: 1, parts: { url: { min: 1, only: 'ombCategory' }, 'value[x]': { min: 1 } } },
        detailed: { parts: { url: { min: 1, only: 'detailed' }, 'value[x]': { min: 1 } } },
        text: { min: 1, max: 1, parts: { url: { min: 1, only: 'text' }, 'value[x]': { min: 1 } } },
      },
    },
    url: { min: 1, only: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-ethnicity' },
    'value[x]': { max: 0 },
  },
});
/** The extension `us-core-tribal-affiliation`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-tribal-affiliation. */
export const ExtensionUsCoreTribalAffiliation: ExtensionProfile = defineExtension({
  parts: {
    extension: {
      list: true,
      min: 1,
      slices: {
        tribalAffiliation: {
          min: 1,
          max: 1,
          parts: { url: { min: 1, only: 'tribalAffiliation' }, 'value[x]': { min: 1 } },
        },
        isEnrolled: { max: 1, parts: { url: { min: 1, only: 'isEnrolled' }, 'value[x]': { min: 1 } } },
      },
    },
    url: { min: 1, only: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-tribal-affiliation' },
    'value[x]': { max: 0 },
  },
});
/** The extension `us-core-individual-sex`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-individual-sex. */
export const ExtensionUsCoreIndividualSex: ExtensionProfile = defineExtension({
  parts: {
    url: { min: 1, only: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-individual-sex' },
    'value[x]': { min: 1 },
  },
});
/** The extension `workflow-adheresTo`: http://hl7.org/fhir/StructureDefinition/workflow-adheresTo. */
export const ExtensionWorkflowAdheresTo: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/workflow-adheresTo' } },
});
/** The extension `workflow-triggeredBy`: http://hl7.org/fhir/StructureDefinition/workflow-triggeredBy. */
export const ExtensionWorkflowTriggeredBy: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/workflow-triggeredBy' } },
});
/** The extension `questionnaireresponse-signature`: http://hl7.org/fhir/StructureDefinition/questionnaireresponse-signature. */
export const ExtensionQuestionnaireresponseSignature: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/questionnaireresponse-signature' } },
});
/** The extension `questionnaireresponse-completionMode`: http://hl7.org/fhir/StructureDefinition/questionnaireresponse-completionMode. */
export const ExtensionQuestionnaireresponseCompletionMode: ExtensionProfile = defineExtension({
  parts: {
    url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/questionnaireresponse-completionMode' },
  },
});
/** The extension `display`: http://hl7.org/fhir/StructureDefinition/display. */
export const ExtensionDisplay: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/display' } },
});
/** The extension `us-core-extension-questionnaire-uri`: http://hl7.org/fhir/us/core/StructureDefinition/us-core-extension-questionnaire-uri. */
export const ExtensionUsCoreExtensionQuestionnaireUri: ExtensionProfile = defineExtension({
  parts: {
    url: {
      min: 1,
      only: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-extension-questionnaire-uri',
    },
  },
});
/** The extension `alternate-reference`: http://hl7.org/fhir/StructureDefinition/alternate-reference. */
export const ExtensionAlternateReference: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/alternate-reference' } },
});
/** The extension `sdc-questionnaire-itemMedia`: http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-itemMedia. */
export const ExtensionSdcQuestionnaireItemMedia: ExtensionProfile = defineExtension({
  parts: {
    url: { min: 1, only: 'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-itemMedia' },
  },
});
/** The extension `sdc-questionnaire-itemAnswerMedia`: http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-itemAnswerMedia. */
export const ExtensionSdcQuestionnaireItemAnswerMedia: ExtensionProfile = defineExtension({
  parts: {
    url: { min: 1, only: 'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-itemAnswerMedia' },
  },
});
/** The extension `itemWeight`: http://hl7.org/fhir/StructureDefinition/itemWeight. */
export const ExtensionItemWeight: ExtensionProfile = defineExtension({
  parts: { url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/itemWeight' } },
});
/** `Observation` as `head-occipital-frontal-circumference-percentile` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/head-occipital-frontal-circumference-percentile. */
export const UsCoreHeadOccipitalFrontalCircumferencePercentile: Profile<Observation> = defineProfile({
  name: 'UsCoreHeadOccipitalFrontalCircumferencePercentile',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/head-occipital-frontal-circumference-percentile',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '8289-1' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        unit: { min: 1 },
        system: { min: 1, only: 'http://unitsofmeasure.org' },
        code: { min: 1, only: '%' },
      },
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `pediatric-bmi-for-age` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/pediatric-bmi-for-age. */
export const UsCorePediatricBMIforAge: Profile<Observation> = defineProfile({
  name: 'UsCorePediatricBMIforAge',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/pediatric-bmi-for-age',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '59576-9' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        unit: { min: 1 },
        system: { min: 1, only: 'http://unitsofmeasure.org' },
        code: { min: 1, only: '%' },
      },
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `pediatric-weight-for-height` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/pediatric-weight-for-height. */
export const UsCorePediatricWeightForHeight: Profile<Observation> = defineProfile({
  name: 'UsCorePediatricWeightForHeight',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/pediatric-weight-for-height',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '77606-2' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        unit: { min: 1 },
        system: { min: 1, only: 'http://unitsofmeasure.org' },
        code: { min: 1, only: '%' },
      },
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `DocumentReference` as `us-core-adi-documentreference` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-adi-documentreference. */
export const UsCoreADIDocumentReference: Profile<DocumentReference> = defineProfile({
  name: 'UsCoreADIDocumentReference',
  resourceType: 'DocumentReference',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-adi-documentreference',
  parts: {
    extension: { list: true, slices: { 'fhir5-attester': { from: ExtensionDocumentReferenceAttester } } },
    status: { min: 1, modifies: true },
    type: { min: 1 },
    category: { list: true, min: 1, slices: { adi: {} } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    author: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCorePractitionerRole',
        'UsCoreRelatedPerson',
        'UsCoreDevice',
      ],
    },
    relatesTo: { list: true, parts: { code: { min: 1 }, target: { min: 1 } } },
    content: { list: true, min: 1, parts: { attachment: { min: 1 } } },
  },
});
/** `AllergyIntolerance` as `us-core-allergyintolerance` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-allergyintolerance. */
export const UsCoreAllergyIntolerance: Profile<AllergyIntolerance> = defineProfile({
  name: 'UsCoreAllergyIntolerance',
  resourceType: 'AllergyIntolerance',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-allergyintolerance',
  parts: {
    code: { min: 1 },
    patient: { min: 1, targets: ['UsCorePatient'] },
    recorder: { targets: ['UsCorePractitioner', 'UsCorePatient', 'UsCoreRelatedPerson'] },
    reaction: { list: true, parts: { manifestation: { list: true, min: 1 } } },
  },
});
/** `Observation` as `us-core-average-blood-pressure` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-average-blood-pressure. */
export const UsCoreAverageBloodPressure: Profile<Observation> = defineProfile({
  name: 'UsCoreAverageBloodPressure',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-average-blood-pressure',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '96607-7' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    'value[x]': { max: 0 },
    component: {
      list: true,
      min: 2,
      parts: { code: { min: 1 } },
      slices: {
        systolic: {
          min: 1,
          max: 1,
          parts: {
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '96608-5' }] } },
            'value[x]': { types: ['Quantity'] },
            valueQuantity: {
              parts: {
                value: { min: 1 },
                unit: { min: 1 },
                system: { min: 1, only: 'http://unitsofmeasure.org' },
                code: { min: 1, only: 'mm[Hg]' },
              },
            },
          },
        },
        diastolic: {
          min: 1,
          max: 1,
          parts: {
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '96609-3' }] } },
            'value[x]': { types: ['Quantity'] },
            valueQuantity: {
              parts: {
                value: { min: 1 },
                unit: { min: 1 },
                system: { min: 1, only: 'http://unitsofmeasure.org' },
                code: { min: 1, only: 'mm[Hg]' },
              },
            },
          },
        },
      },
    },
  },
});
/** `Observation` as `us-core-blood-pressure` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-blood-pressure. */
export const UsCoreBloodPressure: Profile<Observation> = defineProfile({
  name: 'UsCoreBloodPressure',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-blood-pressure',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '85354-9' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    component: {
      list: true,
      min: 2,
      parts: { code: { min: 1 } },
      slices: {
        systolic: {
          min: 1,
          max: 1,
          parts: {
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '8480-6' }] } },
            'value[x]': { types: ['Quantity'] },
            valueQuantity: {
              parts: {
                value: { min: 1 },
                unit: { min: 1 },
                system: { min: 1, only: 'http://unitsofmeasure.org' },
                code: { min: 1, only: 'mm[Hg]' },
              },
            },
          },
        },
        diastolic: {
          min: 1,
          max: 1,
          parts: {
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '8462-4' }] } },
            'value[x]': { types: ['Quantity'] },
            valueQuantity: {
              parts: {
                value: { min: 1 },
                unit: { min: 1 },
                system: { min: 1, only: 'http://unitsofmeasure.org' },
                code: { min: 1, only: 'mm[Hg]' },
              },
            },
          },
        },
      },
    },
  },
});
/** `Observation` as `us-core-bmi` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-bmi. */
export const UsCoreBMI: Profile<Observation> = defineProfile({
  name: 'UsCoreBMI',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-bmi',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '39156-5' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        unit: { min: 1 },
        system: { min: 1, only: 'http://unitsofmeasure.org' },
        code: { min: 1, only: 'kg/m2' },
      },
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-body-height` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-height. */
export const UsCoreBodyHeight: Profile<Observation> = defineProfile({
  name: 'UsCoreBodyHeight',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-height',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '8302-2' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        unit: { min: 1 },
        system: { min: 1, only: 'http://unitsofmeasure.org' },
        code: { min: 1 },
      },
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-body-temperature` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-temperature. */
export const UsCoreBodyTemperature: Profile<Observation> = defineProfile({
  name: 'UsCoreBodyTemperature',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-temperature',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '8310-5' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        unit: { min: 1 },
        system: { min: 1, only: 'http://unitsofmeasure.org' },
        code: { min: 1 },
      },
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-body-weight` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-weight. */
export const UsCoreBodyWeight: Profile<Observation> = defineProfile({
  name: 'UsCoreBodyWeight',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-body-weight',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '29463-7' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        unit: { min: 1 },
        system: { min: 1, only: 'http://unitsofmeasure.org' },
        code: { min: 1 },
      },
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-care-experience-preference` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-care-experience-preference. */
export const UsCoreCareExperiencePreference: Profile<Observation> = defineProfile({
  name: 'UsCoreCareExperiencePreference',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-care-experience-preference',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      slices: {
        'us-core': {
          max: 1,
          only: {
            coding: [
              {
                system: 'http://hl7.org/fhir/us/core/CodeSystem/us-core-category',
                code: 'care-experience-preference',
              },
            ],
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '95541-9' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `CarePlan` as `us-core-careplan` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-careplan. */
export const UsCoreCarePlan: Profile<CarePlan> = defineProfile({
  name: 'UsCoreCarePlan',
  resourceType: 'CarePlan',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-careplan',
  parts: {
    text: { parts: { status: { min: 1, codes: codesUsCoreNarrativeStatus }, div: { min: 1 } } },
    status: { min: 1, modifies: true },
    intent: { min: 1, modifies: true },
    subject: { min: 1, targets: ['UsCorePatient'] },
    contributor: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
        'UsCoreDevice',
      ],
    },
    addresses: { list: true, targets: ['UsCoreConditionProblemsHealthConcerns'] },
    activity: { list: true, parts: { detail: { parts: { status: { min: 1 } } } } },
  },
});
/** `CareTeam` as `us-core-careteam` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-careteam. */
export const UsCoreCareTeam: Profile<CareTeam> = defineProfile({
  name: 'UsCoreCareTeam',
  resourceType: 'CareTeam',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-careteam',
  parts: {
    subject: { min: 1, targets: ['UsCorePatient'] },
    participant: {
      list: true,
      min: 1,
      parts: {
        role: { list: true, min: 1, max: 1 },
        member: {
          min: 1,
          targets: [
            'UsCorePractitioner',
            'UsCoreOrganization',
            'UsCorePatient',
            'UsCorePractitionerRole',
            'UsCoreCareTeam',
            'UsCoreRelatedPerson',
          ],
        },
      },
    },
  },
});
/** `Condition` as `us-core-condition-encounter-diagnosis` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-condition-encounter-diagnosis. */
export const UsCoreConditionEncounterDiagnosis: Profile<Condition> = defineProfile({
  name: 'UsCoreConditionEncounterDiagnosis',
  resourceType: 'Condition',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-condition-encounter-diagnosis',
  parts: {
    category: {
      list: true,
      min: 1,
      slices: {
        'us-core': {
          min: 1,
          max: 1,
          only: {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/condition-category',
                code: 'encounter-diagnosis',
              },
            ],
          },
        },
      },
    },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient'] },
    encounter: { targets: ['UsCoreEncounter'] },
    recorder: { targets: ['UsCorePractitioner', 'UsCorePatient', 'UsCoreRelatedPerson'] },
  },
});
/** `Condition` as `us-core-condition-problems-health-concerns` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-condition-problems-health-concerns. */
export const UsCoreConditionProblemsHealthConcerns: Profile<Condition> = defineProfile({
  name: 'UsCoreConditionProblemsHealthConcerns',
  resourceType: 'Condition',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-condition-problems-health-concerns',
  parts: {
    extension: { list: true, slices: { assertedDate: { from: ExtensionConditionAssertedDate, max: 1 } } },
    category: { list: true, min: 1, slices: { 'us-core': { min: 1 }, 'screening-assessment': {} } },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient'] },
    recorder: { targets: ['UsCorePractitioner', 'UsCorePatient', 'UsCoreRelatedPerson'] },
  },
});
/** `Coverage` as `us-core-coverage` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-coverage. */
export const UsCoreCoverage: Profile<Coverage> = defineProfile({
  name: 'UsCoreCoverage',
  resourceType: 'Coverage',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-coverage',
  parts: {
    identifier: {
      list: true,
      slices: {
        memberid: {
          max: 1,
          parts: {
            type: {
              min: 1,
              only: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v2-0203', code: 'MB' }] },
            },
          },
        },
      },
    },
    status: { min: 1, modifies: true },
    beneficiary: { min: 1, targets: ['UsCorePatient'] },
    relationship: { min: 1 },
    payor: {
      list: true,
      min: 1,
      max: 1,
      targets: ['UsCoreOrganization', 'UsCorePatient', 'UsCoreRelatedPerson'],
    },
    class: {
      list: true,
      parts: { type: { min: 1 }, value: { min: 1 } },
      slices: {
        group: {
          max: 1,
          parts: {
            type: {
              min: 1,
              only: {
                coding: [{ system: 'http://terminology.hl7.org/CodeSystem/coverage-class', code: 'group' }],
              },
            },
            value: { min: 1 },
          },
        },
        plan: {
          max: 1,
          parts: {
            type: {
              min: 1,
              only: {
                coding: [{ system: 'http://terminology.hl7.org/CodeSystem/coverage-class', code: 'plan' }],
              },
            },
            value: { min: 1 },
          },
        },
      },
    },
    costToBeneficiary: {
      list: true,
      parts: { 'value[x]': { min: 1 }, exception: { list: true, parts: { type: { min: 1 } } } },
    },
  },
});
/** `Device` as `us-core-device` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-device. */
export const UsCoreDevice: Profile<Device> = defineProfile({
  name: 'UsCoreDevice',
  resourceType: 'Device',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-device',
  parts: {
    udiCarrier: { list: true, max: 1, parts: { deviceIdentifier: { min: 1 } } },
    deviceName: { list: true, parts: { name: { min: 1 }, type: { min: 1 } } },
    type: { min: 1 },
    specialization: { list: true, parts: { systemType: { min: 1 } } },
    version: { list: true, parts: { value: { min: 1 } } },
    property: { list: true, parts: { type: { min: 1 } } },
    patient: { targets: ['UsCorePatient'] },
  },
});
/** `DiagnosticReport` as `us-core-diagnosticreport-lab` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-diagnosticreport-lab. */
export const UsCoreDiagnosticReportLab: Profile<DiagnosticReport> = defineProfile({
  name: 'UsCoreDiagnosticReportLab',
  resourceType: 'DiagnosticReport',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-diagnosticreport-lab',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        LaboratorySlice: {
          min: 1,
          max: 1,
          only: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v2-0074', code: 'LAB' }] },
        },
      },
    },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient', 'UsCoreDevice', 'UsCoreLocation'] },
    encounter: { targets: ['UsCoreEncounter'] },
    performer: {
      list: true,
      targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCoreCareTeam', 'UsCorePractitionerRole'],
    },
    resultsInterpreter: {
      list: true,
      targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCoreCareTeam'],
    },
    result: { list: true, targets: ['UsCoreObservationLab'] },
    media: { list: true, parts: { link: { min: 1 } } },
  },
});
/** `DiagnosticReport` as `us-core-diagnosticreport-note` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-diagnosticreport-note. */
export const UsCoreDiagnosticReportNote: Profile<DiagnosticReport> = defineProfile({
  name: 'UsCoreDiagnosticReportNote',
  resourceType: 'DiagnosticReport',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-diagnosticreport-note',
  parts: {
    status: { min: 1, modifies: true },
    category: { list: true, min: 1, slices: { 'us-core': { codes: codesUsCoreDiagnosticreportCategory } } },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient', 'UsCoreDevice', 'UsCoreLocation'] },
    encounter: { targets: ['UsCoreEncounter'] },
    performer: {
      list: true,
      targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCorePractitionerRole', 'UsCoreCareTeam'],
    },
    resultsInterpreter: {
      list: true,
      targets: ['UsCorePractitioner', 'UsCoreOrganization', 'UsCoreCareTeam'],
    },
    result: { list: true, targets: ['UsCoreObservationClinicalResult', 'UsCoreObservationLab'] },
    media: { list: true, parts: { link: { min: 1 } } },
  },
});
/** `DocumentReference` as `us-core-documentreference` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-documentreference. */
export const UsCoreDocumentReference: Profile<DocumentReference> = defineProfile({
  name: 'UsCoreDocumentReference',
  resourceType: 'DocumentReference',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-documentreference',
  parts: {
    status: { min: 1, modifies: true },
    type: { min: 1 },
    category: { list: true, min: 1, slices: { uscore: { codes: codesUsCoreDocumentreferenceCategory } } },
    subject: { min: 1, targets: ['UsCorePatient', 'UsCoreDevice'] },
    author: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCorePractitionerRole',
        'UsCoreRelatedPerson',
        'UsCoreDevice',
      ],
    },
    relatesTo: { list: true, parts: { code: { min: 1 }, target: { min: 1 } } },
    content: { list: true, min: 1, parts: { attachment: { min: 1 } } },
    context: { parts: { encounter: { list: true, max: 1, targets: ['UsCoreEncounter'] } } },
  },
});
/** `Encounter` as `us-core-encounter` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-encounter. */
export const UsCoreEncounter: Profile<Encounter> = defineProfile({
  name: 'UsCoreEncounter',
  resourceType: 'Encounter',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-encounter',
  parts: {
    extension: {
      list: true,
      slices: { interpreterRequired: { from: ExtensionUsCoreInterpreterNeeded, max: 1 } },
    },
    identifier: { list: true, parts: { system: { min: 1 }, value: { min: 1 } } },
    status: { min: 1, modifies: true },
    statusHistory: { list: true, parts: { status: { min: 1 }, period: { min: 1 } } },
    class: { min: 1 },
    classHistory: { list: true, parts: { class: { min: 1 }, period: { min: 1 } } },
    type: { list: true, min: 1 },
    subject: { min: 1, targets: ['UsCorePatient'] },
    participant: {
      list: true,
      parts: {
        individual: { targets: ['UsCorePractitioner', 'UsCorePractitionerRole', 'UsCoreRelatedPerson'] },
      },
    },
    reasonReference: {
      list: true,
      targets: [
        'UsCoreConditionProblemsHealthConcerns',
        'UsCoreConditionEncounterDiagnosis',
        'UsCoreProcedure',
      ],
    },
    diagnosis: { list: true, parts: { condition: { min: 1 } } },
    location: { list: true, parts: { location: { min: 1, targets: ['UsCoreLocation'] } } },
    serviceProvider: { targets: ['UsCoreOrganization'] },
  },
});
/** `FamilyMemberHistory` as `us-core-familymemberhistory` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-familymemberhistory. */
export const UsCoreFamilyMemberHistory: Profile<FamilyMemberHistory> = defineProfile({
  name: 'UsCoreFamilyMemberHistory',
  resourceType: 'FamilyMemberHistory',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-familymemberhistory',
  parts: {
    extension: {
      list: true,
      slices: { recorder: { from: ExtensionUsCoreFamilymemberhistoryRecorder, max: 1 } },
    },
    status: { min: 1, modifies: true },
    patient: { min: 1, targets: ['UsCorePatient'] },
    relationship: { min: 1 },
    condition: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Goal` as `us-core-goal` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-goal. */
export const UsCoreGoal: Profile<Goal> = defineProfile({
  name: 'UsCoreGoal',
  resourceType: 'Goal',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-goal',
  parts: {
    lifecycleStatus: { min: 1, modifies: true },
    description: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient'] },
    expressedBy: { targets: ['UsCorePractitioner', 'UsCorePatient', 'UsCoreRelatedPerson'] },
  },
});
/** `Observation` as `us-core-head-circumference` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-head-circumference. */
export const UsCoreHeadCircumference: Profile<Observation> = defineProfile({
  name: 'UsCoreHeadCircumference',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-head-circumference',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '9843-4' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        unit: { min: 1 },
        system: { min: 1, only: 'http://unitsofmeasure.org' },
        code: { min: 1 },
      },
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-heart-rate` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-heart-rate. */
export const UsCoreHeartRate: Profile<Observation> = defineProfile({
  name: 'UsCoreHeartRate',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-heart-rate',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '8867-4' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        unit: { min: 1 },
        system: { min: 1, only: 'http://unitsofmeasure.org' },
        code: { min: 1, only: '/min' },
      },
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Immunization` as `us-core-immunization` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-immunization. */
export const UsCoreImmunization: Profile<Immunization> = defineProfile({
  name: 'UsCoreImmunization',
  resourceType: 'Immunization',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-immunization',
  parts: {
    status: { min: 1, modifies: true },
    vaccineCode: { min: 1 },
    patient: { min: 1, targets: ['UsCorePatient'] },
    encounter: { targets: ['UsCoreEncounter'] },
    'occurrence[x]': { min: 1 },
    location: { targets: ['UsCoreLocation'] },
    performer: {
      list: true,
      parts: {
        actor: { min: 1, targets: ['UsCorePractitioner', 'UsCorePractitionerRole', 'UsCoreOrganization'] },
      },
    },
    protocolApplied: { list: true, parts: { 'doseNumber[x]': { min: 1 } } },
  },
});
/** `Location` as `us-core-location` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-location. */
export const UsCoreLocation: Profile<Location> = defineProfile({
  name: 'UsCoreLocation',
  resourceType: 'Location',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-location',
  parts: {
    name: { min: 1 },
    type: {
      list: true,
      parts: { coding: { list: true, min: 1, parts: { system: { min: 1 }, code: { min: 1 } } } },
    },
    position: { parts: { longitude: { min: 1 }, latitude: { min: 1 } } },
    managingOrganization: { targets: ['UsCoreOrganization'] },
  },
});
/** `Medication` as `us-core-medication` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-medication. */
export const UsCoreMedication: Profile<Medication> = defineProfile({
  name: 'UsCoreMedication',
  resourceType: 'Medication',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-medication',
  parts: { code: { min: 1 }, ingredient: { list: true, parts: { 'item[x]': { min: 1 } } } },
});
/** `MedicationDispense` as `us-core-medicationdispense` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-medicationdispense. */
export const UsCoreMedicationDispense: Profile<MedicationDispense> = defineProfile({
  name: 'UsCoreMedicationDispense',
  resourceType: 'MedicationDispense',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-medicationdispense',
  parts: {
    status: { min: 1, modifies: true },
    'medication[x]': { min: 1, targets: ['UsCoreMedication'] },
    subject: { min: 1, targets: ['UsCorePatient'] },
    context: { targets: ['UsCoreEncounter'] },
    performer: {
      list: true,
      parts: {
        actor: {
          min: 1,
          targets: [
            'UsCoreOrganization',
            'UsCorePractitioner',
            'UsCorePatient',
            'UsCorePractitionerRole',
            'UsCoreRelatedPerson',
            'UsCoreDevice',
          ],
        },
      },
    },
    authorizingPrescription: { list: true, targets: ['UsCoreMedicationRequest'] },
    substitution: { parts: { wasSubstituted: { min: 1 } } },
  },
});
/** `MedicationRequest` as `us-core-medicationrequest` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-medicationrequest. */
export const UsCoreMedicationRequest: Profile<MedicationRequest> = defineProfile({
  name: 'UsCoreMedicationRequest',
  resourceType: 'MedicationRequest',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-medicationrequest',
  parts: {
    extension: { list: true, slices: { medicationAdherence: { from: ExtensionUsCoreMedicationAdherence } } },
    status: { min: 1, modifies: true },
    intent: { min: 1, modifies: true },
    category: { list: true, slices: { 'us-core': {} } },
    'reported[x]': {
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCorePractitionerRole',
        'UsCoreRelatedPerson',
      ],
    },
    'medication[x]': { min: 1, targets: ['UsCoreMedication'] },
    subject: { min: 1, targets: ['UsCorePatient'] },
    encounter: { targets: ['UsCoreEncounter'] },
    requester: {
      targets: [
        'UsCorePractitioner',
        'UsCorePatient',
        'UsCoreOrganization',
        'UsCorePractitionerRole',
        'UsCoreRelatedPerson',
        'UsCoreDevice',
      ],
    },
    substitution: { parts: { 'allowed[x]': { min: 1 } } },
  },
});
/** `Observation` as `us-core-observation-adi-documentation` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-adi-documentation. */
export const UsCoreObservationADIDocumentation: Profile<Observation> = defineProfile({
  name: 'UsCoreObservationADIDocumentation',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-adi-documentation',
  parts: {
    extension: {
      list: true,
      slices: {
        'supporting-info': {
          from: ExtensionWorkflowSupportingInfo,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/workflow-supportingInfo' },
            'value[x]': { min: 1 },
            valueReference: { targets: ['UsCoreADIDocumentReference'] },
          },
        },
      },
    },
    status: { min: 1, modifies: true },
    category: {
      list: true,
      slices: {
        'us-core': {
          max: 1,
          only: {
            coding: [
              {
                system: 'http://hl7.org/fhir/us/core/CodeSystem/us-core-category',
                code: 'observation-adi-documentation',
              },
            ],
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '45473-6' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    'value[x]': { types: ['CodeableConcept'] },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-observation-clinical-result` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-clinical-result. */
export const UsCoreObservationClinicalResult: Profile<Observation> = defineProfile({
  name: 'UsCoreObservationClinicalResult',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-clinical-result',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: { 'us-core': { codes: codesUsCoreClinicalResultObservationCategory } },
    },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient', 'UsCoreDevice', 'UsCoreLocation'] },
    encounter: { targets: ['UsCoreEncounter'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-observation-lab` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-lab. */
export const UsCoreObservationLab: Profile<Observation> = defineProfile({
  name: 'UsCoreObservationLab',
  resourceType: 'Observation',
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
          only: {
            coding: [
              { system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'laboratory' },
            ],
          },
          codes: codesUsCoreClinicalResultObservationCategory,
        },
      },
    },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient', 'UsCoreDevice', 'UsCoreLocation'] },
    encounter: { targets: ['UsCoreEncounter'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    specimen: { targets: ['UsCoreSpecimen'] },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-observation-occupation` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-occupation. */
export const UsCoreObservationOccupation: Profile<Observation> = defineProfile({
  name: 'UsCoreObservationOccupation',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-occupation',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      slices: {
        socialhistory: {
          max: 1,
          only: {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                code: 'social-history',
              },
            ],
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '11341-5' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: { min: 1 },
    component: {
      list: true,
      parts: { code: { min: 1 } },
      slices: {
        industry: {
          max: 1,
          parts: {
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '86188-0' }] } },
            'value[x]': { min: 1, types: ['CodeableConcept'] },
          },
        },
      },
    },
  },
});
/** `Observation` as `us-core-observation-pregnancyintent` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-pregnancyintent. */
export const UsCoreObservationPregnancyIntent: Profile<Observation> = defineProfile({
  name: 'UsCoreObservationPregnancyIntent',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-pregnancyintent',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      slices: {
        SocialHistory: {
          max: 1,
          only: {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                code: 'social-history',
              },
            ],
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '86645-9' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime'] },
    effectiveDateTime: { min: 1 },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: { min: 1 },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-observation-pregnancystatus` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-pregnancystatus. */
export const UsCoreObservationPregnancyStatus: Profile<Observation> = defineProfile({
  name: 'UsCoreObservationPregnancyStatus',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-pregnancystatus',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      slices: {
        SocialHistory: {
          max: 1,
          only: {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                code: 'social-history',
              },
            ],
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '82810-3' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime'] },
    effectiveDateTime: { min: 1 },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: { min: 1 },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-observation-screening-assessment` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-screening-assessment. */
export const UsCoreObservationScreeningAssessment: Profile<Observation> = defineProfile({
  name: 'UsCoreObservationScreeningAssessment',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-screening-assessment',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        survey: {
          min: 1,
          max: 1,
          only: {
            coding: [
              { system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'survey' },
            ],
          },
        },
        'screening-assessment': {},
      },
    },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient', 'UsCoreDevice', 'UsCoreLocation'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCorePatient',
        'UsCoreOrganization',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    hasMember: { list: true, targets: ['UsCoreObservationScreeningAssessment'] },
    derivedFrom: {
      list: true,
      targets: [
        'UsCoreObservationScreeningAssessment',
        'UsCoreQuestionnaireResponse',
        'UsCoreDocumentReference',
      ],
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-observation-sexual-orientation` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-sexual-orientation. */
export const UsCoreObservationSexualOrientation: Profile<Observation> = defineProfile({
  name: 'UsCoreObservationSexualOrientation',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-sexual-orientation',
  parts: {
    status: { min: 1, modifies: true },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '76690-7' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Organization` as `us-core-organization` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-organization. */
export const UsCoreOrganization: Profile<Organization> = defineProfile({
  name: 'UsCoreOrganization',
  resourceType: 'Organization',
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
    name: { min: 1 },
    address: { list: true, parts: { line: { list: true, max: 4 } } },
  },
});
/** `Patient` as `us-core-patient` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-patient. */
export const UsCorePatient: Profile<Patient> = defineProfile({
  name: 'UsCorePatient',
  resourceType: 'Patient',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-patient',
  parts: {
    extension: {
      list: true,
      slices: {
        race: { from: ExtensionUsCoreRace, max: 1 },
        ethnicity: { from: ExtensionUsCoreEthnicity, max: 1 },
        tribalAffiliation: { from: ExtensionUsCoreTribalAffiliation },
        sex: { from: ExtensionUsCoreIndividualSex, max: 1 },
        interpreterRequired: { from: ExtensionUsCoreInterpreterNeeded, max: 1 },
      },
    },
    identifier: { list: true, min: 1, parts: { system: { min: 1 }, value: { min: 1 } } },
    name: { list: true, min: 1 },
    telecom: { list: true, parts: { system: { min: 1 }, value: { min: 1 } } },
    communication: { list: true, parts: { language: { min: 1 } } },
    link: { list: true, modifies: true, parts: { other: { min: 1 }, type: { min: 1 } } },
  },
});
/** `Practitioner` as `us-core-practitioner` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-practitioner. */
export const UsCorePractitioner: Profile<Practitioner> = defineProfile({
  name: 'UsCorePractitioner',
  resourceType: 'Practitioner',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-practitioner',
  parts: {
    identifier: {
      list: true,
      min: 1,
      parts: { system: { min: 1 }, value: { min: 1 } },
      slices: {
        NPI: {
          only: { system: 'http://hl7.org/fhir/sid/us-npi' },
          parts: { system: { min: 1 }, value: { min: 1 } },
        },
        NCSBNID: {
          only: { system: 'http://terminology.hl7.org/NamingSystem/NCSBNID' },
          parts: { system: { min: 1 }, value: { min: 1 } },
        },
      },
    },
    name: { list: true, min: 1, parts: { family: { min: 1 } } },
    address: { list: true, parts: { line: { list: true, max: 4 } } },
    qualification: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `PractitionerRole` as `us-core-practitionerrole` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-practitionerrole. */
export const UsCorePractitionerRole: Profile<PractitionerRole> = defineProfile({
  name: 'UsCorePractitionerRole',
  resourceType: 'PractitionerRole',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-practitionerrole',
  parts: {
    practitioner: { targets: ['UsCorePractitioner'] },
    organization: { targets: ['UsCoreOrganization'] },
    location: { list: true, targets: ['UsCoreLocation'] },
    telecom: { list: true, parts: { system: { min: 1 }, value: { min: 1 } } },
    notAvailable: { list: true, parts: { description: { min: 1 } } },
  },
});
/** `Procedure` as `us-core-procedure` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-procedure. */
export const UsCoreProcedure: Profile<Procedure> = defineProfile({
  name: 'UsCoreProcedure',
  resourceType: 'Procedure',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-procedure',
  parts: {
    basedOn: { list: true, targets: ['UsCoreCarePlan', 'UsCoreServiceRequest'] },
    status: { min: 1, modifies: true },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient'] },
    encounter: { targets: ['UsCoreEncounter'] },
    performer: {
      list: true,
      parts: {
        actor: {
          min: 1,
          targets: [
            'UsCorePractitioner',
            'UsCorePractitionerRole',
            'UsCoreOrganization',
            'UsCorePatient',
            'UsCoreRelatedPerson',
            'UsCoreDevice',
          ],
        },
      },
    },
    focalDevice: { list: true, parts: { manipulated: { min: 1 } } },
  },
});
/** `Provenance` as `us-core-provenance` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-provenance. */
export const UsCoreProvenance: Profile<Provenance> = defineProfile({
  name: 'UsCoreProvenance',
  resourceType: 'Provenance',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-provenance',
  parts: {
    target: { list: true, min: 1 },
    recorded: { min: 1 },
    agent: {
      list: true,
      min: 1,
      parts: {
        who: {
          min: 1,
          targets: [
            'UsCoreOrganization',
            'UsCorePractitioner',
            'UsCorePatient',
            'UsCorePractitionerRole',
            'UsCoreRelatedPerson',
            'UsCoreDevice',
          ],
        },
        onBehalfOf: { targets: ['UsCoreOrganization'] },
      },
      slices: {
        ProvenanceAuthor: {
          parts: {
            who: {
              min: 1,
              targets: [
                'UsCoreOrganization',
                'UsCorePractitioner',
                'UsCorePatient',
                'UsCorePractitionerRole',
                'UsCoreRelatedPerson',
                'UsCoreDevice',
              ],
            },
            onBehalfOf: { targets: ['UsCoreOrganization'] },
            type: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://terminology.hl7.org/CodeSystem/provenance-participant-type',
                    code: 'author',
                  },
                ],
              },
            },
          },
        },
        ProvenanceTransmitter: {
          parts: {
            who: {
              min: 1,
              targets: [
                'UsCoreOrganization',
                'UsCorePractitioner',
                'UsCorePatient',
                'UsCorePractitionerRole',
                'UsCoreRelatedPerson',
                'UsCoreDevice',
              ],
            },
            onBehalfOf: { targets: ['UsCoreOrganization'] },
            type: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://terminology.hl7.org/CodeSystem/provenance-participant-type',
                    code: 'transmitter',
                  },
                ],
              },
            },
          },
        },
      },
    },
    entity: { list: true, parts: { role: { min: 1 }, what: { min: 1 } } },
  },
});
/** `Observation` as `us-core-pulse-oximetry` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-pulse-oximetry. */
export const UsCorePulseOximetry: Profile<Observation> = defineProfile({
  name: 'UsCorePulseOximetry',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-pulse-oximetry',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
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
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        unit: { min: 1 },
        system: { min: 1, only: 'http://unitsofmeasure.org' },
        code: { min: 1, only: '%' },
      },
    },
    component: {
      list: true,
      parts: { code: { min: 1 } },
      slices: {
        FlowRate: {
          max: 1,
          parts: {
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '3151-8' }] } },
            'value[x]': { types: ['Quantity'] },
            valueQuantity: {
              parts: {
                value: { min: 1 },
                unit: { min: 1 },
                system: { min: 1, only: 'http://unitsofmeasure.org' },
                code: { min: 1, only: 'L/min' },
              },
            },
          },
        },
        Concentration: {
          max: 1,
          parts: {
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '3150-0' }] } },
            'value[x]': { types: ['Quantity'] },
            valueQuantity: {
              parts: {
                value: { min: 1 },
                unit: { min: 1 },
                system: { min: 1, only: 'http://unitsofmeasure.org' },
                code: { min: 1, only: '%' },
              },
            },
          },
        },
      },
    },
  },
});
/** `QuestionnaireResponse` as `us-core-questionnaireresponse` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-questionnaireresponse. */
export const UsCoreQuestionnaireResponse: Profile<QuestionnaireResponse> = defineProfile({
  name: 'UsCoreQuestionnaireResponse',
  resourceType: 'QuestionnaireResponse',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-questionnaireresponse',
  parts: {
    extension: {
      list: true,
      slices: {
        adheresTo: {
          from: ExtensionWorkflowAdheresTo,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/workflow-adheresTo' },
            'value[x]': { min: 1 },
          },
        },
        triggeredBy: {
          from: ExtensionWorkflowTriggeredBy,
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/workflow-triggeredBy' },
            'value[x]': { min: 1 },
          },
        },
        signature: { from: ExtensionQuestionnaireresponseSignature },
        completionMode: { from: ExtensionQuestionnaireresponseCompletionMode, max: 1 },
      },
    },
    questionnaire: { min: 1 },
    _questionnaire: {
      parts: {
        extension: {
          list: true,
          slices: {
            questionnaireDisplay: { from: ExtensionDisplay, max: 1 },
            url: { from: ExtensionUsCoreExtensionQuestionnaireUri, max: 1 },
          },
        },
      },
    },
    status: { min: 1, modifies: true },
    subject: { min: 1, targets: ['UsCorePatient'] },
    authored: { min: 1 },
    author: {
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreDevice',
        'UsCoreRelatedPerson',
      ],
    },
    source: {
      parts: {
        extension: {
          list: true,
          slices: {
            r5Source: {
              from: ExtensionAlternateReference,
              max: 1,
              parts: {
                extension: { list: true, max: 0 },
                url: { min: 1, only: 'http://hl7.org/fhir/StructureDefinition/alternate-reference' },
                'value[x]': { min: 1 },
              },
            },
          },
        },
      },
    },
    item: {
      list: true,
      parts: {
        extension: {
          list: true,
          slices: {
            itemMedia: { from: ExtensionSdcQuestionnaireItemMedia, max: 1 },
            ItemSignature: { from: ExtensionQuestionnaireresponseSignature },
          },
        },
        linkId: { min: 1 },
        answer: {
          list: true,
          parts: {
            extension: {
              list: true,
              slices: {
                itemAnswerMedia: { from: ExtensionSdcQuestionnaireItemAnswerMedia, max: 1 },
                itemWeight: { from: ExtensionItemWeight, max: 1 },
              },
            },
          },
        },
      },
    },
  },
});
/** `RelatedPerson` as `us-core-relatedperson` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-relatedperson. */
export const UsCoreRelatedPerson: Profile<RelatedPerson> = defineProfile({
  name: 'UsCoreRelatedPerson',
  resourceType: 'RelatedPerson',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-relatedperson',
  parts: {
    active: { min: 1, modifies: true },
    patient: { min: 1, targets: ['UsCorePatient'] },
    communication: { list: true, parts: { language: { min: 1 } } },
  },
});
/** `Observation` as `us-core-respiratory-rate` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-respiratory-rate. */
export const UsCoreRespiratoryRate: Profile<Observation> = defineProfile({
  name: 'UsCoreRespiratoryRate',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-respiratory-rate',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '9279-1' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        unit: { min: 1 },
        system: { min: 1, only: 'http://unitsofmeasure.org' },
        code: { min: 1, only: '/min' },
      },
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `ServiceRequest` as `us-core-servicerequest` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-servicerequest. */
export const UsCoreServiceRequest: Profile<ServiceRequest> = defineProfile({
  name: 'UsCoreServiceRequest',
  resourceType: 'ServiceRequest',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-servicerequest',
  parts: {
    status: { min: 1, modifies: true },
    intent: { min: 1, modifies: true },
    category: { list: true, slices: { 'us-core': {} } },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient', 'UsCoreLocation', 'UsCoreDevice'] },
    encounter: { targets: ['UsCoreEncounter'] },
    requester: {
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreRelatedPerson',
        'UsCoreDevice',
      ],
    },
  },
});
/** `Observation` as `us-core-simple-observation` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-simple-observation. */
export const UsCoreSimpleObservation: Profile<Observation> = defineProfile({
  name: 'UsCoreSimpleObservation',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-simple-observation',
  parts: {
    status: { min: 1, modifies: true },
    category: { list: true, min: 1, slices: { 'us-core': {} } },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient', 'UsCoreDevice', 'UsCoreLocation'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCorePatient',
        'UsCoreOrganization',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    derivedFrom: { list: true, targets: ['UsCoreDocumentReference', 'UsCoreQuestionnaireResponse'] },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-smokingstatus` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-smokingstatus. */
export const UsCoreSmokingStatus: Profile<Observation> = defineProfile({
  name: 'UsCoreSmokingStatus',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-smokingstatus',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        SocialHistory: {
          min: 1,
          max: 1,
          only: {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                code: 'social-history',
              },
            ],
          },
        },
      },
    },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    'value[x]': { min: 1 },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Specimen` as `us-core-specimen` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-specimen. */
export const UsCoreSpecimen: Profile<Specimen> = defineProfile({
  name: 'UsCoreSpecimen',
  resourceType: 'Specimen',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-specimen',
  parts: { type: { min: 1 }, subject: { targets: ['UsCorePatient', 'UsCoreDevice', 'UsCoreLocation'] } },
});
/** `Observation` as `us-core-treatment-intervention-preference` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-treatment-intervention-preference. */
export const UsCoreTreatmentInterventionPreference: Profile<Observation> = defineProfile({
  name: 'UsCoreTreatmentInterventionPreference',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-treatment-intervention-preference',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      slices: {
        'us-core': {
          max: 1,
          only: {
            coding: [
              {
                system: 'http://hl7.org/fhir/us/core/CodeSystem/us-core-category',
                code: 'treatment-intervention-preference',
              },
            ],
          },
        },
      },
    },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '75773-2' }] } },
    subject: { min: 1, targets: ['UsCorePatient'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
/** `Observation` as `us-core-vital-signs` asks for it: http://hl7.org/fhir/us/core/StructureDefinition/us-core-vital-signs. */
export const UsCoreVitalSigns: Profile<Observation> = defineProfile({
  name: 'UsCoreVitalSigns',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/us/core/StructureDefinition/us-core-vital-signs',
  parts: {
    status: { min: 1, modifies: true },
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              parts: {
                system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/observation-category' },
                code: { min: 1, only: 'vital-signs' },
              },
            },
          },
        },
      },
    },
    code: { min: 1 },
    subject: { min: 1, targets: ['UsCorePatient'] },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
    performer: {
      list: true,
      targets: [
        'UsCorePractitioner',
        'UsCoreOrganization',
        'UsCorePatient',
        'UsCoreCareTeam',
        'UsCoreRelatedPerson',
      ],
    },
    component: { list: true, parts: { code: { min: 1 } } },
  },
});
