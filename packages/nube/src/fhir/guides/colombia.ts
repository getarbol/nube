/**
 * Colombia's summary of care, the RDA (Resumen Digital de Atención), as the Ministry of Health's guide asks for it: its documents and their profiles.
 *
 * Written by scripts/generate-guides.ts from version 1.0.3 (Ministerio de Salud y Protección Social de Colombia, CC BY-NC-SA 4.0): its rules, codes, addresses and titles, and none
 * of its descriptions. Edit the script, not this file.
 */
import type { Address, CompositionEvent, ContactPoint, Quantity, Reference, Signature } from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { AllergyIntolerance } from '../r4/allergy-intolerance';
import { Composition } from '../r4/composition';
import { Condition } from '../r4/condition';
import { DocumentReference } from '../r4/document-reference';
import { Encounter } from '../r4/encounter';
import { FamilyMemberHistory } from '../r4/family-member-history';
import { Location } from '../r4/location';
import { MedicationAdministration } from '../r4/medication-administration';
import { MedicationRequest } from '../r4/medication-request';
import { MedicationStatement } from '../r4/medication-statement';
import { Observation } from '../r4/observation';
import { Organization } from '../r4/organization';
import { Patient } from '../r4/patient';
import { Practitioner } from '../r4/practitioner';
import { Procedure } from '../r4/procedure';
import { RiskAssessment } from '../r4/risk-assessment';
import { ServiceRequest } from '../r4/service-request';
import { defineCodeList } from './code-list';
import type { CodeList } from './code-list';
import { defineDocument } from './document/document';
import type { DocumentParts, DocumentSchema } from './document/parts';
import { defineExtension } from './extension';
import type { CodeExtension, GuideExtension } from './extension';
import { defineProfile } from './profile';
import { registeredId } from './rda-ids';
import type { Codes, ElementRule } from './rules';

/** What the guide names in another way than HL7 and WHO do. */
const renames = {
  'http://id.who.int/icd/release/11/mms': 'http://hl7.org/fhir/sid/icd-11',
  'http://hl7.org/fhir/StructureDefinition/humanname-fathers-family': 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionFathersFamilyName',
  'http://hl7.org/fhir/StructureDefinition/humanname-mothers-family': 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMothersFamilyName',
};
const valueCodingRule: ElementRule = {
  parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ISO31661' }, version: { max: 0 }, code: { min: 1 }, userSelected: { max: 0 } },
};
const extensionPatientNationalityRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientNationality' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: valueCodingRule,
  },
};
/** The extension `ExtensionPatientNationality`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientNationality. */
export const extensionPatientNationality: CodeExtension = defineExtension(extensionPatientNationalityRule);
const extensionBirthPlaceRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthPlace' },
    'value[x]': { min: 1, types: ['Address'] },
    valueAddress: {
      parts: {
        use: { max: 0 },
        type: { max: 0 },
        text: { max: 0 },
        line: { list: true, max: 0 },
        city: { min: 1 },
        district: { max: 0 },
        state: { min: 1 },
        postalCode: { max: 0 },
        country: { min: 1 },
        period: { max: 0 },
      },
    },
  },
};
/** The extension `ExtensionBirthPlace`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthPlace. */
export const extensionBirthPlace: GuideExtension<Address> = defineExtension(extensionBirthPlaceRule);
const codesColombianEthnicGroupCodes: Codes = [
  ['1', 'Indigena'],
  ['2', 'ROM (Gitano)'],
  ['3', 'Raizal (Archipielago San Andrés y Providencia)'],
  ['4', 'Palenquero de San Basilio'],
  ['5', 'Negro(a) o mulato(a) o afrocolombiano(a) o afrodescendiente'],
  ['6', 'Otras etnias'],
  ['99', 'Ninguna de las anteriores'],
];
/** The codes of `ColombianEthnicGroup`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianEthnicGroup. */
export const ColombianEthnicGroup: CodeList<'1' | '2' | '3' | '4' | '5' | '6' | '99'> = defineCodeList(
  'ColombianEthnicGroup',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianEthnicGroup',
  codesColombianEthnicGroupCodes,
);
const extensionPatientEthnicityRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicity' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianEthnicGroupCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianEthnicGroup' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
};
/** The extension `ExtensionPatientEthnicity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicity. */
export const extensionPatientEthnicity: GuideExtension<'1' | '2' | '3' | '4' | '5' | '6' | '99'> = defineExtension(extensionPatientEthnicityRule);
const extensionPatientEthnicCommunityRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicCommunity' },
    'value[x]': { min: 1, types: ['String'] },
  },
};
/** The extension `ExtensionPatientEthnicCommunity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicCommunity. */
export const extensionPatientEthnicCommunity: GuideExtension<string> = defineExtension(extensionPatientEthnicCommunityRule);
const codesColombianDisabilityClassificationCodes: Codes = [
  ['01', 'Discapacidad física'],
  ['02', 'Discapacidad visual'],
  ['03', 'Discapacidad auditiva'],
  ['04', 'Discapacidad intelectual'],
  ['05', 'Discapacidad sicosocial'],
  ['06', 'Sordoceguera'],
  ['07', 'Discapacidad múltiple'],
  ['08', 'Sin discapacidad'],
];
/** The codes of `ColombianDisabilityClassification`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDisabilityClassification. */
export const ColombianDisabilityClassification: CodeList<'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08'> = defineCodeList(
  'ColombianDisabilityClassification',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDisabilityClassification',
  codesColombianDisabilityClassificationCodes,
);
const extensionPatientDisabilityRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientDisability' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianDisabilityClassificationCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDisabilityClassification' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
};
/** The extension `ExtensionPatientDisability`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientDisability. */
export const extensionPatientDisability: GuideExtension<'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08'> = defineExtension(extensionPatientDisabilityRule);
const codesColombianGenderIdentityCodes: Codes = [
  ['01', 'Masculino'],
  ['02', 'Femenino'],
  ['03', 'Transgénero'],
  ['04', 'Neutro'],
  ['05', 'No lo declara'],
];
/** The codes of `ColombianGenderIdentity`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderIdentity. */
export const ColombianGenderIdentity: CodeList<'01' | '02' | '03' | '04' | '05'> = defineCodeList(
  'ColombianGenderIdentity',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderIdentity',
  codesColombianGenderIdentityCodes,
);
const extensionPatientGenderIdentityRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientGenderIdentity' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianGenderIdentityCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderIdentity' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
};
/** The extension `ExtensionPatientGenderIdentity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientGenderIdentity. */
export const extensionPatientGenderIdentity: GuideExtension<'01' | '02' | '03' | '04' | '05'> = defineExtension(extensionPatientGenderIdentityRule);
const codesColombianPersonIdentifierCodes: Codes = [
  ['CN', 'Certificado de nacido vivo'],
  ['RC', 'Registro civil'],
  ['TI', 'Tarjeta de Identidad'],
  ['CC', 'Cédula ciudadanía'],
  ['PA', 'Pasaporte'],
  ['CD', 'Carné diplomático'],
  ['CE', 'Cédula de extranjería'],
  ['DE', 'Documento Extranjero'],
  ['SC', 'Salvoconducto de permanencia'],
  ['PE', 'Permiso Especial de Permanencia'],
  ['PT', 'Permiso Temporal de Permanencia'],
  ['PPT', 'Permiso por protección temporal'],
  ['PC', 'PEP-TUTOR'],
  ['RUT', 'Registro Único Tributario'],
  ['AS', 'Adulto sin identificar'],
  ['MS', 'Menor sin identificar'],
  ['SI', 'Sin identificación'],
];
const extensionFathersFamilyNameRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionFathersFamilyName' },
    'value[x]': { min: 1, types: ['String'] },
  },
};
/** The extension `ExtensionFathersFamilyName`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionFathersFamilyName. */
export const extensionFathersFamilyName: GuideExtension<string> = defineExtension(extensionFathersFamilyNameRule);
const extensionMothersFamilyNameRule: ElementRule = {
  parts: {
    id: { only: 'ExtensionMothersFamilyName' },
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMothersFamilyName' },
    'value[x]': { min: 1, types: ['String'] },
  },
};
/** The extension `ExtensionMothersFamilyName`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMothersFamilyName. */
export const extensionMothersFamilyName: GuideExtension<string> = defineExtension(extensionMothersFamilyNameRule);
const codesColombianGenderGroupCodes: Codes = [
  ['01', 'Hombre'],
  ['02', 'Mujer'],
  ['03', 'Indeterminado o Intersexual'],
];
/** The codes of `ColombianGenderGroup`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderGroup. */
export const ColombianGenderGroup: CodeList<'01' | '02' | '03'> = defineCodeList(
  'ColombianGenderGroup',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderGroup',
  codesColombianGenderGroupCodes,
);
const extensionBiologicalGenderRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBiologicalGender' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianGenderGroupCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderGroup' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
};
/** The extension `ExtensionBiologicalGender`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBiologicalGender. */
export const extensionBiologicalGender: GuideExtension<'01' | '02' | '03'> = defineExtension(extensionBiologicalGenderRule);
const extensionBirthTimeRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthTime' },
    'value[x]': { min: 1, types: ['Time'] },
  },
};
/** The extension `ExtensionBirthTime`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthTime. */
export const extensionBirthTime: GuideExtension<string> = defineExtension(extensionBirthTimeRule);
const codesColombianResidenceZoneCodes: Codes = [
  ['01', 'Urbana'],
  ['02', 'Rural'],
];
/** The codes of `ColombianResidenceZone`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianResidenceZone. */
export const ColombianResidenceZone: CodeList<'01' | '02'> = defineCodeList(
  'ColombianResidenceZone',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianResidenceZone',
  codesColombianResidenceZoneCodes,
);
const extensionResidenceZoneRule: ElementRule = {
  parts: {
    id: { only: 'ExtensionResidenceZone' },
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionResidenceZone' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianResidenceZoneCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianResidenceZone' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
};
/** The extension `ExtensionResidenceZone`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionResidenceZone. */
export const extensionResidenceZone: GuideExtension<'01' | '02'> = defineExtension(extensionResidenceZoneRule);
const systemRule: ElementRule = { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/DIVIPOLA' };
const extensionDivipolaMunicipalityRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaMunicipality' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: { parts: { system: systemRule, version: { max: 0 }, code: { min: 1 }, userSelected: { max: 0 } } },
  },
};
/** The extension `ExtensionDivipolaMunicipality`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaMunicipality. */
export const extensionDivipolaMunicipality: CodeExtension = defineExtension(extensionDivipolaMunicipalityRule);
const extensionCountryCodeRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionCountryCode' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: valueCodingRule,
  },
};
/** The extension `ExtensionCountryCode`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionCountryCode. */
export const extensionCountryCode: CodeExtension = defineExtension(extensionCountryCodeRule);
const codesColombianOrganizationIdentifierCodes: Codes = [
  ['NIT', 'Número de Identificación Tributaria'],
  ['CodigoPrestador', 'Código de habilitación de prestador de servicios de salud'],
  ['EAPB', 'Entidad Administradora de Planes de Beneficios'],
];
/** The codes of `ColombianOrganizationIdentifiers`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianOrganizationIdentifiers. */
export const ColombianOrganizationIdentifiers: CodeList<'NIT' | 'CodigoPrestador' | 'EAPB'> = defineCodeList(
  'ColombianOrganizationIdentifiers',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianOrganizationIdentifiers',
  codesColombianOrganizationIdentifierCodes,
);
const codesColombianProviderClassCodes: Codes = [
  ['IPS', 'Institución Prestadora de Servicios de Salud'],
  ['TEP', 'Transporte Especial de Pacientes'],
  ['OTHER', 'Objeto social diferente a la prestación de servicios de salud'],
  ['GFA', 'Gestor Farmacéutico'],
  ['IND', 'Profesional Independiente'],
];
/** The codes of `ColombianProviderClass`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianProviderClass. */
export const ColombianProviderClass: CodeList<'IPS' | 'TEP' | 'OTHER' | 'GFA' | 'IND'> = defineCodeList(
  'ColombianProviderClass',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianProviderClass',
  codesColombianProviderClassCodes,
);
const codesColombianLegalNatureTypeCodes: Codes = [
  ['PRIV', 'Privada'],
  ['PUB', 'Pública'],
  ['ESE', 'Empresa Social del Estado'],
  ['MIX', 'Mixta'],
];
/** The codes of `ColombianLegalNatureType`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLegalNatureType. */
export const ColombianLegalNatureType: CodeList<'PRIV' | 'PUB' | 'ESE' | 'MIX'> = defineCodeList(
  'ColombianLegalNatureType',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLegalNatureType',
  codesColombianLegalNatureTypeCodes,
);
const codesColombianHealthcareLevelCodes: Codes = [
  ['1', 'Nivel I'],
  ['2', 'Nivel II'],
  ['3', 'Nivel III'],
  ['4', 'Nivel IV'],
];
/** The codes of `ColombianHealthcareLevel`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthcareLevel. */
export const ColombianHealthcareLevel: CodeList<'1' | '2' | '3' | '4'> = defineCodeList(
  'ColombianHealthcareLevel',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthcareLevel',
  codesColombianHealthcareLevelCodes,
);
const codesDIVIPOLAdepartments: Codes = [
  ['05', 'ANTIOQUIA'],
  ['08', 'ATLÁNTICO'],
  ['11', 'BOGOTÁ, D.C.'],
  ['13', 'BOLÍVAR'],
  ['15', 'BOYACÁ'],
  ['17', 'CALDAS'],
  ['18', 'CAQUETÁ'],
  ['19', 'CAUCA'],
  ['20', 'CESAR'],
  ['23', 'CÓRDOBA'],
  ['25', 'CUNDINAMARCA'],
  ['27', 'CHOCÓ'],
  ['41', 'HUILA'],
  ['44', 'LA GUAJIRA'],
  ['47', 'MAGDALENA'],
  ['50', 'META'],
  ['52', 'NARIÑO'],
  ['54', 'NORTE DE SANTANDER'],
  ['63', 'QUINDÍO'],
  ['66', 'RISARALDA'],
  ['68', 'SANTANDER'],
  ['70', 'SUCRE'],
  ['73', 'TOLIMA'],
  ['76', 'VALLE DEL CAUCA'],
  ['81', 'ARAUCA'],
  ['85', 'CASANARE'],
  ['86', 'PUTUMAYO'],
  ['88', 'ARCHIPIÉLAGO DE SAN ANDRÉS, PROVIDENCIA Y SANTA CATALINA'],
  ['91', 'AMAZONAS'],
  ['94', 'GUAINÍA'],
  ['95', 'GUAVIARE'],
  ['97', 'VAUPÉS'],
  ['99', 'VICHADA'],
];
const extensionDivipolaDepartmentRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaDepartment' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: { codes: codesDIVIPOLAdepartments, parts: { system: systemRule, version: { max: 0 }, code: { min: 1 }, userSelected: { max: 0 } } },
  },
};
/** The extension `ExtensionDivipolaDepartment`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaDepartment. */
export const extensionDivipolaDepartment: GuideExtension<
  | '05'
  | '08'
  | '11'
  | '13'
  | '15'
  | '17'
  | '18'
  | '19'
  | '20'
  | '23'
  | '25'
  | '27'
  | '41'
  | '44'
  | '47'
  | '50'
  | '52'
  | '54'
  | '63'
  | '66'
  | '68'
  | '70'
  | '73'
  | '76'
  | '81'
  | '85'
  | '86'
  | '88'
  | '91'
  | '94'
  | '95'
  | '97'
  | '99'
> = defineExtension(extensionDivipolaDepartmentRule);
const codesTipoAlergiaCodigos: Codes = [
  ['01', 'Medicamento'],
  ['02', 'Alimento'],
  ['03', 'Sustancia del ambiente'],
  ['04', 'Sustancia que entran en contacto con la piel'],
  ['05', 'Picadura de insectos'],
  ['06', 'Otra'],
];
/** The codes of `TipoAlergia`: https://fhir.minsalud.gov.co/rda/CodeSystem/TipoAlergia. */
export const TipoAlergia: CodeList<'01' | '02' | '03' | '04' | '05' | '06'> = defineCodeList(
  'TipoAlergia',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/TipoAlergia',
  codesTipoAlergiaCodigos,
);
const codesColombianHealthTechnologyMedicationCodes: Codes = [
  ['02', 'Medicamento con registro sanitario'],
  ['03', 'Medicamento vital no disponible'],
  ['04', 'Preparación magistral'],
  ['05', 'Medicamento UNIRS'],
];
const cityRule: ElementRule = { parts: { extension: { list: true, slices: { ExtensionDivipolaMunicipality: { from: extensionDivipolaMunicipalityRule, max: 1 } } } } };
const stateRule: ElementRule = { parts: { extension: { list: true, slices: { ExtensionDivipolaDepartment: { from: extensionDivipolaDepartmentRule, max: 1 } } } } };
const countryRule: ElementRule = { parts: { extension: { list: true, min: 1, slices: { ExtensionCountryCode: { from: extensionCountryCodeRule, min: 1, max: 1 } } } } };
const extensionAddressRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionAddress' },
    'value[x]': { min: 1, types: ['Address'] },
    valueAddress: {
      parts: {
        use: { max: 0 },
        type: { max: 0 },
        line: { list: true, max: 0 },
        _city: cityRule,
        district: { max: 0 },
        _state: stateRule,
        postalCode: { max: 0 },
        _country: countryRule,
        period: { max: 0 },
      },
    },
  },
};
/** The extension `ExtensionAddress`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionAddress. */
export const extensionAddress: GuideExtension<Address> = defineExtension(extensionAddressRule);
const extensionTelecomPhoneRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionTelecomPhone' },
    'value[x]': { min: 1, types: ['ContactPoint'] },
    valueContactPoint: { parts: { system: { min: 1, only: 'phone' }, value: { min: 1 }, rank: { max: 0 }, period: { max: 0 } } },
  },
};
/** The extension `ExtensionTelecomPhone`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionTelecomPhone. */
export const extensionTelecomPhone: GuideExtension<ContactPoint> = defineExtension(extensionTelecomPhoneRule);
const codesRIPSFinalidadConsultaVersion2Codigos: Codes = [
  ['11', 'VALORACION INTEGRAL PARA LA PROMOCION Y MANTENIMIENTO'],
  ['12', 'DETECCION TEMPRANA DE ENFERMEDAD GENERAL'],
  ['13', 'DETECCION TEMPRANA DE ENFERMEDAD LABORAL'],
  ['14', 'PROTECCION ESPECIFICA'],
  ['15', 'DIAGNOSTICO'],
  ['16', 'TRATAMIENTO'],
  ['17', 'REHABILITACION'],
  ['18', 'PALIACION'],
  ['19', 'PLANIFICACION FAMILIAR Y ANTICONCEPCION'],
  ['20', 'PROMOCION Y APOYO A LA LACTANCIA MATERNA'],
  ['21', 'ATENCION BASICA DE ORIENTACION FAMILIAR'],
  ['22', 'ATENCION PARA EL CUIDADO PRECONCEPCIONAL'],
  ['23', 'ATENCION PARA EL CUIDADO PRENATAL'],
  ['24', 'INTERRUPCION VOLUNTARIA DEL EMBARAZO'],
  ['25', 'ATENCION DEL PARTO Y PUERPERIO'],
  ['26', 'ATENCION PARA EL CUIDADO DEL RECIEN NACIDO'],
  ['27', 'ATENCION PARA EL SEGUIMIENTO DEL RECIEN NACIDO'],
  ['28', 'PREPARACION PARA LA MATERNIDAD Y LA PATERNIDAD'],
  ['29', 'PROMOCION DE ACTIVIDAD FISICA'],
  ['30', 'PROMOCION DE LA CESACION DEL TABAQUISMO'],
  ['31', 'PREVENCION DEL CONSUMO DE SUSTANCIAS PSICOACTIVAS'],
  ['32', 'PROMOCION DE LA ALIMENTACION SALUDABLE'],
  ['33', 'PROMOCION PARA EL EJERCICIO DE LOS DERECHOS SEXUALES Y DERECHOS REPRODUCTIVOS'],
  ['34', 'PROMOCION PARA EL DESARROLLO DE HABILIDADES PARA LA VIDA'],
  ['35', 'PROMOCION PARA LA CONSTRUCCION DE ESTRATEGIAS DE AFRONTAMIENTO FRENTE A SUCESOS VITALES'],
  ['36', 'PROMOCION DE LA SANA CONVIVENCIA Y EL TEJIDO SOCIAL'],
  ['37', 'PROMOCION DE UN AMBIENTE SEGURO Y DE CUIDADO Y PROTECCION DEL AMBIENTE'],
  ['38', 'PROMOCION DEL EMPODERAMIENTO PARA EL EJERCICIO DEL DERECHO A LA SALUD'],
  ['39', 'PROMOCION PARA LA ADOPCION DE PRACTICAS DE CRIANZA Y CUIDADO PARA LA SALUD'],
  ['40', 'PROMOCION DE LA CAPACIDAD DE LA AGENCIA Y CUIDADO DE LA SALUD'],
  ['41', 'DESARROLLO DE HABILIDADES COGNITIVAS'],
  ['42', 'INTERVENCION COLECTIVA'],
  ['43', 'MODIFICACION DE LA ESTETICA CORPORAL FINES ESTETICOS'],
  ['44', 'OTRA'],
];
/** The codes of `RIPSFinalidadConsultaVersion2`: https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSFinalidadConsultaVersion2. */
export const RIPSFinalidadConsultaVersion2: CodeList<
  | '11'
  | '12'
  | '13'
  | '14'
  | '15'
  | '16'
  | '17'
  | '18'
  | '19'
  | '20'
  | '21'
  | '22'
  | '23'
  | '24'
  | '25'
  | '26'
  | '27'
  | '28'
  | '29'
  | '30'
  | '31'
  | '32'
  | '33'
  | '34'
  | '35'
  | '36'
  | '37'
  | '38'
  | '39'
  | '40'
  | '41'
  | '42'
  | '43'
  | '44'
> = defineCodeList('RIPSFinalidadConsultaVersion2', 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSFinalidadConsultaVersion2', codesRIPSFinalidadConsultaVersion2Codigos);
const codesMipresSpecialInstructionCodes: Codes = [
  ['1', 'Administración en dosis única'],
  ['2', 'Administración inmediata'],
  ['3', 'Administrar en Bolo'],
  ['4', 'Administrar en Goteo'],
  ['5', 'Infusión contínua'],
  ['6', 'Infusión intermitente'],
  ['7', 'Infusión intermitente simultánea con perfusión de otra solución'],
  ['8', 'Microgoteo'],
  ['9', 'Perfusión'],
  ['10', 'Sin indicación Especial'],
];
/** The codes of `MipresSpecialInstruction`: https://fhir.minsalud.gov.co/rda/CodeSystem/MipresSpecialInstruction. */
export const MipresSpecialInstruction: CodeList<'1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'> = defineCodeList(
  'MipresSpecialInstruction',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresSpecialInstruction',
  codesMipresSpecialInstructionCodes,
);
const codesMedicationTimeCodes: Codes = [
  ['1', 'Minutos'],
  ['2', 'Horas'],
  ['3', 'Día'],
  ['4', 'Semanas'],
  ['5', 'Mes'],
  ['6', 'Año'],
  ['7', 'Según respuesta al tratamiento'],
];
/** The codes of `MedicationTime`: https://fhir.minsalud.gov.co/rda/CodeSystem/MedicationTime. */
export const MedicationTime: CodeList<'1' | '2' | '3' | '4' | '5' | '6' | '7'> = defineCodeList(
  'MedicationTime',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/MedicationTime',
  codesMedicationTimeCodes,
);
const codesMipresDoseFormCodes: Codes = [
  ['C28944', 'CREMA'],
  ['C29167', 'LOCION'],
  ['C29269', 'ENJUAGUE'],
  ['C42887', 'AEROSOL'],
  ['C42909', 'GRANULOS EFERVESCENTES'],
  ['C42912', 'ELIXIR'],
  ['C42932', 'CINTA ADHESIVA / PELICULA'],
  ['C42933', 'GAS'],
  ['C42938', 'GRANULOS CONVENCIONALES'],
  ['C42941', 'GOMA'],
  ['C42942', 'IMPLANTE'],
  ['C42948', 'GELES y JALEAS'],
  ['C42953', 'LIQUIDO (Diferentes a soluciones)'],
  ['C42966', 'UNGUENTO'],
  ['C42967', 'PASTA'],
  ['C42968', 'SISTEMAS TRASNDERMICOS'],
  ['C42969', 'PELLETS'],
  ['C42983', 'JABONES Y CHAMPU'],
  ['C42989', 'ESPRAY'],
  ['C42993', 'SUPOSITORIO / OVULO'],
  ['C42994', 'SUSPENSION'],
  ['C42996', 'JARABE'],
  ['C43000', 'TINTURA'],
  ['C47913', 'EMPLASTO'],
  ['C47914', 'TIRA'],
  ['C47915', 'SISTEMAS INTRAUTERINOS'],
  ['C64898', 'ESPUMA'],
  ['C69031', 'SISTEMAS OCULARES'],
  ['C91199', 'SISTEMAS DE ANILLOS VAGINALES'],
  ['COLFF001', 'TABLETAS DE LIBERACION NO MODIFICADA'],
  ['COLFF002', 'POLVOS PARA NO RECONSTITUIR'],
  ['COLFF003', 'POLVOS PARA RECONSTITUIR'],
  ['COLFF004', 'OTRAS SOLUCIONES'],
  ['COLFF005', 'OTRAS EMULSIONES'],
  ['COLFF006', 'CAPSULAS DE LIBERACION NO MODIFICADA'],
  ['COLFF007', 'CAPSULAS DE LIBERACION MODIFICADA'],
  ['COLFF008', 'TABLETAS DE LIBERACION MODIFICADA'],
  ['COLFF009', 'GRANULOS DE LIBERACION NO MODIFICADA'],
  ['COLFF010', 'GRANULOS DE LIBERACION MODIFICADA'],
];
/** The codes of `MipresDoseForm`: https://fhir.minsalud.gov.co/rda/CodeSystem/MipresDoseForm. */
export const MipresDoseForm: CodeList<
  | 'C28944'
  | 'C29167'
  | 'C29269'
  | 'C42887'
  | 'C42909'
  | 'C42912'
  | 'C42932'
  | 'C42933'
  | 'C42938'
  | 'C42941'
  | 'C42942'
  | 'C42948'
  | 'C42953'
  | 'C42966'
  | 'C42967'
  | 'C42968'
  | 'C42969'
  | 'C42983'
  | 'C42989'
  | 'C42993'
  | 'C42994'
  | 'C42996'
  | 'C43000'
  | 'C47913'
  | 'C47914'
  | 'C47915'
  | 'C64898'
  | 'C69031'
  | 'C91199'
  | 'COLFF001'
  | 'COLFF002'
  | 'COLFF003'
  | 'COLFF004'
  | 'COLFF005'
  | 'COLFF006'
  | 'COLFF007'
  | 'COLFF008'
  | 'COLFF009'
  | 'COLFF010'
> = defineCodeList('MipresDoseForm', 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresDoseForm', codesMipresDoseFormCodes);
const extensionMedicationDispenseQuantityRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationDispenseQuantity' },
    'value[x]': { min: 1, types: ['Quantity'] },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        comparator: { max: 0 },
        unit: { min: 1 },
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresDispenseUnit' },
        code: { min: 1 },
      },
    },
  },
};
/** The extension `ExtensionMedicationDispenseQuantity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationDispenseQuantity. */
export const extensionMedicationDispenseQuantity: GuideExtension<Quantity> = defineExtension(extensionMedicationDispenseQuantityRule);
const codesColombianLicenseScopeCodes: Codes = [
  ['01', 'Nueva'],
  ['02', 'Prórroga'],
];
/** The codes of `ColombianLicenseScope`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLicenseScope. */
export const ColombianLicenseScope: CodeList<'01' | '02'> = defineCodeList(
  'ColombianLicenseScope',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLicenseScope',
  codesColombianLicenseScopeCodes,
);
const codesColombianRetroactiveReasonCodes: Codes = [
  ['1', 'Internación del paciente'],
  ['2', 'Trastorno de Memoria'],
  ['3', 'Evento catastrófico y terrorista'],
];
/** The codes of `ColombianRetroactiveReason`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianRetroactiveReason. */
export const ColombianRetroactiveReason: CodeList<'1' | '2' | '3'> = defineCodeList(
  'ColombianRetroactiveReason',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianRetroactiveReason',
  codesColombianRetroactiveReasonCodes,
);
const codesColombianMemoryDisorderCodes: Codes = [
  ['1', 'Confusión mental'],
  ['2', 'Desorientación en persona tiempo y lugar'],
  ['3', 'Otras alteraciones de la esfera psíquica, orgánica o funcional'],
];
/** The codes of `ColombianMemoryDisorder`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianMemoryDisorder. */
export const ColombianMemoryDisorder: CodeList<'1' | '2' | '3'> = defineCodeList(
  'ColombianMemoryDisorder',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianMemoryDisorder',
  codesColombianMemoryDisorderCodes,
);
const codesFactorRiesgoCodigos: Codes = [
  ['01', 'Químicos'],
  ['02', 'Físicos'],
  ['03', 'Biomecánicos'],
  ['04', 'Psicosociales'],
  ['05', 'Biológicos'],
  ['06', 'Otro'],
];
/** The codes of `FactorRiesgo`: https://fhir.minsalud.gov.co/rda/CodeSystem/FactorRiesgo. */
export const FactorRiesgo: CodeList<'01' | '02' | '03' | '04' | '05' | '06'> = defineCodeList(
  'FactorRiesgo',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/FactorRiesgo',
  codesFactorRiesgoCodigos,
);
const codesColombianHealthTechnologyCodes: Codes = [
  ['01', 'Procedimiento en salud'],
  ['02', 'Medicamento con registro sanitario'],
  ['03', 'Medicamento vital no disponible'],
  ['04', 'Preparación magistral'],
  ['05', 'Medicamento UNIRS'],
  ['06', 'Dispositivo médico'],
  ['07', 'Componentes sanguíneos'],
  ['08', 'Fluidos orgánicos'],
  ['09', 'Órganos'],
  ['10', 'Tejidos'],
  ['11', 'Células'],
  ['12', 'Producto Soporte Nutricional'],
  ['13', 'Servicio complementario'],
];
/** The codes of `ColombianHealthTechnologyCategory`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory. */
export const ColombianHealthTechnologyCategory: CodeList<'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | '11' | '12' | '13'> = defineCodeList(
  'ColombianHealthTechnologyCategory',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory',
  codesColombianHealthTechnologyCodes,
);
const codesColombianOtherHealthTechnologyCategoryCodes: Codes = [
  ['06', 'Dispositivo médico'],
  ['07', 'Componentes sanguíneos'],
  ['08', 'Fluidos orgánicos'],
  ['09', 'Órganos'],
  ['10', 'Tejidos'],
  ['11', 'Células'],
  ['12', 'Producto Soporte Nutricional'],
  ['13', 'Servicio complementario'],
];
const extensionContentSignatureRDARule: ElementRule = {
  parts: {
    extension: {
      list: true,
      slices: {
        Signature: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'Signature' },
            'value[x]': { min: 1, types: ['Signature'] },
            valueSignature: {
              parts: {
                type: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'urn:iso-astm:E1762-95:2013' },
                    code: { min: 1, only: '1.2.840.10065.1.12.1.14' },
                    display: { min: 1, only: 'Source Signature' },
                  },
                },
                when: { min: 1 },
                who: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
                targetFormat: { min: 1, only: 'application/pdf' },
              },
            },
          },
        },
        GlobalValidationSuccess: {
          max: 1,
          parts: { extension: { list: true, max: 0 }, url: { min: 1, only: 'GlobalValidationSuccess' }, 'value[x]': { min: 1, types: ['Boolean'] } },
        },
        DigitalRecordItemUuid: { max: 1, parts: { extension: { list: true, max: 0 }, url: { min: 1, only: 'DigitalRecordItemUuid' }, 'value[x]': { min: 1, types: ['String'] } } },
        RegistrationDate: { max: 1, parts: { extension: { list: true, max: 0 }, url: { min: 1, only: 'RegistrationDate' }, 'value[x]': { min: 1, types: ['DateTime'] } } },
        ValidationSuccess: { max: 1, parts: { extension: { list: true, max: 0 }, url: { min: 1, only: 'ValidationSuccess' }, 'value[x]': { min: 1, types: ['Boolean'] } } },
        IntegrityValidation: { max: 1, parts: { extension: { list: true, max: 0 }, url: { min: 1, only: 'IntegrityValidation' }, 'value[x]': { min: 1, types: ['Boolean'] } } },
        ExpirationDateValidation: {
          max: 1,
          parts: { extension: { list: true, max: 0 }, url: { min: 1, only: 'ExpirationDateValidation' }, 'value[x]': { min: 1, types: ['Boolean'] } },
        },
        TrustValidation: { max: 1, parts: { extension: { list: true, max: 0 }, url: { min: 1, only: 'TrustValidation' }, 'value[x]': { min: 1, types: ['Boolean'] } } },
        CRLRevocationValidation: {
          max: 1,
          parts: { extension: { list: true, max: 0 }, url: { min: 1, only: 'CRLRevocationValidation' }, 'value[x]': { min: 1, types: ['Boolean'] } },
        },
        ResponsePropertiesListName: {
          max: 1,
          parts: { extension: { list: true, max: 0 }, url: { min: 1, only: 'ResponsePropertiesListName' }, 'value[x]': { min: 1, types: ['String'] } },
        },
        ResponsePropertiesListValue: {
          max: 1,
          parts: { extension: { list: true, max: 0 }, url: { min: 1, only: 'ResponsePropertiesListValue' }, 'value[x]': { min: 1, types: ['String'] } },
        },
        ErrorMessage: { max: 1, parts: { extension: { list: true, max: 0 }, url: { min: 1, only: 'ErrorMessage' }, 'value[x]': { min: 1, types: ['String'] } } },
      },
    },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionContentSignatureRDA' },
    'value[x]': { max: 0 },
  },
};
/** The extension `ExtensionContentSignatureRDA`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionContentSignatureRDA. */
export const extensionContentSignatureRDA: GuideExtension<{
  Signature?: Signature;
  GlobalValidationSuccess?: boolean;
  DigitalRecordItemUuid?: string;
  RegistrationDate?: string;
  ValidationSuccess?: boolean;
  IntegrityValidation?: boolean;
  ExpirationDateValidation?: boolean;
  TrustValidation?: boolean;
  CRLRevocationValidation?: boolean;
  ResponsePropertiesListName?: string;
  ResponsePropertiesListValue?: string;
  ErrorMessage?: string;
}> = defineExtension(extensionContentSignatureRDARule);
const codesCondicionyDestinoUsuarioEgresoCodigos: Codes = [
  ['01', 'PACIENTE CON DESTINO A SU DOMICILIO'],
  ['02', 'PACIENTE MUERTO'],
  ['03', 'PACIENTE DERIVADO A OTRO SERVICIO'],
  ['04', 'REFERIDO A OTRA INSTITUCION'],
  ['05', 'CONTRAREFERIDO A OTRA INSTITUCION'],
  ['06', 'DERIVADO O REFERIDO A HOSPITALIZACION DOMICILIRIA'],
  ['07', 'DERIVADO A SERVICIO SOCIAL'],
  ['08', 'PACIENTE CONTINUA EN EL SERVICIO (CORTE FACTURACION)'],
];
/** The codes of `CondicionyDestinoUsuarioEgreso`: https://fhir.minsalud.gov.co/rda/CodeSystem/CondicionyDestinoUsuarioEgreso. */
export const CondicionyDestinoUsuarioEgreso: CodeList<'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08'> = defineCodeList(
  'CondicionyDestinoUsuarioEgreso',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/CondicionyDestinoUsuarioEgreso',
  codesCondicionyDestinoUsuarioEgresoCodigos,
);
const systemRule2: ElementRule = { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CondicionyDestinoUsuarioEgreso' };
const extensionDischargeDispositionRule: ElementRule = {
  parts: {
    extension: {
      list: true,
      min: 1,
      slices: {
        DispositionCode: {
          min: 1,
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'DispositionCode' },
            'value[x]': { min: 1, types: ['Coding'] },
            valueCoding: {
              codes: codesCondicionyDestinoUsuarioEgresoCodigos,
              parts: { system: systemRule2, version: { max: 0 }, code: { min: 1 }, display: { min: 1 }, userSelected: { max: 0 } },
            },
          },
        },
        ReferenceOrganization: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'ReferenceOrganization' },
            'value[x]': { min: 1, types: ['Reference'] },
            valueReference: { targets: ['CareDeliveryOrganizationRDA', 'CareDeliveryLocationRDA'], parts: { identifier: { max: 0 }, display: { max: 0 } } },
          },
        },
      },
    },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDisposition' },
    'value[x]': { max: 0 },
  },
};
/** The extension `ExtensionDischargeDisposition`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDisposition. */
export const extensionDischargeDisposition: GuideExtension<{ DispositionCode: '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08'; ReferenceOrganization?: Reference }> =
  defineExtension(extensionDischargeDispositionRule);
const codesColombianTechModalityCodes: Codes = [
  ['01', 'Intramural'],
  ['02', 'Extramural unidad móvil'],
  ['03', 'Extramural domiciliaria'],
  ['04', 'Extramural jornada de salud'],
  ['05', 'Extramural (atención pre hospitalaria o transporte asistencial)'],
  ['06', 'Telemedicina interactiva'],
  ['07', 'Telemedicina no interactiva'],
  ['08', 'Telemedicina - Telexperticia'],
  ['09', 'Telemedicina - Telemonitoreo'],
];
/** The codes of `ColombianTechModality`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianTechModality. */
export const ColombianTechModality: CodeList<'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09'> = defineCodeList(
  'ColombianTechModality',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianTechModality',
  codesColombianTechModalityCodes,
);
const codesGrupoServiciosCodigos: Codes = [
  ['01', 'Consulta externa'],
  ['02', 'Apoyo diagnóstico y complementación terapéutica'],
  ['03', 'Internación'],
  ['04', 'Quirúrgico'],
  ['05', 'Atención inmediata'],
];
/** The codes of `GrupoServicios`: https://fhir.minsalud.gov.co/rda/CodeSystem/GrupoServicios. */
export const GrupoServicios: CodeList<'01' | '02' | '03' | '04' | '05'> = defineCodeList(
  'GrupoServicios',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/GrupoServicios',
  codesGrupoServiciosCodigos,
);
const codesEntornoAtencionCodigos: Codes = [
  ['01', 'Hogar'],
  ['02', 'Comunitario'],
  ['03', 'Escolar'],
  ['04', 'Laboral'],
  ['05', 'Institucional'],
];
/** The codes of `EntornoAtencion`: https://fhir.minsalud.gov.co/rda/CodeSystem/EntornoAtencion. */
export const EntornoAtencion: CodeList<'01' | '02' | '03' | '04' | '05'> = defineCodeList(
  'EntornoAtencion',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/EntornoAtencion',
  codesEntornoAtencionCodigos,
);
const codesMipresAmbitosAtencionAmbulatorio: Codes = [
  ['11', 'Ambulatorio - priorizado'],
  ['12', 'Ambulatorio - no priorizado'],
];
const codesRIPSCausaExternaVersion2Codigos: Codes = [
  ['21', 'ACCIDENTE DE TRABAJO'],
  ['22', 'ACCIDENTE EN EL HOGAR'],
  ['23', 'ACCIDENTE DE TRANSITO DE ORIGEN COMUN'],
  ['24', 'ACCIDENTE DE TRANSITO DE ORIGEN LABORAL'],
  ['25', 'ACCIDENTE EN EL ENTORNO EDUCATIVO'],
  ['26', 'OTRO TIPO DE ACCIDENTE'],
  ['27', 'EVENTO CATASTROFICO DE ORIGEN NATURAL'],
  ['28', 'LESION POR AGRESION'],
  ['29', 'LESION AUTO INFLIGIDA'],
  ['30', 'SOSPECHA DE VIOLENCIA FISICA'],
  ['31', 'SOSPECHA DE VIOLENCIA PSICOLOGICA'],
  ['32', 'SOSPECHA DE VIOLENCIA SEXUAL'],
  ['33', 'SOSPECHA DE NEGLIGENCIA Y ABANDONO'],
  ['34', 'IVE RELACIONADO CON PELIGRO A LA SALUD O VIDA DE LA MUJER'],
  ['35', 'IVE POR MALFORMACION CONGENITA INCOMPATIBLE CON LA VIDA'],
  ['36', 'IVE POR VIOLENCIA SEXUAL, INCESTO O POR INSEMINACION ARTIFICIAL O TRANSFERENCIA DE OVULO FECUNDADO NO CONSENTIDA'],
  ['37', 'EVENTO ADVERSO EN SALUD'],
  ['38', 'ENFERMEDAD GENERAL'],
  ['39', 'ENFERMEDAD LABORAL'],
  ['40', 'PROMOCION Y MANTENIMIENTO DE LA SALUD - INTERVENCIONES INDIVIDUALES'],
  ['41', 'INTERVENCION COLECTIVA'],
  ['42', 'ATENCION DE POBLACION MATERNO PERINATAL'],
  ['43', 'RIESGO AMBIENTAL'],
  ['44', 'OTROS EVENTOS CATASTROFICOS'],
  ['45', 'ACCIDENTE DE MINA ANTIPERSONAL - MAP'],
  ['46', 'ACCIDENTE DE ARTEFACTO EXPLOSIVO IMPROVISADO - AEI'],
  ['47', 'ACCIDENTE DE MUNICION SIN EXPLOTAR - MUSE'],
  ['48', 'OTRA VICTIMA DE CONFLICTO ARMADO COLOMBIANO'],
  ['49', 'IVE POR DECISION O MANIFESTACION DE VOLUNTAD DE LA PERSONA GESTANTE HASTA LA SEMANA 24 DE GESTACION'],
];
/** The codes of `RIPSCausaExternaVersion2`: https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSCausaExternaVersion2. */
export const RIPSCausaExternaVersion2: CodeList<
  | '21'
  | '22'
  | '23'
  | '24'
  | '25'
  | '26'
  | '27'
  | '28'
  | '29'
  | '30'
  | '31'
  | '32'
  | '33'
  | '34'
  | '35'
  | '36'
  | '37'
  | '38'
  | '39'
  | '40'
  | '41'
  | '42'
  | '43'
  | '44'
  | '45'
  | '46'
  | '47'
  | '48'
  | '49'
> = defineCodeList('RIPSCausaExternaVersion2', 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSCausaExternaVersion2', codesRIPSCausaExternaVersion2Codigos);
const codesRIPSTipoDiagnosticoPrincipalVersion2Codigos: Codes = [
  ['01', 'Impresión Diagnóstica'],
  ['02', 'Confirmado Nuevo'],
  ['03', 'Confirmado Repetido'],
];
/** The codes of `RIPSTipoDiagnosticoPrincipalVersion2`: https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSTipoDiagnosticoPrincipalVersion2. */
export const RIPSTipoDiagnosticoPrincipalVersion2: CodeList<'01' | '02' | '03'> = defineCodeList(
  'RIPSTipoDiagnosticoPrincipalVersion2',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSTipoDiagnosticoPrincipalVersion2',
  codesRIPSTipoDiagnosticoPrincipalVersion2Codigos,
);
const extensionDiagnosisTypeRule: ElementRule = {
  parts: {
    id: { only: 'SurgicalMethod' },
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDiagnosisType' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesRIPSTipoDiagnosticoPrincipalVersion2Codigos,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSTipoDiagnosticoPrincipalVersion2' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
};
/** The extension `ExtensionDiagnosisType`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDiagnosisType. */
export const extensionDiagnosisType: GuideExtension<'01' | '02' | '03'> = defineExtension(extensionDiagnosisTypeRule);
const codesColombianDiagnosisRoleCodes: Codes = [
  ['8319008', 'diagnóstico primario'],
  ['398192003', 'comorbilidades'],
  ['89100005', 'diagnóstico final (alta)'],
  ['16100001', 'diagnóstico de la causa de muerte'],
  ['52870002', 'diagnóstico de ingreso'],
  ['263718001', 'complicación'],
];
/** The codes of `ColombianDiagnosisRole`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole. */
export const ColombianDiagnosisRole: CodeList<'8319008' | '398192003' | '89100005' | '16100001' | '52870002' | '263718001'> = defineCodeList(
  'ColombianDiagnosisRole',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
  codesColombianDiagnosisRoleCodes,
);
const codesClaseTriageCodigos: Codes = [
  ['01', 'Triage I'],
  ['02', 'Triage II'],
  ['03', 'Triage III'],
  ['04', 'Triage IV'],
  ['05', 'Triage V'],
];
/** The codes of `ClaseTriage`: https://fhir.minsalud.gov.co/rda/CodeSystem/ClaseTriage. */
export const ClaseTriage: CodeList<'01' | '02' | '03' | '04' | '05'> = defineCodeList(
  'ClaseTriage',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ClaseTriage',
  codesClaseTriageCodigos,
);
const systemRule3: ElementRule = { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/UMM' };
const extensionMedicationQuantityRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationQuantity' },
    'value[x]': { min: 1, types: ['Quantity'] },
    valueQuantity: { parts: { value: { min: 1 }, comparator: { max: 0 }, unit: { min: 1 }, system: systemRule3, code: { min: 1 } } },
  },
};
/** The extension `ExtensionMedicationQuantity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationQuantity. */
export const extensionMedicationQuantity: GuideExtension<Quantity> = defineExtension(extensionMedicationQuantityRule);
const extensionDoseQuantityRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDoseQuantity' },
    'value[x]': { min: 1, types: ['Quantity'] },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        comparator: { max: 0 },
        unit: { min: 1 },
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/FormaFarmaceutica' },
        code: { min: 1 },
      },
    },
  },
};
/** The extension `ExtensionDoseQuantity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDoseQuantity. */
export const extensionDoseQuantity: GuideExtension<Quantity> = defineExtension(extensionDoseQuantityRule);
const codesColombianSurgicalMethodCodes: Codes = [
  ['1', 'Único o unilateral'],
  ['2', 'Múltiple o bilateral, misma vía, diferente especialidad'],
  ['3', 'Múltiple o bilateral, misma vía, igual especialidad'],
  ['4', 'Múltiple o bilateral, diferente vía, diferente especialidad'],
  ['5', 'Múltiple o bilateral, diferente vía, igual especialidad'],
];
/** The codes of `ColombianSurgicalMethod`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianSurgicalMethod. */
export const ColombianSurgicalMethod: CodeList<'1' | '2' | '3' | '4' | '5'> = defineCodeList(
  'ColombianSurgicalMethod',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianSurgicalMethod',
  codesColombianSurgicalMethodCodes,
);
const extensionSurgicalMethodRule: ElementRule = {
  parts: {
    id: { only: 'SurgicalMethod' },
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionSurgicalMethod' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianSurgicalMethodCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianSurgicalMethod' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
};
/** The extension `ExtensionSurgicalMethod`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionSurgicalMethod. */
export const extensionSurgicalMethod: GuideExtension<'1' | '2' | '3' | '4' | '5'> = defineExtension(extensionSurgicalMethodRule);
const codesColombianHealthTechnologyCategoryCodes: Codes = [
  ['01', 'Procedimiento en salud'],
  ['02', 'Medicamento con registro sanitario'],
  ['03', 'Medicamento vital no disponible'],
  ['04', 'Preparación magistral'],
  ['05', 'Medicamento UNIRS'],
  ['06', 'Dispositivo médico'],
  ['07', 'Componentes sanguíneos'],
  ['08', 'Fluidos orgánicos'],
  ['09', 'Órganos'],
  ['10', 'Tejidos'],
  ['11', 'Células'],
  ['12', 'Producto Soporte Nutricional'],
  ['13', 'Servicio complementario'],
];
const codesMipresAmbitosAtencionUrgencias: Codes = [['30', 'Urgencias']];
const codesColombianDischargeDeceasedStatusCodes: Codes = [
  ['1', 'Vivo (a)'],
  ['2', 'Muerto (a)'],
];
/** The codes of `ColombianDischargeDeceasedStatus`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDischargeDeceasedStatus. */
export const ColombianDischargeDeceasedStatus: CodeList<'1' | '2'> = defineCodeList(
  'ColombianDischargeDeceasedStatus',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDischargeDeceasedStatus',
  codesColombianDischargeDeceasedStatusCodes,
);
const extensionDischargeDeceasedStatusRule: ElementRule = {
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDeceasedStatus' },
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianDischargeDeceasedStatusCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDischargeDeceasedStatus' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
};
/** The extension `ExtensionDischargeDeceasedStatus`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDeceasedStatus. */
export const extensionDischargeDeceasedStatus: GuideExtension<'1' | '2'> = defineExtension(extensionDischargeDeceasedStatusRule);
const codesViaIngresoCodigos: Codes = [
  ['01', 'DEMANDA ESPONTANEA'],
  ['02', 'DERIVADO DE CONSULTA EXTERNA'],
  ['03', 'DERIVADO DE URGENCIAS'],
  ['04', 'DERIVADO DE HOSPITALIZACION'],
  ['05', 'DERIVADO DE SALA DE CIRUGIA'],
  ['06', 'DERIVADO DE SALA DE PARTOS'],
  ['07', 'RECIEN NACIDO EN LA INSTITUCION'],
  ['08', 'RECIEN NACIDO EN OTRA INSTITUCION'],
  ['09', 'DERIVADO O REFERIDO DE HOSPITALIZACION DOMICILIARIA'],
  ['10', 'DERIVADO DE ATENCION DOMICILIARIA'],
  ['11', 'DERIVADO DE TELEMEDICINA'],
  ['12', 'DERIVADO DE JORNADA DE SALUD'],
  ['13', 'REFERIDO DE OTRA INSTITUCION'],
  ['14', 'CONTRAREFERIDO DE OTRA INSTITUCION'],
];
/** The codes of `ViaIngreso`: https://fhir.minsalud.gov.co/rda/CodeSystem/ViaIngreso. */
export const ViaIngreso: CodeList<'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | '11' | '12' | '13' | '14'> = defineCodeList(
  'ViaIngreso',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ViaIngreso',
  codesViaIngresoCodigos,
);
const codesMipresAmbitosAtencionHospitalario: Codes = [
  ['21', 'Hospitalario - domiciliario'],
  ['22', 'Hospitalario - internación'],
];
const codesDocumentTypeCodesRDA: Codes = [
  ['60591-5', 'Patient Summary Document'],
  ['18842-5', 'Discharge summary'],
  ['11502-2', 'Laboratory report'],
  ['18748-4', 'Diagnostic imaging study'],
  ['11526-1', 'Pathology study'],
  ['61358-8', 'Patient Surgical operation consent'],
  ['34848-2', 'Surgery Note'],
  ['34745-0', 'Nurse Discharge summary'],
  ['34746-8', 'Nurse Note'],
  ['59258-4', 'Emergency department Discharge summary'],
  ['34105-7', 'Hospital Discharge summary'],
  ['59284-0', 'Patient Consent'],
  ['64300-7', 'Organ donation consent'],
  ['64293-4', 'Procedure consent'],
  ['64292-6', 'Release of information consent'],
  ['34099-2', 'Cardiology Consult note'],
  ['34896-1', 'Cardiology Interventional procedure note'],
  ['52040-3', 'Dental X-rays and other images (not DICOM)'],
  ['34756-7', 'Dentistry Consult note'],
  ['29761-4', 'Dentist Discharge summary'],
  ['68572-7', 'Ophthalmology Discharge summary'],
  ['34808-6', 'Ophthalmology Note'],
  ['34806-0', 'Oncology Note'],
  ['28578-3', 'Occupational therapy Note'],
  ['34802-9', 'Occupational medicine Note'],
  ['34778-1', 'Obstetrics and Gynecology Note'],
  ['34801-1', 'Nutrition and dietetics Note'],
  ['102089-0', 'FHIR resource patient medical record'],
];
const codesParentescoAntecedenteCodigos: Codes = [
  ['01', 'Padres'],
  ['02', 'Hermanos'],
  ['03', 'Tíos'],
  ['04', 'Abuelos'],
];
/** The codes of `ParentescoAntecedente`: https://fhir.minsalud.gov.co/rda/CodeSystem/ParentescoAntecedente. */
export const ParentescoAntecedente: CodeList<'01' | '02' | '03' | '04'> = defineCodeList(
  'ParentescoAntecedente',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ParentescoAntecedente',
  codesParentescoAntecedenteCodigos,
);
const subjectRule: ElementRule = { min: 1, targets: ['PatientRDA'], parts: { reference: { min: 1 } } };
const authorRule: ElementRule = { list: true, min: 1, max: 1, targets: ['CareDeliveryOrganizationRDA', 'PractitionerRDA'] };
const attesterRule: ElementRule = { list: true, max: 1, parts: { mode: { min: 1, only: 'legal' }, party: { targets: ['CareDeliveryOrganizationRDA', 'PractitionerRDA'] } } };
const relatesToRule: ElementRule = {
  list: true,
  max: 1,
  parts: { code: { min: 1, only: 'appends' }, 'target[x]': { min: 1, types: ['Reference'] }, targetReference: { targets: ['CompositionPatientStatementRDA'] } },
};
const authorRule2: ElementRule = { list: true, targets: ['Practitioner', 'PractitionerRole', 'Device', 'Patient', 'RelatedPerson', 'Organization'] };
const codeRule: ElementRule = { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '48768-6', display: 'Payment sources Document' }] } };
const emptyReasonRule: ElementRule = {
  parts: {
    coding: {
      list: true,
      parts: { system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' }, code: { min: 1, only: 'nilknown' }, display: { min: 1, only: 'Nil Known' } },
    },
  },
};
const sectionHistoryOfOccupationRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: { only: 'Otros datos demográficos' },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '74208-0', display: 'Demographic information + History of occupation Document' }] } },
    entry: { list: true, max: 1, targets: ['PatientOccupationAtEncounterRDA'] },
    emptyReason: emptyReasonRule,
  },
};
const titleRule: ElementRule = { min: 1, only: 'Datos incapacidad (SIPE – Sistema de Incapacidades y Prestaciones Economicas)' };
const sectionAttendanceAllowanceRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: titleRule,
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '105583-9', display: 'Worker Sick leave form' }] } },
    entry: { list: true, max: 1, targets: ['AttendanceAllowanceRDA'] },
    emptyReason: emptyReasonRule,
  },
};
const codeRule2: ElementRule = { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '10160-0', display: 'History of Medication use Narrative' }] } };
const titleRule2: ElementRule = { min: 1, only: 'Historial de alergias, intolerancias y reacciones adversas' };
const codeRule3: ElementRule = { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '48765-2', display: 'Allergies and adverse reactions Document' }] } };
const sectionAllergiesRule: ElementRule = {
  min: 1,
  max: 1,
  parts: { author: authorRule2, title: titleRule2, code: codeRule3, entry: { list: true, targets: ['AllergyIntoleranceRDA'] }, emptyReason: emptyReasonRule },
};
const titleRule3: ElementRule = { min: 1, only: 'Historial de diagnósticos de problemas de salud' };
const codeRule4: ElementRule = { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '11450-4', display: 'Problem list - Reported' }] } };
const sectionProblemsRule: ElementRule = {
  min: 1,
  max: 1,
  parts: { author: authorRule2, title: titleRule3, code: codeRule4, entry: { list: true, min: 1, targets: ['ConditionRDA'] }, emptyReason: emptyReasonRule },
};
const sectionRiskFactorsRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: { min: 1, only: 'Factores de riesgo' },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '75492-9', display: 'Risk assessment and screening note' }] } },
    entry: { list: true, targets: ['RiskFactorRDA'] },
    emptyReason: emptyReasonRule,
  },
};
const sectionServiceRequestsRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: { min: 1, only: 'Órdenes, prescripciones o solicitudes de servicio' },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '61146-1', display: 'Orders for services Document' }] } },
    entry: { list: true, slices: { serviceRequest: { targets: ['ServiceRequestRDA'] }, OtherTechnologyServiceRequest: { targets: ['OtherTechnologyServiceRequestRDA'] } } },
    emptyReason: emptyReasonRule,
  },
};
const sectionClarificationNotesRule: ElementRule = {
  max: 1,
  parts: {
    author: authorRule2,
    title: { min: 1, only: 'Notas aclaratorias' },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '34109-9', display: 'Note' }] } },
    entry: { list: true, min: 1, targets: ['ObservationClarificationNoteRDA'] },
  },
};
const codeRule5: ElementRule = { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '55107-7', display: 'Addendum Document' }] } };
const sectionAddendumDocumentsRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: { min: 1, only: 'Documentos de soporte' },
    code: codeRule5,
    entry: { list: true, min: 1, max: 1, targets: ['DocumentReferenceEPIRDA'] },
    emptyReason: { max: 0 },
  },
};
/** `Composition` as `CompositionAmbulatoryRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionAmbulatoryRDA. */
export type CompositionAmbulatoryRDA = Composition;
export const CompositionAmbulatoryRDA: FhirSchema<CompositionAmbulatoryRDA> = defineProfile(Composition, {
  name: 'CompositionAmbulatoryRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionAmbulatoryRDA',
  renames,
  parts: {
    text: { max: 0 },
    status: { min: 1, modifies: true },
    type: {
      min: 1,
      parts: { coding: { list: true, parts: { system: { min: 1, only: 'http://loinc.org' }, code: { min: 1, only: '51845-6' }, display: { only: 'Outpatient Consult note' } } } },
    },
    subject: subjectRule,
    encounter: { min: 1, targets: ['EncounterAmbulatoryRDA'], parts: { reference: { min: 1 } } },
    date: { min: 1 },
    author: authorRule,
    title: { min: 1 },
    confidentiality: { only: 'N' },
    attester: attesterRule,
    custodian: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    relatesTo: relatesToRule,
    section: {
      list: true,
      min: 9,
      max: 10,
      closed: true,
      parts: { author: authorRule2 },
      slices: {
        sectionPayers: {
          min: 1,
          max: 1,
          parts: {
            author: authorRule2,
            title: { min: 1, only: 'Entidad(es) responsable(s) por el plan de beneficios en salud (consulta)' },
            code: codeRule,
            entry: { list: true, slices: { EAPBPayer: { targets: ['HealthBenefitPlanAdminOrganizationRDA'] }, privatePayer: { max: 1, targets: ['PatientRDA'] } } },
            emptyReason: emptyReasonRule,
          },
        },
        sectionHistoryOfOccupation: sectionHistoryOfOccupationRule,
        sectionAttendanceAllowance: sectionAttendanceAllowanceRule,
        sectionMedications: {
          min: 1,
          max: 1,
          parts: {
            author: authorRule2,
            title: { min: 1, only: 'Historial de medicamentos' },
            code: codeRule2,
            entry: { list: true, slices: { medicationRequest: { targets: ['MedicationRequestRDA'] } } },
            emptyReason: emptyReasonRule,
          },
        },
        sectionAllergies: sectionAllergiesRule,
        sectionProblems: sectionProblemsRule,
        sectionRiskFactors: sectionRiskFactorsRule,
        sectionServiceRequests: sectionServiceRequestsRule,
        sectionClarificationNotes: sectionClarificationNotesRule,
        sectionAddendumDocuments: sectionAddendumDocumentsRule,
      },
    },
  },
  periods: { 'event.period': { days: true } },
});
const systemRule4: ElementRule = { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v2-0203' };
const InternationalCodeRule: ElementRule = { min: 1, max: 1, parts: { system: systemRule4, code: { min: 1, only: 'PN' }, display: { min: 1, only: 'Person number' } } };
const ColombianCodeRule: ElementRule = {
  min: 1,
  max: 1,
  codes: codesColombianPersonIdentifierCodes,
  parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianPersonIdentifier' }, code: { min: 1 }, display: { min: 1 } },
};
const systemRule5: ElementRule = { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/RNEC' };
/** `Patient` as `PatientRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/PatientRDA. */
export type PatientRDA = Patient;
export const PatientRDA: FhirSchema<PatientRDA> = defineProfile(Patient, {
  name: 'PatientRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/PatientRDA',
  renames,
  parts: {
    extension: {
      list: true,
      min: 3,
      slices: {
        ExtensionPatientNationality: { from: extensionPatientNationalityRule, min: 1 },
        ExtensionBirthPlace: { from: extensionBirthPlaceRule, max: 1 },
        ExtensionPatientEthnicity: { from: extensionPatientEthnicityRule, min: 1, max: 1 },
        ExtensionPatientEthnicCommunity: { from: extensionPatientEthnicCommunityRule, max: 1 },
        ExtensionPatientDisability: { from: extensionPatientDisabilityRule, min: 1 },
        ExtensionPatientGenderIdentity: { from: extensionPatientGenderIdentityRule, max: 1 },
      },
    },
    identifier: {
      list: true,
      min: 1,
      closed: true,
      slices: {
        NationalPersonIdentifier: {
          max: 1,
          parts: {
            id: { min: 1, only: 'NationalPersonIdentifier-0' },
            use: { min: 1, only: 'official' },
            type: {
              min: 1,
              parts: { coding: { list: true, min: 2, max: 2, closed: true, slices: { InternationalCode: InternationalCodeRule, ColombianCode: ColombianCodeRule } } },
            },
            system: systemRule5,
            value: { min: 1 },
          },
        },
      },
    },
    active: { min: 1, modifies: true },
    name: {
      list: true,
      min: 1,
      max: 1,
      closed: true,
      slices: {
        OfficialPatientName: {
          min: 1,
          max: 1,
          parts: {
            use: { min: 1, only: 'official' },
            family: { min: 1 },
            _family: {
              parts: {
                extension: {
                  list: true,
                  slices: { FathersFamilyName: { from: extensionFathersFamilyNameRule, max: 1 }, MothersFamilyName: { from: extensionMothersFamilyNameRule, max: 1 } },
                },
              },
            },
            given: { list: true, min: 1, max: 2 },
          },
        },
        PatientIdentifyingName: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            use: { min: 1, only: 'usual' },
            text: { min: 1 },
            family: { max: 0 },
            given: { list: true, max: 0 },
            prefix: { list: true, max: 0 },
            suffix: { list: true, max: 0 },
            period: { max: 0 },
          },
        },
      },
    },
    telecom: { list: true, max: 0 },
    _gender: { parts: { extension: { list: true, min: 1, slices: { ExtensionBiologicalGender: { from: extensionBiologicalGenderRule, min: 1, max: 1 } } } } },
    birthDate: { min: 1 },
    _birthDate: { parts: { extension: { list: true, slices: { ExtensionBirthTime: { from: extensionBirthTimeRule, max: 1 } } } } },
    address: {
      list: true,
      min: 1,
      closed: true,
      slices: {
        HomeAddress: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'HomeAddress-0' },
            extension: { list: true, min: 1, slices: { ExtensionResidenceZone: { from: extensionResidenceZoneRule, min: 1, max: 1 } } },
            use: { min: 1, only: 'home' },
            type: { min: 1, only: 'physical' },
            text: { max: 0 },
            line: { list: true, max: 0 },
            city: { min: 1 },
            _city: cityRule,
            district: { max: 0 },
            state: { max: 0 },
            postalCode: { max: 0 },
            country: { min: 1 },
            _country: countryRule,
          },
        },
      },
    },
    maritalStatus: { max: 0 },
    'multipleBirth[x]': { max: 0 },
    multipleBirthBoolean: { max: 0 },
    multipleBirthInteger: { max: 0 },
    photo: { list: true, max: 0 },
    contact: { list: true, max: 0 },
    communication: { list: true, max: 0, parts: { language: { min: 1 } } },
    generalPractitioner: { list: true, max: 0 },
    managingOrganization: { targets: ['HealthBenefitPlanAdminOrganizationRDA'] },
    link: { list: true, modifies: true, parts: { other: { min: 1, targets: ['PatientRDA'] }, type: { min: 1 } } },
  },
});
const systemRule6: ElementRule = { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianOrganizationIdentifiers' };
/** `Organization` as `CareDeliveryOrganizationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CareDeliveryOrganizationRDA. */
export type CareDeliveryOrganizationRDA = Organization;
export const CareDeliveryOrganizationRDA: FhirSchema<CareDeliveryOrganizationRDA> = defineProfile(Organization, {
  name: 'CareDeliveryOrganizationRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CareDeliveryOrganizationRDA',
  renames,
  parts: {
    identifier: {
      list: true,
      min: 2,
      max: 2,
      slices: {
        TaxIdentifier: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'TaxIdentifier-0' },
            use: { min: 1, only: 'official' },
            type: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 2,
                  max: 2,
                  slices: {
                    InternationalCode: { min: 1, max: 1, parts: { system: systemRule4, code: { min: 1, only: 'TAX' }, display: { min: 1, only: 'Tax ID number' } } },
                    ColombianCode: {
                      min: 1,
                      max: 1,
                      codes: codesColombianOrganizationIdentifierCodes,
                      parts: { system: systemRule6, code: { min: 1, only: 'NIT' }, display: { min: 1, only: 'Número de Identificación Tributaria' } },
                    },
                  },
                },
              },
            },
            system: { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/DIAN' },
            value: { min: 1 },
            period: { parts: { start: { min: 1 } } },
            assigner: { parts: { display: { only: 'DIAN' } } },
          },
        },
        HealthcareProviderIdentifier: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'HealthcareProviderIdentifier-0' },
            use: { min: 1, only: 'official' },
            type: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 2,
                  max: 2,
                  slices: {
                    InternationalCode: { min: 1, max: 1, parts: { system: systemRule4, code: { min: 1, only: 'PRN' }, display: { min: 1, only: 'Provider number' } } },
                    ColombianCode: {
                      min: 1,
                      max: 1,
                      codes: codesColombianOrganizationIdentifierCodes,
                      parts: {
                        system: systemRule6,
                        code: { min: 1, only: 'CodigoPrestador' },
                        display: { min: 1, only: 'Código de habilitación de prestador de servicios de salud' },
                      },
                    },
                  },
                },
              },
            },
            system: { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/REPS' },
            value: { min: 1 },
            period: { parts: { start: { min: 1 } } },
          },
        },
      },
    },
    active: { min: 1, modifies: true },
    type: {
      list: true,
      min: 1,
      max: 4,
      slices: {
        ProviderClass: {
          min: 1,
          max: 1,
          codes: codesColombianProviderClassCodes,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianProviderClass' }, code: { min: 1 }, display: { min: 1 } },
            },
          },
        },
        LegalNatureType: {
          max: 1,
          codes: codesColombianLegalNatureTypeCodes,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLegalNatureType' }, code: { min: 1 }, display: { min: 1 } },
            },
          },
        },
        HealthcareLevel: {
          max: 1,
          codes: codesColombianHealthcareLevelCodes,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthcareLevel' }, code: { min: 1 }, display: { min: 1 } },
            },
          },
        },
        TerritorialJurisdiction: { max: 1 },
      },
    },
    name: { min: 1 },
    telecom: {
      list: true,
      slices: {
        TelecomPhone: { parts: { id: { min: 1, only: 'TelecomPhone-0' }, system: { min: 1, only: 'phone' }, value: { min: 1 } } },
        TelecomMobile: { parts: { id: { min: 1, only: 'TelecomMobile-0' }, system: { min: 1, only: 'phone' }, value: { min: 1 }, use: { min: 1, only: 'mobile' } } },
        TelecomEmail: { parts: { id: { min: 1, only: 'TelecomEmail-0' }, system: { min: 1, only: 'email' }, value: { min: 1 } } },
        TelecomURL: { parts: { id: { min: 1, only: 'TelecomURL-0' }, system: { min: 1, only: 'url' }, value: { min: 1 } } },
      },
    },
    address: {
      list: true,
      min: 1,
      parts: {
        use: { min: 1, only: 'work' },
        type: { min: 1, only: 'physical' },
        text: { min: 1 },
        city: { min: 1 },
        _city: cityRule,
        state: { min: 1 },
        _state: stateRule,
        country: { min: 1, only: 'CO' },
      },
    },
  },
});
const codeRule6: ElementRule = {
  min: 1,
  parts: {
    coding: {
      list: true,
      min: 1,
      max: 1,
      parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RETHUSqualification' }, code: { min: 1 }, display: { min: 1 } },
    },
  },
};
/** `Practitioner` as `PractitionerRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/PractitionerRDA. */
export type PractitionerRDA = Practitioner;
export const PractitionerRDA: FhirSchema<PractitionerRDA> = defineProfile(Practitioner, {
  name: 'PractitionerRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/PractitionerRDA',
  renames,
  parts: {
    identifier: {
      list: true,
      min: 1,
      slices: {
        NationalPersonIdentifier: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'NationalPersonIdentifier-0' },
            use: { min: 1, only: 'official' },
            type: { min: 1, parts: { coding: { list: true, min: 2, max: 2, slices: { InternationalCode: InternationalCodeRule, ColombianCode: ColombianCodeRule } } } },
            system: systemRule5,
            value: { min: 1 },
            period: { max: 0 },
            assigner: { max: 0 },
          },
        },
      },
    },
    active: { min: 1 },
    name: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        use: { min: 1, only: 'official' },
        family: { min: 1 },
        _family: {
          parts: {
            extension: {
              list: true,
              min: 1,
              slices: { FathersFamilyName: { from: extensionFathersFamilyNameRule, min: 1, max: 1 }, MothersFamilyName: { from: extensionMothersFamilyNameRule, max: 1 } },
            },
          },
        },
        given: { list: true, min: 1 },
        prefix: { list: true, max: 0 },
        suffix: { list: true, max: 0 },
      },
    },
    telecom: { list: true, max: 0 },
    address: {
      list: true,
      max: 1,
      parts: {
        use: { min: 1, only: 'work' },
        type: { min: 1, only: 'physical' },
        city: { min: 1 },
        _city: cityRule,
        state: { min: 1 },
        _state: stateRule,
        country: { min: 1, only: 'CO' },
      },
    },
    qualification: {
      list: true,
      min: 1,
      parts: { code: { min: 1 } },
      slices: {
        Rethus: {
          parts: {
            code: codeRule6,
            identifier: {
              list: true,
              min: 1,
              parts: {
                use: { min: 1, only: 'official' },
                type: { min: 1, parts: { coding: { list: true, parts: { system: systemRule4, code: { min: 1, only: 'LN' }, display: { min: 1, only: 'License number' } } } } },
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/RETHUS' },
                value: { min: 1 },
                assigner: { parts: { type: { only: 'Organization' } } },
              },
            },
          },
        },
        Sso: {
          max: 1,
          parts: {
            code: codeRule6,
            identifier: {
              list: true,
              min: 1,
              parts: {
                use: { min: 1, only: 'official' },
                type: {
                  min: 1,
                  parts: { coding: { list: true, parts: { system: systemRule4, code: { min: 1, only: 'TRL' }, display: { min: 1, only: 'Training License Number' } } } },
                },
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/SSO' },
                value: { min: 1 },
                assigner: { parts: { type: { only: 'Organization' } } },
              },
            },
          },
        },
      },
    },
  },
});
/** `Organization` as `HealthBenefitPlanAdminOrganizationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/HealthBenefitPlanAdminOrganizationRDA. */
export type HealthBenefitPlanAdminOrganizationRDA = Organization;
export const HealthBenefitPlanAdminOrganizationRDA: FhirSchema<HealthBenefitPlanAdminOrganizationRDA> = defineProfile(Organization, {
  name: 'HealthBenefitPlanAdminOrganizationRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/HealthBenefitPlanAdminOrganizationRDA',
  renames,
  parts: {
    identifier: {
      list: true,
      min: 1,
      max: 1,
      slices: {
        EAPBIdentifier: {
          min: 1,
          max: 1,
          parts: {
            use: { min: 1, only: 'official' },
            type: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 2,
                  max: 2,
                  slices: {
                    InternationalCode: {
                      min: 1,
                      max: 1,
                      parts: { system: systemRule4, code: { min: 1, only: 'NIIP' }, display: { min: 1, only: 'National Insurance Payor Identifier' } },
                    },
                    ColombianCode: {
                      min: 1,
                      max: 1,
                      codes: codesColombianOrganizationIdentifierCodes,
                      parts: { system: systemRule6, code: { min: 1, only: 'EAPB' }, display: { min: 1, only: 'Entidad Administradora de Planes de Beneficios' } },
                    },
                  },
                },
              },
            },
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/EAPB' },
            value: { min: 1 },
          },
        },
      },
    },
    active: { min: 1, modifies: true },
    name: { min: 1 },
  },
});
const clinicalStatusRule: ElementRule = {
  modifies: true,
  parts: {
    coding: {
      list: true,
      parts: { system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/condition-clinical' }, code: { min: 1, only: 'active' }, display: { min: 1, only: 'Active' } },
    },
  },
};
const systemRule7: ElementRule = { only: 'http://terminology.hl7.org/CodeSystem/condition-ver-status' };
const ICD11Rule: ElementRule = { max: 1, parts: { system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-11' }, code: { min: 1 }, display: { min: 1 } } };
/** `Condition` as `ConditionRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionRDA. */
export type ConditionRDA = Condition;
export const ConditionRDA: FhirSchema<ConditionRDA> = defineProfile(Condition, {
  name: 'ConditionRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionRDA',
  renames,
  parts: {
    clinicalStatus: clinicalStatusRule,
    verificationStatus: {
      modifies: true,
      parts: { coding: { list: true, parts: { system: systemRule7, code: { min: 1, only: 'confirmed' }, display: { min: 1, only: 'Confirmed' } } } },
    },
    severity: { max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          closed: true,
          slices: {
            ICD10: { min: 1, max: 1, parts: { system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-10' }, code: { min: 1 }, display: { min: 1 } } },
            ICD11: ICD11Rule,
            EHuerfana: { max: 1, parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresOrphanDiseases' }, code: { min: 1 }, display: { min: 1 } } },
          },
        },
      },
    },
    bodySite: { list: true, max: 0 },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: { max: 0 },
    'onset[x]': { max: 0 },
    'abatement[x]': { max: 0 },
    recordedDate: { max: 0 },
    recorder: { max: 0 },
    asserter: { max: 0 },
    note: { list: true, max: 0 },
  },
});
const clinicalStatusRule2: ElementRule = {
  modifies: true,
  parts: { coding: { list: true, parts: { system: { only: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical' }, code: { min: 1 } } } },
};
const systemRule8: ElementRule = { only: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-verification' };
const codeRule7: ElementRule = {
  min: 1,
  codes: codesTipoAlergiaCodigos,
  parts: {
    coding: { list: true, max: 1, parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/TipoAlergia' }, code: { min: 1 }, display: { min: 1 } } },
    text: { min: 1 },
  },
};
const encounterRule: ElementRule = { targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'] };
const reactionRule: ElementRule = { list: true, max: 0, parts: { manifestation: { list: true, min: 1 } } };
/** `AllergyIntolerance` as `AllergyIntoleranceRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceRDA. */
export type AllergyIntoleranceRDA = AllergyIntolerance;
export const AllergyIntoleranceRDA: FhirSchema<AllergyIntoleranceRDA> = defineProfile(AllergyIntolerance, {
  name: 'AllergyIntoleranceRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    clinicalStatus: clinicalStatusRule2,
    verificationStatus: {
      modifies: true,
      parts: { coding: { list: true, parts: { system: systemRule8, code: { min: 1, only: 'confirmed' }, display: { min: 1, only: 'Confirmed' } } } },
    },
    type: { max: 0 },
    category: { list: true, max: 0 },
    criticality: { max: 0 },
    code: codeRule7,
    patient: { min: 1, targets: ['PatientRDA'] },
    encounter: encounterRule,
    recordedDate: { max: 0 },
    recorder: { max: 0 },
    asserter: { max: 0 },
    lastOccurrence: { max: 0 },
    note: { list: true, max: 0 },
    reaction: reactionRule,
  },
});
const systemRule9: ElementRule = { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory' };
const codingRule: ElementRule = {
  list: true,
  closed: true,
  slices: { R866: { max: 1, codes: codesColombianHealthTechnologyMedicationCodes, parts: { system: systemRule9, code: { min: 1 }, display: { min: 1 } } } },
};
const categoryRule: ElementRule = { list: true, min: 1, max: 1, parts: { coding: codingRule } };
const systemRule10: ElementRule = { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresINN' };
const reasonCodeRule: ElementRule = {
  list: true,
  min: 1,
  max: 1,
  codes: codesRIPSFinalidadConsultaVersion2Codigos,
  parts: {
    coding: { list: true, parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSFinalidadConsultaVersion2' }, code: { min: 1 }, display: { min: 1 } } },
  },
};
const systemRule11: ElementRule = { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MedicationTime' };
const codeRule8: ElementRule = {
  min: 1,
  parts: { coding: { list: true, codes: codesMedicationTimeCodes, parts: { system: systemRule11, code: { min: 1 }, display: { min: 1 } } } },
};
const routeRule: ElementRule = {
  min: 1,
  parts: { coding: { list: true, parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/VAD' }, code: { min: 1 }, display: { min: 1 } } } },
};
/** `MedicationRequest` as `MedicationRequestRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationRequestRDA. */
export type MedicationRequestRDA = MedicationRequest;
export const MedicationRequestRDA: FhirSchema<MedicationRequestRDA> = defineProfile(MedicationRequest, {
  name: 'MedicationRequestRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationRequestRDA',
  renames,
  parts: {
    contained: { list: true, max: 0 },
    identifier: {
      list: true,
      max: 2,
      slices: {
        PrescriptionNumber: { max: 1, parts: { id: { min: 1, only: 'PrescriptionNumber' }, system: { min: 1 }, value: { min: 1 } } },
        MipresID: { max: 1, parts: { id: { min: 1, only: 'MipresID' }, system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/MIPRES' }, value: { min: 1 } } },
      },
    },
    status: { min: 1, only: 'active', modifies: true },
    intent: { min: 1, only: 'order', modifies: true },
    category: categoryRule,
    priority: { max: 0 },
    doNotPerform: { max: 0, modifies: true },
    'reported[x]': { min: 1, types: ['Boolean'] },
    'medication[x]': { min: 1, types: ['CodeableConcept'] },
    medicationCodeableConcept: {
      parts: {
        coding: {
          list: true,
          min: 1,
          closed: true,
          slices: {
            DCI: { parts: { system: systemRule10, code: { min: 1 } } },
            IUMPrimerNivel: { max: 1, parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/IUMPrimerNivel' }, code: { min: 1 } } },
          },
        },
      },
    },
    subject: {
      min: 1,
      targets: ['PatientRDA'],
      parts: {
        extension: { list: true, slices: { ExtensionPatientAddress: { from: extensionAddressRule, max: 1 }, ExtensionPatientPhone: { from: extensionTelecomPhoneRule, max: 1 } } },
      },
    },
    encounter: encounterRule,
    supportingInformation: { list: true, max: 0 },
    authoredOn: { min: 1 },
    requester: {
      targets: ['PractitionerRDA'],
      parts: {
        extension: {
          list: true,
          slices: { ExtensionPrescriberAddress: { from: extensionAddressRule, max: 1 }, ExtensionPrescriberPhone: { from: extensionTelecomPhoneRule, max: 1 } },
        },
      },
    },
    performer: { max: 0 },
    performerType: { max: 0 },
    recorder: { max: 0 },
    reasonCode: reasonCodeRule,
    reasonReference: { list: true, targets: ['ConditionRDA'] },
    instantiatesCanonical: { list: true, max: 0 },
    instantiatesUri: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    groupIdentifier: { parts: { system: { min: 1 }, value: { min: 1 } } },
    courseOfTherapyType: { max: 0 },
    insurance: { list: true, max: 0 },
    dosageInstruction: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        sequence: { max: 0 },
        additionalInstruction: {
          list: true,
          max: 1,
          parts: {
            coding: {
              list: true,
              codes: codesMipresSpecialInstructionCodes,
              parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresSpecialInstruction' }, code: { min: 1 }, display: { min: 1 } },
            },
          },
        },
        timing: {
          min: 1,
          parts: {
            event: { list: true, max: 0 },
            repeat: { min: 1, parts: { duration: { min: 1 }, durationMax: { max: 0 }, durationUnit: { min: 1 }, frequencyMax: { max: 0 } } },
            code: codeRule8,
          },
        },
        route: routeRule,
        doseAndRate: {
          list: true,
          min: 1,
          closed: true,
          slices: {
            UMM: {
              max: 1,
              parts: {
                'dose[x]': { min: 1, types: ['Quantity'] },
                doseQuantity: { parts: { value: { min: 1 }, comparator: { max: 0 }, system: systemRule3, code: { min: 1 } } },
                'rate[x]': { min: 1, types: ['Quantity'] },
                rateQuantity: { parts: { value: { min: 1 }, comparator: { max: 0 }, system: systemRule11, code: { min: 1, codes: codesMedicationTimeCodes } } },
              },
            },
            MipresDoseForm: {
              max: 1,
              parts: {
                'dose[x]': { min: 1, types: ['Quantity'] },
                doseQuantity: {
                  parts: {
                    value: { min: 1 },
                    comparator: { max: 0 },
                    system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresDoseForm' },
                    code: { min: 1, codes: codesMipresDoseFormCodes },
                  },
                },
              },
            },
          },
        },
      },
    },
    dispenseRequest: { parts: { extension: { list: true, max: 1, slices: { ExtensionMedicationDispenseQuantity: { from: extensionMedicationDispenseQuantityRule, max: 1 } } } } },
    substitution: { parts: { 'allowed[x]': { min: 1 } } },
  },
});
const codingRule2: ElementRule = {
  list: true,
  min: 1,
  max: 1,
  parts: { system: { min: 1, only: 'http://snomed.info/sct' }, code: { min: 1, only: '410670007' }, display: { min: 1, only: 'tiempo' } },
};
const valueQuantityRule: ElementRule = {
  min: 1,
  parts: { value: { min: 1 }, unit: { min: 1, only: 'días' }, system: { min: 1, only: 'http://unitsofmeasure.org' }, code: { min: 1, only: 'd' } },
};
const valuePeriodRule: ElementRule = { min: 1, parts: { start: { min: 1 }, end: { min: 1 } } };
/** `Observation` as `AttendanceAllowanceRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/AttendanceAllowanceRDA. */
export type AttendanceAllowanceRDA = Observation;
export const AttendanceAllowanceRDA: FhirSchema<AttendanceAllowanceRDA> = defineProfile(Observation, {
  name: 'AttendanceAllowanceRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/AttendanceAllowanceRDA',
  renames,
  parts: {
    extension: { list: true, max: 0 },
    modifierExtension: { list: true, max: 0, modifies: true },
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, max: 0 },
    status: { min: 1, only: 'final', modifies: true },
    category: { list: true, max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          parts: { system: { min: 1, only: 'http://snomed.info/sct' }, code: { min: 1, only: '160983005' }, display: { min: 1, only: 'permiso de concurrencia' } },
        },
        text: titleRule,
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: { list: true, max: 0 },
    encounter: encounterRule,
    'effective[x]': { max: 0 },
    issued: { max: 0 },
    performer: { list: true, max: 0 },
    'value[x]': { max: 0 },
    dataAbsentReason: { max: 0 },
    interpretation: { list: true, max: 0 },
    note: { list: true, max: 0 },
    bodySite: { max: 0 },
    method: { max: 0 },
    specimen: { max: 0 },
    device: { max: 0 },
    referenceRange: { list: true, max: 0 },
    hasMember: { list: true, max: 0 },
    derivedFrom: { list: true, max: 0 },
    component: {
      list: true,
      min: 2,
      max: 8,
      closed: true,
      parts: {
        extension: { list: true, max: 0 },
        modifierExtension: { list: true, max: 0 },
        code: { min: 1 },
        dataAbsentReason: { max: 0 },
        interpretation: { list: true, max: 0 },
        referenceRange: { list: true, max: 0 },
      },
      slices: {
        LicenseScope: {
          min: 1,
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: { system: { min: 1, only: 'http://snomed.info/sct' }, code: { min: 1, only: '255590007' }, display: { min: 1, only: 'alcance' } },
                },
                text: { min: 1, only: 'Incapacidad - Alcance de la incapacidad' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'LicenseScope' },
            'value[x]': { min: 1, types: ['CodeableConcept'] },
            valueCodeableConcept: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  codes: codesColombianLicenseScopeCodes,
                  parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLicenseScope' }, code: { min: 1 }, display: { min: 1 } },
                },
              },
            },
          },
        },
        LicenseTime: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: { min: 1, parts: { coding: codingRule2, text: { min: 1, only: 'Días de incapacidad' } } },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'LicenseTime' },
            'value[x]': { min: 1, types: ['Quantity'] },
            valueQuantity: valueQuantityRule,
          },
        },
        LicensePeriod: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: { system: { min: 1, only: 'http://snomed.info/sct' }, code: { min: 1, only: '259037005' }, display: { min: 1, only: 'por período' } },
                },
                text: { min: 1, only: 'Período de incapacidad' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'LicensePeriod' },
            'value[x]': { min: 1, types: ['Period'] },
            valuePeriod: valuePeriodRule,
          },
        },
        Prospective: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: { system: { min: 1, only: 'http://snomed.info/sct' }, code: { min: 1, only: '255234002' }, display: { min: 1, only: 'después' } },
                },
                text: { min: 1, only: 'Incapacidad - Prospectiva' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'Prospective' },
            'value[x]': { min: 1, types: ['Boolean'] },
            valueBoolean: { min: 1 },
          },
        },
        Retroactive: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: { system: { min: 1, only: 'http://snomed.info/sct' }, code: { min: 1, only: '288556008' }, display: { min: 1, only: 'antes' } },
                },
                text: { min: 1, only: 'Incapacidad - Retroactiva' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'Retroactive' },
            'value[x]': { min: 1, types: ['Boolean'] },
            valueBoolean: { min: 1 },
          },
        },
        RetroactiveReason: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: { system: { min: 1, only: 'http://snomed.info/sct' }, code: { min: 1, only: '410666004' }, display: { min: 1, only: 'motivo de' } },
                },
                text: { min: 1, only: 'Incapacidad - Motivo de la retroactividad' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'RetroactiveReason' },
            'value[x]': { min: 1, types: ['CodeableConcept'] },
            valueCodeableConcept: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  codes: codesColombianRetroactiveReasonCodes,
                  parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianRetroactiveReason' }, code: { min: 1 }, display: { min: 1 } },
                },
              },
            },
          },
        },
        MemoryDisorder: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://snomed.info/sct' },
                    code: { min: 1, only: '106136008' },
                    display: { min: 1, only: 'hallazgo en el área de la memoria' },
                  },
                },
                text: { min: 1, only: 'Incapacidad - Motivo de la retroactividad - hallazgo en el área de la memoria' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'MemoryDisorder' },
            'value[x]': { min: 1, types: ['CodeableConcept'] },
            valueCodeableConcept: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  codes: codesColombianMemoryDisorderCodes,
                  parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianMemoryDisorder' }, code: { min: 1 }, display: { min: 1 } },
                },
              },
            },
          },
        },
        MaternityLicenseTime: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: { min: 1, parts: { coding: codingRule2, text: { min: 1, only: 'Días de licencia de maternidad' } } },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'MaternityLicenseTime' },
            'value[x]': { min: 1, types: ['Quantity'] },
            valueQuantity: valueQuantityRule,
          },
        },
      },
    },
  },
});
/** `Observation` as `PatientOccupationAtEncounterRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/PatientOccupationAtEncounterRDA. */
export type PatientOccupationAtEncounterRDA = Observation;
export const PatientOccupationAtEncounterRDA: FhirSchema<PatientOccupationAtEncounterRDA> = defineProfile(Observation, {
  name: 'PatientOccupationAtEncounterRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/PatientOccupationAtEncounterRDA',
  renames,
  parts: {
    extension: { list: true, max: 0 },
    modifierExtension: { list: true, max: 0, modifies: true },
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, max: 0 },
    status: { min: 1, only: 'final', modifies: true },
    category: { list: true, max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          parts: { system: { min: 1, only: 'http://snomed.info/sct' }, code: { min: 1, only: '184104002' }, display: { min: 1, only: 'ocupación del paciente' } },
        },
        text: { min: 1, only: 'Ocupación del paciente en el momento de la atención' },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: { list: true, max: 0 },
    encounter: encounterRule,
    'effective[x]': { max: 0 },
    issued: { max: 0 },
    performer: { list: true, max: 0 },
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: {
      parts: {
        coding: { list: true, min: 1, max: 1, parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CIUO88AC' }, code: { min: 1 }, display: { min: 1 } } },
        text: { max: 0 },
      },
    },
    dataAbsentReason: { max: 0 },
    interpretation: { list: true, max: 0 },
    note: { list: true, max: 0 },
    bodySite: { max: 0 },
    method: { max: 0 },
    specimen: { max: 0 },
    device: { max: 0 },
    referenceRange: { list: true, max: 0 },
    hasMember: { list: true, max: 0 },
    derivedFrom: { list: true, max: 0 },
    component: { list: true, max: 0, parts: { code: { min: 1 } } },
  },
});
/** `RiskAssessment` as `RiskFactorRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/RiskFactorRDA. */
export type RiskFactorRDA = RiskAssessment;
export const RiskFactorRDA: FhirSchema<RiskFactorRDA> = defineProfile(RiskAssessment, {
  name: 'RiskFactorRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/RiskFactorRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    basedOn: { max: 0 },
    parent: { max: 0 },
    status: { min: 1, only: 'registered' },
    method: { max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          codes: codesFactorRiesgoCodigos,
          parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/FactorRiesgo' }, code: { min: 1 }, display: { min: 1 } },
        },
        text: { min: 1 },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: { min: 1, targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'] },
    'occurrence[x]': { max: 0 },
    condition: { max: 0 },
    performer: { max: 0 },
    reasonCode: { list: true, max: 0 },
    reasonReference: { list: true, max: 0 },
    basis: { list: true, max: 0 },
    prediction: { list: true, max: 0 },
    mitigation: { max: 0 },
    note: { list: true, max: 0 },
  },
});
const codeRule9: ElementRule = {
  min: 1,
  parts: { coding: { list: true, parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUPS' }, code: { min: 1 }, display: { min: 1 } } } },
};
/** `ServiceRequest` as `ServiceRequestRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ServiceRequestRDA. */
export type ServiceRequestRDA = ServiceRequest;
export const ServiceRequestRDA: FhirSchema<ServiceRequestRDA> = defineProfile(ServiceRequest, {
  name: 'ServiceRequestRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ServiceRequestRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    instantiatesCanonical: { list: true, max: 0 },
    instantiatesUri: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    replaces: { list: true, max: 0 },
    requisition: { max: 0 },
    status: { min: 1, only: 'active', modifies: true },
    intent: { min: 1, only: 'order', modifies: true },
    category: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        coding: {
          list: true,
          closed: true,
          slices: {
            R866: {
              max: 1,
              codes: codesColombianHealthTechnologyCodes,
              parts: { system: systemRule9, code: { min: 1, only: '01' }, display: { min: 1, only: 'Procedimiento en salud' } },
            },
          },
        },
      },
    },
    priority: { max: 0 },
    doNotPerform: { max: 0, modifies: true },
    code: codeRule9,
    orderDetail: { list: true, max: 0 },
    'quantity[x]': { max: 0 },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: encounterRule,
    'occurrence[x]': { max: 0 },
    'asNeeded[x]': { max: 0 },
    authoredOn: { min: 1 },
    requester: { targets: ['PractitionerRDA'] },
    performerType: { max: 0 },
    performer: { list: true, max: 0 },
    locationCode: { list: true, max: 0 },
    locationReference: { list: true, max: 0 },
    reasonCode: reasonCodeRule,
    reasonReference: { list: true, max: 0 },
    insurance: { list: true, max: 0 },
    supportingInfo: { list: true, max: 0 },
    specimen: { list: true, max: 0 },
    bodySite: { list: true, max: 0 },
    note: { list: true, max: 0 },
    patientInstruction: { max: 0 },
    relevantHistory: { list: true, max: 0 },
  },
});
/** `ServiceRequest` as `OtherTechnologyServiceRequestRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/OtherTechnologyServiceRequestRDA. */
export type OtherTechnologyServiceRequestRDA = ServiceRequest;
export const OtherTechnologyServiceRequestRDA: FhirSchema<OtherTechnologyServiceRequestRDA> = defineProfile(ServiceRequest, {
  name: 'OtherTechnologyServiceRequestRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/OtherTechnologyServiceRequestRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    instantiatesCanonical: { list: true, max: 0 },
    instantiatesUri: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    replaces: { list: true, max: 0 },
    requisition: { max: 0 },
    status: { min: 1, only: 'active', modifies: true },
    intent: { min: 1, only: 'order', modifies: true },
    category: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        coding: {
          list: true,
          closed: true,
          slices: { R866: { max: 1, codes: codesColombianOtherHealthTechnologyCategoryCodes, parts: { system: systemRule9, code: { min: 1 }, display: { min: 1 } } } },
        },
      },
    },
    priority: { max: 0 },
    doNotPerform: { max: 0, modifies: true },
    code: { min: 1, parts: { coding: { list: true, max: 1, parts: { system: { only: 'http://snomed.info/sct' }, code: { min: 1 } } }, text: { min: 1 } } },
    orderDetail: { list: true, max: 0 },
    'quantity[x]': { max: 0 },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: encounterRule,
    'occurrence[x]': { max: 0 },
    'asNeeded[x]': { max: 0 },
    authoredOn: { min: 1 },
    requester: { targets: ['PractitionerRDA'] },
    performerType: { max: 0 },
    performer: { list: true, max: 0 },
    locationCode: { list: true, max: 0 },
    locationReference: { list: true, max: 0 },
    reasonCode: reasonCodeRule,
    reasonReference: { list: true, max: 0 },
    insurance: { list: true, max: 0 },
    supportingInfo: { list: true, max: 0 },
    specimen: { list: true, max: 0 },
    bodySite: { list: true, max: 0 },
    note: { list: true, max: 0 },
    patientInstruction: { max: 0 },
    relevantHistory: { list: true, max: 0 },
  },
});
/** `DocumentReference` as `DocumentReferenceEPIRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/DocumentReferenceEPIRDA. */
export type DocumentReferenceEPIRDA = DocumentReference;
export const DocumentReferenceEPIRDA: FhirSchema<DocumentReferenceEPIRDA> = defineProfile(DocumentReference, {
  name: 'DocumentReferenceEPIRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/DocumentReferenceEPIRDA',
  renames,
  parts: {
    extension: { list: true, slices: { ExtensionContentSignatureRDA: { from: extensionContentSignatureRDARule, max: 1 } } },
    masterIdentifier: {
      parts: {
        use: { max: 0 },
        type: { max: 0 },
        system: { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/EPI' },
        value: { min: 1 },
        period: { max: 0 },
        assigner: { max: 0 },
      },
    },
    identifier: { list: true, max: 0 },
    status: { min: 1, only: 'current', modifies: true },
    docStatus: { max: 0 },
    type: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 2,
          closed: true,
          slices: {
            LOINC: { min: 1, max: 1, parts: { system: { min: 1, only: 'http://loinc.org' }, code: { min: 1, only: '18842-5' }, display: { min: 1, only: 'Discharge summary' } } },
            R2284: {
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDocumentTypes' },
                code: { min: 1, only: 'EPI' },
                display: { min: 1, only: 'Epicrisis' },
              },
            },
          },
        },
      },
    },
    category: {
      list: true,
      min: 1,
      max: 1,
      parts: { coding: { list: true, parts: { system: { only: 'http://loinc.org' }, code: { min: 1, only: '55108-5' }, display: { only: 'Clinical presentation Document' } } } },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    date: { min: 1 },
    author: authorRule,
    custodian: { min: 1, parts: { reference: { only: 'Organization/MinSalud' } } },
    relatesTo: { list: true, max: 0, parts: { code: { min: 1 }, target: { min: 1 } } },
    description: { min: 1, only: 'Epicrisis del encuentro de atención en salud - RDA' },
    securityLabel: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        coding: {
          list: true,
          parts: { system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v3-Confidentiality' }, code: { min: 1, only: 'R' }, display: { min: 1, only: 'restricted' } },
        },
      },
    },
    content: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        attachment: { min: 1, parts: { contentType: { max: 0 } } },
        format: { parts: { system: { min: 1, only: 'urn:ietf:bcp:13' }, code: { min: 1, only: 'application/pdf' }, display: { only: 'PDF' } } },
      },
    },
    context: {
      parts: {
        encounter: { list: true, min: 1, max: 1, targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'] },
        event: { list: true, max: 0 },
        period: { max: 0 },
        facilityType: { max: 0 },
        practiceSetting: { max: 0 },
        sourcePatientInfo: { max: 0 },
        related: { list: true, max: 0 },
      },
    },
  },
});
const identifierRule: ElementRule = {
  list: true,
  max: 1,
  closed: true,
  slices: {
    EncounterIdentifier: {
      max: 1,
      parts: {
        id: { min: 1, only: 'EncounterIdentifier' },
        use: { min: 1, only: 'usual' },
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/Encounters' },
        value: { min: 1 },
      },
    },
  },
};
const statusHistoryRule: ElementRule = { list: true, parts: { status: { min: 1 }, period: { min: 1 } } };
const systemRule12: ElementRule = { only: 'http://terminology.hl7.org/CodeSystem/v3-ActCode' };
const classHistoryRule: ElementRule = { list: true, parts: { class: { min: 1 }, period: { min: 1 } } };
const systemRule13: ElementRule = { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianTechModality' };
const encounterModalityRule: ElementRule = {
  min: 1,
  max: 1,
  codes: codesColombianTechModalityCodes,
  parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule13, code: { min: 1 }, display: { min: 1 } } } },
};
const systemRule14: ElementRule = { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/GrupoServicios' };
const systemRule15: ElementRule = { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/EntornoAtencion' };
const encounterEnvironmentRule: ElementRule = {
  min: 1,
  max: 1,
  codes: codesEntornoAtencionCodigos,
  parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule15, code: { min: 1 }, display: { min: 1 } } } },
};
const codingRule3: ElementRule = {
  list: true,
  min: 1,
  max: 1,
  parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresAmbitosAtencion' }, code: { min: 1 }, display: { min: 1 } },
};
const systemRule16: ElementRule = { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v3-ParticipationType' };
const reasonCodeRule2: ElementRule = {
  list: true,
  min: 1,
  max: 1,
  codes: codesRIPSCausaExternaVersion2Codigos,
  parts: {
    coding: { list: true, parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSCausaExternaVersion2' }, code: { min: 1 }, display: { min: 1 } } },
  },
};
const extensionRule: ElementRule = { list: true, min: 1, slices: { ExtensionDiagnosisType: { from: extensionDiagnosisTypeRule, min: 1, max: 1 } } };
const systemRule17: ElementRule = { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole' };
const useRule: ElementRule = {
  min: 1,
  codes: codesColombianDiagnosisRoleCodes,
  parts: { coding: { list: true, parts: { system: systemRule17, code: { min: 1, only: '398192003' }, display: { min: 1, only: 'comorbilidades' } } } },
};
const locationRule: ElementRule = { list: true, parts: { location: { min: 1, targets: ['CareDeliveryLocationRDA'] } } };
/** `Encounter` as `EncounterAmbulatoryRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterAmbulatoryRDA. */
export type EncounterAmbulatoryRDA = Encounter;
export const EncounterAmbulatoryRDA: FhirSchema<EncounterAmbulatoryRDA> = defineProfile(Encounter, {
  name: 'EncounterAmbulatoryRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterAmbulatoryRDA',
  renames,
  parts: {
    extension: { list: true, slices: { ExtensionDischargeDisposition: { from: extensionDischargeDispositionRule, max: 1 } } },
    identifier: identifierRule,
    status: { min: 1, only: 'finished', modifies: true },
    statusHistory: statusHistoryRule,
    class: { min: 1, parts: { system: systemRule12, code: { min: 1, only: 'AMB' }, display: { min: 1, only: 'ambulatory' } } },
    classHistory: classHistoryRule,
    type: {
      list: true,
      min: 3,
      max: 5,
      closed: true,
      slices: {
        encounterModality: encounterModalityRule,
        encounterServiceGroup: {
          min: 1,
          max: 1,
          codes: codesGrupoServiciosCodigos,
          parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule14, code: { min: 1, only: '01' }, display: { min: 1, only: 'Consulta externa' } } } },
        },
        encounterService: {
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/REPShealthcareServices' }, code: { min: 1 }, display: { min: 1 } },
            },
          },
        },
        encounterEnvironment: encounterEnvironmentRule,
        encounterAmbitosAtencionMipres: { max: 1, codes: codesMipresAmbitosAtencionAmbulatorio, parts: { coding: codingRule3 } },
      },
    },
    serviceType: codeRule9,
    subject: { min: 1, targets: ['PatientRDA'] },
    participant: {
      list: true,
      min: 1,
      max: 1,
      closed: true,
      slices: {
        AttenderPhysician: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'AttenderPhysician' },
            type: {
              list: true,
              min: 1,
              max: 1,
              parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule16, code: { min: 1, only: 'ATND' }, display: { min: 1, only: 'attender' } } } },
            },
            period: { max: 0 },
            individual: { min: 1, targets: ['PractitionerRDA'] },
          },
        },
      },
    },
    period: valuePeriodRule,
    reasonCode: reasonCodeRule2,
    diagnosis: {
      list: true,
      min: 1,
      max: 4,
      closed: true,
      parts: { condition: { min: 1 } },
      slices: {
        MainDiagnosis: {
          min: 1,
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'MainDiagnosis' },
            extension: extensionRule,
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: { coding: { list: true, parts: { system: systemRule17, code: { min: 1, only: '8319008' }, display: { min: 1, only: 'diagnóstico primario' } } } },
            },
            rank: { min: 1, only: 1 },
          },
        },
        'Comorbidity-1': { max: 1, parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: { min: 1, only: 'Comorbidity-1' }, use: useRule, rank: { min: 1, only: 2 } } },
        'Comorbidity-2': { max: 1, parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: { min: 1, only: 'Comorbidity-2' }, use: useRule, rank: { min: 1, only: 3 } } },
        'Comorbidity-3': { max: 1, parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: { min: 1, only: 'Comorbidity-3' }, use: useRule, rank: { min: 1, only: 4 } } },
      },
    },
    location: locationRule,
    serviceProvider: { targets: ['CareDeliveryOrganizationRDA'] },
  },
  periods: { period: { past: true, timeZone: 'America/Bogota', years: 1, days: true } },
});
const performerRule: ElementRule = { list: true, min: 1, max: 1, targets: ['PractitionerRDA'] };
/** `Observation` as `ObservationClarificationNoteRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ObservationClarificationNoteRDA. */
export type ObservationClarificationNoteRDA = Observation;
export const ObservationClarificationNoteRDA: FhirSchema<ObservationClarificationNoteRDA> = defineProfile(Observation, {
  name: 'ObservationClarificationNoteRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ObservationClarificationNoteRDA',
  renames,
  parts: {
    extension: { list: true, max: 0 },
    modifierExtension: { list: true, max: 0, modifies: true },
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, max: 0 },
    status: { min: 1, only: 'final', modifies: true },
    category: { list: true, max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          parts: { system: { min: 1, only: 'http://snomed.info/sct' }, code: { min: 1, only: '445664008' }, display: { min: 1, only: 'informe enmendado' } },
        },
        text: { min: 1, only: 'Nota aclaratoria' },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: {
      list: true,
      min: 1,
      closed: true,
      slices: {
        CompositionRDA: {
          min: 1,
          max: 1,
          targets: ['CompositionAmbulatoryRDA', 'CompositionEmergencyRDA', 'CompositionHospitalizationRDA'],
          parts: { id: { min: 1, only: 'CompositionRDA' } },
        },
        Resource: {
          targets: [
            'ConditionRDA',
            'AllergyIntoleranceRDA',
            'MedicationAdministrationRDA',
            'MedicationRequestRDA',
            'MedicationAdminRequestRDA',
            'ProcedureRDA',
            'OtherTechnologyProcedureRDA',
            'AttendanceAllowanceRDA',
            'PatientOccupationAtEncounterRDA',
            'RiskFactorRDA',
            'ProcedureResultRDA',
            'ServiceRequestRDA',
            'OtherTechnologyServiceRequestRDA',
            'ObservationTriageRDA',
          ],
          parts: { id: { min: 1, only: 'Resource-1' } },
        },
      },
    },
    encounter: { targets: ['EncounterEmergencyRDA', 'EncounterHospitalizationRDA', 'EncounterAmbulatoryRDA'] },
    'effective[x]': { min: 1, types: ['DateTime'] },
    issued: { max: 0 },
    performer: performerRule,
    'value[x]': { min: 1, types: ['String'] },
    dataAbsentReason: { max: 0 },
    interpretation: { list: true, max: 0 },
    note: { list: true, max: 0 },
    bodySite: { max: 0 },
    method: { max: 0 },
    specimen: { max: 0 },
    device: { max: 0 },
    referenceRange: { list: true, max: 0 },
    hasMember: { list: true, max: 0 },
    derivedFrom: { list: true, max: 0 },
    component: { list: true, max: 0, parts: { code: { min: 1 } } },
  },
});
/** `Location` as `CareDeliveryLocationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CareDeliveryLocationRDA. */
export type CareDeliveryLocationRDA = Location;
export const CareDeliveryLocationRDA: FhirSchema<CareDeliveryLocationRDA> = defineProfile(Location, {
  name: 'CareDeliveryLocationRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CareDeliveryLocationRDA',
  renames,
  parts: {
    identifier: {
      list: true,
      min: 1,
      max: 1,
      slices: {
        REPS: { max: 1, parts: { use: { only: 'official' }, system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/REPS' }, value: { min: 1 } } },
        NoREPS: { max: 1, parts: { use: { only: 'official' }, system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/NoREPS' }, value: { min: 1 } } },
      },
    },
    status: { min: 1, modifies: true },
    name: { min: 1 },
    alias: { list: true, max: 0 },
    description: { max: 0 },
    mode: { only: 'instance' },
    type: { list: true, max: 0 },
    telecom: { list: true, max: 0 },
    address: {
      parts: {
        use: { min: 1, only: 'work' },
        type: { min: 1, only: 'physical' },
        city: { min: 1 },
        _city: cityRule,
        state: { min: 1 },
        _state: stateRule,
        country: { min: 1, only: 'CO' },
      },
    },
    position: { max: 0, parts: { longitude: { min: 1 }, latitude: { min: 1 } } },
    managingOrganization: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    partOf: { max: 0 },
    availabilityExceptions: { max: 0 },
  },
});
/** What the document `BundleAmbulatoryRDA` is written of: https://fhir.minsalud.gov.co/rda/StructureDefinition/BundleAmbulatoryRDA. */
export interface AmbulatoryRDA extends DocumentParts {
  /** The visit it tells of. */
  encounter: Encounter;
  /** Who wrote it. */
  author: (Organization | Practitioner)[];
  /** The clinic that keeps it. */
  custodian: Organization;
  /** Payment sources Document: LOINC `48768-6`. */
  payers: (Organization | Patient)[];
  /** Demographic information + History of occupation Document: LOINC `74208-0`. */
  historyOfOccupation: Observation[];
  /** Worker Sick leave form: LOINC `105583-9`. */
  attendanceAllowance: Observation[];
  /** History of Medication use Narrative: LOINC `10160-0`. */
  medications: MedicationRequest[];
  /** Allergies and adverse reactions Document: LOINC `48765-2`. */
  allergies: AllergyIntolerance[];
  /** Problem list - Reported: LOINC `11450-4`. */
  problems: Condition[];
  /** Risk assessment and screening note: LOINC `75492-9`. */
  riskFactors: RiskAssessment[];
  /** Orders for services Document: LOINC `61146-1`. */
  serviceRequests: ServiceRequest[];
  /** Note: LOINC `34109-9`. */
  clarificationNotes?: Observation[];
  /** Addendum Document: LOINC `55107-7`. */
  addendumDocuments: DocumentReference[];
}
export const AmbulatoryRDA: DocumentSchema<AmbulatoryRDA> = defineDocument({
  name: 'AmbulatoryRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/BundleAmbulatoryRDA',
  title: 'RDA Consulta',
  composition: CompositionAmbulatoryRDA,
  profiles: [
    PatientRDA,
    CareDeliveryOrganizationRDA,
    PractitionerRDA,
    HealthBenefitPlanAdminOrganizationRDA,
    ConditionRDA,
    AllergyIntoleranceRDA,
    MedicationRequestRDA,
    AttendanceAllowanceRDA,
    PatientOccupationAtEncounterRDA,
    RiskFactorRDA,
    ServiceRequestRDA,
    OtherTechnologyServiceRequestRDA,
    DocumentReferenceEPIRDA,
    EncounterAmbulatoryRDA,
    ObservationClarificationNoteRDA,
    CareDeliveryLocationRDA,
  ],
  required: ['PatientRDA', 'PractitionerRDA', 'DocumentReferenceEPIRDA'],
  closed: true,
  registeredId,
  identifierSystem: 'https://fhir.minsalud.gov.co/rda/NamingSystem/identifier-RDA',
  emptyText: 'No existen elementos conocidos para esta lista y/o el paciente no declara información',
});
const entryRule: ElementRule = {
  list: true,
  min: 1,
  slices: { EAPBPayer: { targets: ['HealthBenefitPlanAdminOrganizationRDA'] }, privatePayer: { max: 1, targets: ['PatientRDA'] } },
};
const sectionMedicationsRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: { min: 1, only: 'Historial de medicamentos' },
    code: codeRule2,
    entry: {
      list: true,
      slices: {
        medicationAdminRequest: { targets: ['MedicationAdminRequestRDA'] },
        medicationAdministration: { targets: ['MedicationAdministrationRDA'] },
        medicationRequest: { targets: ['MedicationRequestRDA'] },
      },
    },
    emptyReason: emptyReasonRule,
  },
};
const sectionProceduresHxRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: { min: 1, only: 'Historial de procedimientos' },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '47519-4', display: 'History of Procedures Document' }] } },
    entry: { list: true, targets: ['ProcedureRDA'] },
    emptyReason: emptyReasonRule,
  },
};
const sectionResultsRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: { min: 1, only: 'Resultados del uso de las tecnologías en salud' },
    code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '30954-2', display: 'Relevant diagnostic tests/laboratory data note' }] } },
    entry: { list: true, targets: ['ProcedureResultRDA'] },
    emptyReason: emptyReasonRule,
  },
};
/** `Composition` as `CompositionEmergencyRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionEmergencyRDA. */
export type CompositionEmergencyRDA = Composition;
export const CompositionEmergencyRDA: FhirSchema<CompositionEmergencyRDA> = defineProfile(Composition, {
  name: 'CompositionEmergencyRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionEmergencyRDA',
  renames,
  parts: {
    status: { min: 1, modifies: true },
    type: {
      min: 1,
      parts: {
        coding: {
          list: true,
          parts: { system: { min: 1, only: 'http://loinc.org' }, code: { min: 1, only: '59258-4' }, display: { only: 'Emergency department Discharge summary' } },
        },
      },
    },
    subject: subjectRule,
    encounter: { min: 1, targets: ['EncounterEmergencyRDA'], parts: { reference: { min: 1 } } },
    date: { min: 1 },
    author: authorRule,
    title: { min: 1 },
    confidentiality: { only: 'N' },
    attester: attesterRule,
    custodian: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    relatesTo: relatesToRule,
    section: {
      list: true,
      min: 12,
      max: 13,
      closed: true,
      parts: { author: authorRule2 },
      slices: {
        sectionPayers: {
          min: 1,
          max: 1,
          parts: { author: authorRule2, title: { min: 1, only: 'Entidad(es) responsable(s) por el plan de beneficios en salud (urgencias)' }, code: codeRule, entry: entryRule },
        },
        sectionHistoryOfOccupation: sectionHistoryOfOccupationRule,
        sectionAttendanceAllowance: sectionAttendanceAllowanceRule,
        sectionMedications: sectionMedicationsRule,
        sectionAllergies: sectionAllergiesRule,
        sectionProblems: sectionProblemsRule,
        sectionTriage: {
          min: 1,
          max: 1,
          parts: {
            author: authorRule2,
            title: { min: 1, only: 'Clasificación de triaje' },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '54094-8', display: 'Emergency department Triage note' }] } },
            entry: { list: true, min: 1, max: 1, targets: ['ObservationTriageRDA'] },
            emptyReason: { max: 0 },
          },
        },
        sectionRiskFactors: sectionRiskFactorsRule,
        sectionProceduresHx: sectionProceduresHxRule,
        sectionResults: sectionResultsRule,
        sectionServiceRequests: sectionServiceRequestsRule,
        sectionClarificationNotes: sectionClarificationNotesRule,
        sectionAddendumDocuments: sectionAddendumDocumentsRule,
      },
    },
  },
  periods: { 'event.period': { days: true } },
});
/** `Observation` as `ObservationTriageRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ObservationTriageRDA. */
export type ObservationTriageRDA = Observation;
export const ObservationTriageRDA: FhirSchema<ObservationTriageRDA> = defineProfile(Observation, {
  name: 'ObservationTriageRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ObservationTriageRDA',
  renames,
  parts: {
    extension: { list: true, max: 0 },
    modifierExtension: { list: true, max: 0, modifies: true },
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, max: 0 },
    status: { min: 1, only: 'final', modifies: true },
    category: { list: true, max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          parts: { system: { min: 1, only: 'http://snomed.info/sct' }, code: { min: 1, only: '225390008' }, display: { min: 1, only: 'triaje' } },
        },
        text: { min: 1, only: 'Triage' },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: { list: true, max: 0 },
    encounter: { targets: ['EncounterEmergencyRDA'] },
    'effective[x]': { min: 1, types: ['DateTime'] },
    issued: { max: 0 },
    performer: { list: true, max: 0 },
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: {
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          codes: codesClaseTriageCodigos,
          parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ClaseTriage' }, code: { min: 1 }, display: { min: 1 } },
        },
        text: { max: 0 },
      },
    },
    dataAbsentReason: { max: 0 },
    interpretation: { list: true, max: 0 },
    note: { list: true, max: 0 },
    bodySite: { max: 0 },
    method: { max: 0 },
    specimen: { max: 0 },
    device: { max: 0 },
    referenceRange: { list: true, max: 0 },
    hasMember: { list: true, max: 0 },
    derivedFrom: { list: true, max: 0 },
    component: { list: true, max: 0, parts: { code: { min: 1 } } },
  },
});
const medicationCodeableConceptRule: ElementRule = {
  parts: {
    coding: {
      list: true,
      min: 1,
      max: 3,
      closed: true,
      slices: {
        IUM: { max: 1, parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/IUM' }, code: { min: 1 } } },
        CUMS: { max: 1, parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUMS' }, code: { min: 1 } } },
      },
    },
  },
};
/** `MedicationAdministration` as `MedicationAdministrationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationAdministrationRDA. */
export type MedicationAdministrationRDA = MedicationAdministration;
export const MedicationAdministrationRDA: FhirSchema<MedicationAdministrationRDA> = defineProfile(MedicationAdministration, {
  name: 'MedicationAdministrationRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationAdministrationRDA',
  renames,
  parts: {
    extension: {
      list: true,
      slices: { ExtensionMedicationQuantity: { from: extensionMedicationQuantityRule, max: 1 }, ExtensionDoseQuantity: { from: extensionDoseQuantityRule, max: 1 } },
    },
    identifier: { list: true, max: 0 },
    status: { min: 1, only: 'completed', modifies: true },
    category: { min: 1, parts: { coding: codingRule } },
    'medication[x]': { min: 1, types: ['CodeableConcept'] },
    medicationCodeableConcept: medicationCodeableConceptRule,
    subject: { min: 1, targets: ['PatientRDA'] },
    context: encounterRule,
    supportingInformation: {
      list: true,
      closed: true,
      slices: {
        CareDeliveryOrganization: { max: 1, targets: ['CareDeliveryOrganizationRDA'], parts: { id: { min: 1, only: 'CareDeliveryOrganization' }, reference: { min: 1 } } },
      },
    },
    'effective[x]': { min: 1, types: ['DateTime'] },
    performer: { list: true, max: 1, parts: { actor: { min: 1, targets: ['PractitionerRDA'] } } },
    request: { min: 1, targets: ['MedicationAdminRequestRDA'] },
    dosage: {
      min: 1,
      parts: {
        text: { max: 0 },
        route: routeRule,
        dose: { min: 1, parts: { value: { min: 1 }, comparator: { max: 0 }, unit: { min: 1 }, system: systemRule3, code: { min: 1 } } },
        'rate[x]': { min: 1, types: ['Quantity'] },
        rateQuantity: { codes: codesMedicationTimeCodes, parts: { value: { min: 1 }, comparator: { max: 0 }, system: systemRule11, code: { min: 1 } } },
      },
    },
  },
});
/** `MedicationRequest` as `MedicationAdminRequestRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationAdminRequestRDA. */
export type MedicationAdminRequestRDA = MedicationRequest;
export const MedicationAdminRequestRDA: FhirSchema<MedicationAdminRequestRDA> = defineProfile(MedicationRequest, {
  name: 'MedicationAdminRequestRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationAdminRequestRDA',
  renames,
  parts: {
    contained: { list: true, max: 0 },
    identifier: { list: true, max: 0 },
    status: { min: 1, only: 'completed', modifies: true },
    statusReason: { max: 0 },
    intent: { min: 1, only: 'order', modifies: true },
    category: categoryRule,
    priority: { max: 0 },
    doNotPerform: { max: 0, modifies: true },
    'reported[x]': { min: 1, types: ['Boolean'] },
    'medication[x]': { min: 1, types: ['CodeableConcept'] },
    medicationCodeableConcept: medicationCodeableConceptRule,
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: encounterRule,
    supportingInformation: { list: true, max: 0 },
    authoredOn: { min: 1 },
    requester: { targets: ['PractitionerRDA'] },
    performer: { targets: ['CareDeliveryOrganizationRDA'] },
    performerType: { max: 0 },
    recorder: { max: 0 },
    reasonCode: reasonCodeRule,
    reasonReference: { list: true, max: 0 },
    instantiatesCanonical: { list: true, max: 0 },
    instantiatesUri: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    groupIdentifier: { max: 0 },
    courseOfTherapyType: { max: 0 },
    insurance: { list: true, max: 0 },
    note: { list: true, max: 0 },
    dosageInstruction: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        sequence: { max: 0 },
        text: { max: 0 },
        additionalInstruction: { list: true, max: 0 },
        patientInstruction: { max: 0 },
        timing: {
          min: 1,
          parts: {
            event: { list: true, max: 0 },
            repeat: {
              min: 1,
              parts: {
                duration: { min: 1 },
                durationMax: { max: 0 },
                durationUnit: { min: 1 },
                frequency: { max: 0 },
                frequencyMax: { max: 0 },
                period: { max: 0 },
                periodMax: { max: 0 },
                periodUnit: { max: 0 },
              },
            },
            code: codeRule8,
          },
        },
        'asNeeded[x]': { max: 0 },
        site: { max: 0 },
        route: { max: 0 },
        method: { max: 0 },
        doseAndRate: { list: true, max: 0 },
        maxDosePerPeriod: { max: 0 },
        maxDosePerAdministration: { max: 0 },
        maxDosePerLifetime: { max: 0 },
      },
    },
    dispenseRequest: { max: 0 },
    substitution: { max: 0, parts: { 'allowed[x]': { min: 1 } } },
    priorPrescription: { max: 0 },
    detectedIssue: { list: true, max: 0 },
    eventHistory: { list: true, max: 0 },
  },
});
/** `Procedure` as `ProcedureRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureRDA. */
export type ProcedureRDA = Procedure;
export const ProcedureRDA: FhirSchema<ProcedureRDA> = defineProfile(Procedure, {
  name: 'ProcedureRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureRDA',
  renames,
  parts: {
    contained: { list: true, max: 0 },
    extension: { list: true, slices: { ExtensionSurgicalMethod: { from: extensionSurgicalMethodRule, max: 1 } } },
    modifierExtension: { list: true, max: 0, modifies: true },
    status: { min: 1, modifies: true },
    category: {
      codes: codesColombianHealthTechnologyCategoryCodes,
      parts: { coding: { list: true, parts: { system: systemRule9, code: { min: 1, only: '01' }, display: { min: 1, only: 'Procedimiento en salud' } } } },
    },
    code: codeRule9,
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: encounterRule,
    'performed[x]': { min: 1, types: ['DateTime'] },
    performer: { list: true, min: 1, parts: { function: { max: 0 }, actor: { min: 1, targets: ['PractitionerRDA'] } } },
    reasonCode: reasonCodeRule,
    reasonReference: {
      list: true,
      min: 2,
      closed: true,
      slices: {
        MainDiagnosis: { min: 1, max: 1, targets: ['ConditionRDA'], parts: { id: { min: 1, only: 'MainDiagnosis' } } },
        Comobility: { min: 1, max: 1, targets: ['ConditionRDA'], parts: { id: { min: 1, only: 'Comobility-1' } } },
      },
    },
    complication: { list: true, parts: { coding: { list: true, parts: { system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-10' }, code: { min: 1 }, display: { min: 1 } } } } },
    focalDevice: { list: true, parts: { manipulated: { min: 1 } } },
  },
});
/** `Observation` as `ProcedureResultRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureResultRDA. */
export type ProcedureResultRDA = Observation;
export const ProcedureResultRDA: FhirSchema<ProcedureResultRDA> = defineProfile(Observation, {
  name: 'ProcedureResultRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureResultRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, min: 1, max: 1, targets: ['ProcedureRDA'] },
    status: { min: 1, only: 'final', modifies: true },
    code: codeRule9,
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: { list: true, max: 0 },
    encounter: encounterRule,
    'effective[x]': { min: 1 },
    effectiveDateTime: { min: 1 },
    issued: { max: 0 },
    performer: performerRule,
    'value[x]': { max: 0 },
    dataAbsentReason: { max: 0 },
    interpretation: { list: true, max: 0 },
    note: { list: true, max: 0 },
    bodySite: { max: 0 },
    method: { max: 0 },
    specimen: { max: 0 },
    device: { parts: { identifier: { parts: { value: { min: 1 } } } } },
    referenceRange: { list: true, max: 0 },
    hasMember: { list: true, max: 0 },
    derivedFrom: { list: true, max: 0 },
    component: {
      list: true,
      min: 1,
      parts: {
        code: { min: 1, parts: { text: { min: 1 } } },
        'value[x]': { types: ['Quantity', 'CodeableConcept', 'String'] },
        dataAbsentReason: { max: 0 },
        interpretation: { list: true, max: 0 },
        referenceRange: { list: true, max: 0 },
      },
    },
  },
});
const participantRule: ElementRule = {
  list: true,
  min: 1,
  max: 1,
  closed: true,
  slices: {
    DischargePhysician: {
      min: 1,
      max: 1,
      parts: {
        id: { min: 1, only: 'DischargePhysician' },
        type: {
          list: true,
          min: 1,
          max: 1,
          parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule16, code: { min: 1, only: 'DIS' }, display: { min: 1, only: 'discharger' } } } },
        },
        period: { max: 0 },
        individual: { min: 1, targets: ['PractitionerRDA'] },
      },
    },
  },
};
const AdmissionDiagnosisRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    condition: { min: 1, targets: ['ConditionRDA'] },
    id: { min: 1, only: 'AdmissionDiagnosis' },
    extension: extensionRule,
    use: {
      min: 1,
      codes: codesColombianDiagnosisRoleCodes,
      parts: { coding: { list: true, parts: { system: systemRule17, code: { min: 1, only: '52870002' }, display: { min: 1, only: 'diagnóstico de ingreso' } } } },
    },
    rank: { min: 1, only: 1 },
  },
};
const DischargeDiagnosisRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    condition: { min: 1, targets: ['ConditionRDA'] },
    id: { min: 1, only: 'DischargeDiagnosis' },
    extension: extensionRule,
    use: {
      min: 1,
      codes: codesColombianDiagnosisRoleCodes,
      parts: { coding: { list: true, parts: { system: systemRule17, code: { min: 1, only: '89100005' }, display: { min: 1, only: 'diagnóstico final (alta)' } } } },
    },
    rank: { min: 1, only: 2 },
  },
};
const DischargeComorbidity1Rule: ElementRule = {
  max: 1,
  parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: { min: 1, only: 'DischargeComorbidity-1' }, use: useRule, rank: { min: 1, only: 3 } },
};
const DischargeComorbidity2Rule: ElementRule = {
  max: 1,
  parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: { min: 1, only: 'DischargeComorbidity-2' }, use: useRule, rank: { min: 1, only: 4 } },
};
const DischargeComorbidity3Rule: ElementRule = {
  max: 1,
  parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: { min: 1, only: 'DischargeComorbidity-3' }, use: useRule, rank: { min: 1, only: 5 } },
};
const ComplicationDiagnosisRule: ElementRule = {
  max: 1,
  parts: {
    condition: { min: 1, targets: ['ConditionRDA'] },
    id: { min: 1, only: 'ComplicationDiagnosis' },
    use: {
      min: 1,
      codes: codesColombianDiagnosisRoleCodes,
      parts: { coding: { list: true, parts: { system: systemRule17, code: { min: 1, only: '263718001' }, display: { min: 1, only: 'complicación' } } } },
    },
    rank: { min: 1, only: 7 },
  },
};
const CauseOfDeathRule: ElementRule = {
  max: 1,
  parts: {
    condition: { min: 1, targets: ['ConditionRDA'] },
    id: { min: 1, only: 'CauseOfDeath' },
    use: {
      min: 1,
      codes: codesColombianDiagnosisRoleCodes,
      parts: { coding: { list: true, parts: { system: systemRule17, code: { min: 1, only: '16100001' }, display: { min: 1, only: 'diagnóstico de la causa de muerte' } } } },
    },
    rank: { min: 1, only: 6 },
  },
};
const hospitalizationRule: ElementRule = {
  parts: {
    extension: { list: true, slices: { ExtensionDischargeDeceasedStatus: { from: extensionDischargeDeceasedStatusRule, max: 1 } } },
    admitSource: {
      codes: codesViaIngresoCodigos,
      parts: { coding: { list: true, parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ViaIngreso' }, code: { min: 1 }, display: { min: 1 } } } },
    },
    destination: { targets: ['CareDeliveryOrganizationRDA'] },
    dischargeDisposition: {
      codes: codesCondicionyDestinoUsuarioEgresoCodigos,
      parts: { coding: { list: true, parts: { system: systemRule2, code: { min: 1 }, display: { min: 1 } } } },
    },
  },
};
/** `Encounter` as `EncounterEmergencyRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterEmergencyRDA. */
export type EncounterEmergencyRDA = Encounter;
export const EncounterEmergencyRDA: FhirSchema<EncounterEmergencyRDA> = defineProfile(Encounter, {
  name: 'EncounterEmergencyRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterEmergencyRDA',
  renames,
  parts: {
    identifier: identifierRule,
    status: { min: 1, only: 'finished', modifies: true },
    statusHistory: statusHistoryRule,
    class: { min: 1, parts: { system: systemRule12, code: { min: 1, only: 'EMER' }, display: { min: 1, only: 'emergency' } } },
    classHistory: classHistoryRule,
    type: {
      list: true,
      min: 3,
      max: 4,
      closed: true,
      slices: {
        encounterModality: encounterModalityRule,
        encounterServiceGroup: {
          min: 1,
          max: 1,
          codes: codesGrupoServiciosCodigos,
          parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule14, code: { min: 1, only: '05' }, display: { min: 1, only: 'Atención inmediata' } } } },
        },
        encounterEnvironment: {
          min: 1,
          max: 1,
          codes: codesEntornoAtencionCodigos,
          parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule15, code: { min: 1, only: '05' }, display: { min: 1, only: 'Institucional' } } } },
        },
        encounterAmbitosAtencionMipres: { max: 1, codes: codesMipresAmbitosAtencionUrgencias, parts: { coding: codingRule3 } },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    participant: participantRule,
    period: valuePeriodRule,
    reasonCode: reasonCodeRule2,
    diagnosis: {
      list: true,
      min: 2,
      max: 5,
      closed: true,
      parts: { condition: { min: 1 } },
      slices: {
        AdmissionDiagnosis: AdmissionDiagnosisRule,
        DischargeDiagnosis: DischargeDiagnosisRule,
        'DischargeComorbidity-1': DischargeComorbidity1Rule,
        'DischargeComorbidity-2': DischargeComorbidity2Rule,
        'DischargeComorbidity-3': DischargeComorbidity3Rule,
        ComplicationDiagnosis: ComplicationDiagnosisRule,
        CauseOfDeath: CauseOfDeathRule,
      },
    },
    hospitalization: hospitalizationRule,
    location: locationRule,
    serviceProvider: { targets: ['CareDeliveryOrganizationRDA'] },
  },
  periods: { period: { past: true, timeZone: 'America/Bogota', years: 1, days: true } },
});
/** What the document `BundleEmergencyRDA` is written of: https://fhir.minsalud.gov.co/rda/StructureDefinition/BundleEmergencyRDA. */
export interface EmergencyRDA extends DocumentParts {
  /** The visit it tells of. */
  encounter: Encounter;
  /** Who wrote it. */
  author: (Organization | Practitioner)[];
  /** The clinic that keeps it. */
  custodian: Organization;
  /** Payment sources Document: LOINC `48768-6`. */
  payers: (Organization | Patient)[];
  /** Demographic information + History of occupation Document: LOINC `74208-0`. */
  historyOfOccupation: Observation[];
  /** Worker Sick leave form: LOINC `105583-9`. */
  attendanceAllowance: Observation[];
  /** History of Medication use Narrative: LOINC `10160-0`. */
  medications: (MedicationAdministration | MedicationRequest)[];
  /** Allergies and adverse reactions Document: LOINC `48765-2`. */
  allergies: AllergyIntolerance[];
  /** Problem list - Reported: LOINC `11450-4`. */
  problems: Condition[];
  /** Emergency department Triage note: LOINC `54094-8`. */
  triage: Observation[];
  /** Risk assessment and screening note: LOINC `75492-9`. */
  riskFactors: RiskAssessment[];
  /** History of Procedures Document: LOINC `47519-4`. */
  proceduresHx: Procedure[];
  /** Relevant diagnostic tests/laboratory data note: LOINC `30954-2`. */
  results: Observation[];
  /** Orders for services Document: LOINC `61146-1`. */
  serviceRequests: ServiceRequest[];
  /** Note: LOINC `34109-9`. */
  clarificationNotes?: Observation[];
  /** Addendum Document: LOINC `55107-7`. */
  addendumDocuments: DocumentReference[];
}
export const EmergencyRDA: DocumentSchema<EmergencyRDA> = defineDocument({
  name: 'EmergencyRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/BundleEmergencyRDA',
  title: 'RDA Urgencias',
  composition: CompositionEmergencyRDA,
  profiles: [
    PatientRDA,
    CareDeliveryOrganizationRDA,
    PractitionerRDA,
    HealthBenefitPlanAdminOrganizationRDA,
    ConditionRDA,
    ObservationTriageRDA,
    AllergyIntoleranceRDA,
    MedicationAdministrationRDA,
    MedicationAdminRequestRDA,
    MedicationRequestRDA,
    AttendanceAllowanceRDA,
    PatientOccupationAtEncounterRDA,
    RiskFactorRDA,
    ProcedureRDA,
    ProcedureResultRDA,
    ServiceRequestRDA,
    OtherTechnologyServiceRequestRDA,
    DocumentReferenceEPIRDA,
    EncounterEmergencyRDA,
    ObservationClarificationNoteRDA,
    CareDeliveryLocationRDA,
  ],
  required: ['PatientRDA', 'CareDeliveryOrganizationRDA', 'PractitionerRDA', 'DocumentReferenceEPIRDA'],
  closed: true,
  registeredId,
  identifierSystem: 'https://fhir.minsalud.gov.co/rda/NamingSystem/identifier-RDA',
  emptyText: 'No existen elementos conocidos para esta lista y/o el paciente no declara información',
});
/** `Composition` as `CompositionHospitalizationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionHospitalizationRDA. */
export type CompositionHospitalizationRDA = Composition;
export const CompositionHospitalizationRDA: FhirSchema<CompositionHospitalizationRDA> = defineProfile(Composition, {
  name: 'CompositionHospitalizationRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionHospitalizationRDA',
  renames,
  parts: {
    status: { min: 1, modifies: true },
    type: {
      min: 1,
      parts: {
        coding: { list: true, parts: { system: { min: 1, only: 'http://loinc.org' }, code: { min: 1, only: '34105-7' }, display: { only: 'Hospital Discharge summary' } } },
      },
    },
    subject: subjectRule,
    encounter: { min: 1, targets: ['EncounterHospitalizationRDA'], parts: { reference: { min: 1 } } },
    date: { min: 1 },
    author: { list: true, min: 1, max: 1, targets: ['CareDeliveryOrganizationRDA'] },
    title: { min: 1 },
    confidentiality: { only: 'N' },
    attester: attesterRule,
    custodian: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    relatesTo: relatesToRule,
    section: {
      list: true,
      min: 11,
      max: 12,
      closed: true,
      parts: { author: authorRule2 },
      slices: {
        sectionPayers: {
          min: 1,
          max: 1,
          parts: {
            author: authorRule2,
            title: { min: 1, only: 'Entidad(es) responsable(s) por el plan de beneficios en salud (Hospitalización / Internación)' },
            code: codeRule,
            entry: entryRule,
          },
        },
        sectionHistoryOfOccupation: sectionHistoryOfOccupationRule,
        sectionAttendanceAllowance: sectionAttendanceAllowanceRule,
        sectionMedications: sectionMedicationsRule,
        sectionAllergies: sectionAllergiesRule,
        sectionProblems: {
          min: 1,
          max: 1,
          parts: { author: authorRule2, title: titleRule3, code: codeRule4, entry: { list: true, targets: ['ConditionRDA'] }, emptyReason: emptyReasonRule },
        },
        sectionRiskFactors: sectionRiskFactorsRule,
        sectionProceduresHx: sectionProceduresHxRule,
        sectionResults: sectionResultsRule,
        sectionServiceRequests: sectionServiceRequestsRule,
        sectionClarificationNotes: sectionClarificationNotesRule,
        sectionAddendumDocuments: {
          min: 1,
          max: 1,
          parts: {
            author: authorRule2,
            title: { min: 1, only: 'Documentos de soporte' },
            code: codeRule5,
            entry: { list: true, max: 1, targets: ['DocumentReferenceEPIRDA'] },
            emptyReason: emptyReasonRule,
          },
        },
      },
    },
  },
  periods: { 'event.period': { days: true } },
});
/** `Encounter` as `EncounterHospitalizationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterHospitalizationRDA. */
export type EncounterHospitalizationRDA = Encounter;
export const EncounterHospitalizationRDA: FhirSchema<EncounterHospitalizationRDA> = defineProfile(Encounter, {
  name: 'EncounterHospitalizationRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterHospitalizationRDA',
  renames,
  parts: {
    identifier: identifierRule,
    status: { min: 1, only: 'finished', modifies: true },
    statusHistory: statusHistoryRule,
    class: { min: 1, parts: { system: systemRule12, code: { min: 1, only: 'IMP' }, display: { min: 1, only: 'inpatient encounter' } } },
    classHistory: classHistoryRule,
    type: {
      list: true,
      min: 3,
      max: 4,
      closed: true,
      slices: {
        encounterModality: encounterModalityRule,
        encounterServiceGroup: {
          min: 1,
          max: 1,
          codes: codesGrupoServiciosCodigos,
          parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule14, code: { min: 1, only: '03' }, display: { min: 1, only: 'Internación' } } } },
        },
        encounterEnvironment: encounterEnvironmentRule,
        encounterAmbitosAtencionMipres: { max: 1, codes: codesMipresAmbitosAtencionHospitalario, parts: { coding: codingRule3 } },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    participant: participantRule,
    period: valuePeriodRule,
    reasonCode: reasonCodeRule2,
    diagnosis: {
      list: true,
      min: 2,
      max: 7,
      closed: true,
      parts: { condition: { min: 1 } },
      slices: {
        AdmissionDiagnosis: AdmissionDiagnosisRule,
        DischargeDiagnosis: DischargeDiagnosisRule,
        'DischargeComorbidity-1': DischargeComorbidity1Rule,
        'DischargeComorbidity-2': DischargeComorbidity2Rule,
        'DischargeComorbidity-3': DischargeComorbidity3Rule,
        CauseOfDeath: CauseOfDeathRule,
        ComplicationDiagnosis: ComplicationDiagnosisRule,
      },
    },
    hospitalization: hospitalizationRule,
    location: locationRule,
    serviceProvider: { targets: ['CareDeliveryOrganizationRDA'] },
  },
  periods: { period: { past: true, timeZone: 'America/Bogota', years: 1, days: true } },
});
/** What the document `BundleHospitalizationRDA` is written of: https://fhir.minsalud.gov.co/rda/StructureDefinition/BundleHospitalizationRDA. */
export interface HospitalizationRDA extends DocumentParts {
  /** The visit it tells of. */
  encounter: Encounter;
  /** Who wrote it. */
  author: Organization[];
  /** The clinic that keeps it. */
  custodian: Organization;
  /** Payment sources Document: LOINC `48768-6`. */
  payers: (Organization | Patient)[];
  /** Demographic information + History of occupation Document: LOINC `74208-0`. */
  historyOfOccupation: Observation[];
  /** Worker Sick leave form: LOINC `105583-9`. */
  attendanceAllowance: Observation[];
  /** History of Medication use Narrative: LOINC `10160-0`. */
  medications: (MedicationAdministration | MedicationRequest)[];
  /** Allergies and adverse reactions Document: LOINC `48765-2`. */
  allergies: AllergyIntolerance[];
  /** Problem list - Reported: LOINC `11450-4`. */
  problems: Condition[];
  /** Risk assessment and screening note: LOINC `75492-9`. */
  riskFactors: RiskAssessment[];
  /** History of Procedures Document: LOINC `47519-4`. */
  proceduresHx: Procedure[];
  /** Relevant diagnostic tests/laboratory data note: LOINC `30954-2`. */
  results: Observation[];
  /** Orders for services Document: LOINC `61146-1`. */
  serviceRequests: ServiceRequest[];
  /** Note: LOINC `34109-9`. */
  clarificationNotes?: Observation[];
  /** Addendum Document: LOINC `55107-7`. */
  addendumDocuments: DocumentReference[];
}
export const HospitalizationRDA: DocumentSchema<HospitalizationRDA> = defineDocument({
  name: 'HospitalizationRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/BundleHospitalizationRDA',
  title: 'RDA Hospitalización',
  composition: CompositionHospitalizationRDA,
  profiles: [
    PatientRDA,
    CareDeliveryOrganizationRDA,
    PractitionerRDA,
    HealthBenefitPlanAdminOrganizationRDA,
    ConditionRDA,
    AllergyIntoleranceRDA,
    MedicationAdministrationRDA,
    MedicationAdminRequestRDA,
    MedicationRequestRDA,
    AttendanceAllowanceRDA,
    PatientOccupationAtEncounterRDA,
    RiskFactorRDA,
    ProcedureRDA,
    ProcedureResultRDA,
    ServiceRequestRDA,
    OtherTechnologyServiceRequestRDA,
    DocumentReferenceEPIRDA,
    EncounterHospitalizationRDA,
    ObservationClarificationNoteRDA,
    CareDeliveryLocationRDA,
  ],
  required: ['PatientRDA', 'CareDeliveryOrganizationRDA', 'PractitionerRDA', 'DocumentReferenceEPIRDA'],
  closed: true,
  registeredId,
  identifierSystem: 'https://fhir.minsalud.gov.co/rda/NamingSystem/identifier-RDA',
  emptyText: 'No existen elementos conocidos para esta lista y/o el paciente no declara información',
});
/** `Composition` as `CompositionPatientStatementRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionPatientStatementRDA. */
export type CompositionPatientStatementRDA = Composition;
export const CompositionPatientStatementRDA: FhirSchema<CompositionPatientStatementRDA> = defineProfile(Composition, {
  name: 'CompositionPatientStatementRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionPatientStatementRDA',
  renames,
  parts: {
    identifier: { parts: { system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/identifier-RDA' }, value: { min: 1 }, assigner: { targets: ['Organization'] } } },
    status: { min: 1, only: 'final', modifies: true },
    type: {
      min: 1,
      codes: codesDocumentTypeCodesRDA,
      parts: {
        coding: {
          list: true,
          parts: { system: { min: 1, only: 'http://loinc.org' }, code: { min: 1, only: '102089-0' }, display: { only: 'FHIR resource patient medical record' } },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: { max: 0, targets: ['Encounter'] },
    date: { min: 1 },
    author: performerRule,
    title: { min: 1, only: 'Resumen Digital de Atención en Salud - RDA de antecedentes manifestados por el paciente' },
    confidentiality: { only: 'N' },
    attester: { list: true, max: 1, parts: { mode: { min: 1, only: 'legal' }, party: { targets: ['PatientRDA'], parts: { reference: { min: 1 } } } } },
    custodian: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    relatesTo: { list: true, max: 0, parts: { code: { min: 1 }, 'target[x]': { min: 1, targets: ['Composition'] } } },
    event: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        code: {
          list: true,
          min: 2,
          max: 2,
          closed: true,
          slices: {
            eventCodeModality: {
              min: 1,
              max: 1,
              parts: {
                coding: { list: true, min: 1, max: 1, codes: codesColombianTechModalityCodes, parts: { system: systemRule13, code: { min: 1 }, display: { min: 1 } } },
                text: { max: 0 },
              },
            },
            eventCodeServiceGroup: {
              min: 1,
              max: 1,
              parts: {
                coding: { list: true, min: 1, max: 1, codes: codesGrupoServiciosCodigos, parts: { system: systemRule14, code: { min: 1 }, display: { min: 1 } } },
                text: { max: 0 },
              },
            },
          },
        },
        period: valuePeriodRule,
        detail: { list: true, max: 1, targets: ['CareDeliveryLocationRDA'] },
      },
    },
    section: {
      list: true,
      min: 4,
      max: 4,
      closed: true,
      parts: { author: authorRule2 },
      slices: {
        sectionMedications: {
          min: 1,
          max: 1,
          parts: {
            author: authorRule2,
            title: { min: 1, only: 'Historial de medicamentos' },
            code: codeRule2,
            entry: { list: true, targets: ['MedicationStatementRDA'] },
            emptyReason: emptyReasonRule,
          },
        },
        sectionAllergies: {
          min: 1,
          max: 1,
          parts: { author: authorRule2, title: titleRule2, code: codeRule3, entry: { list: true, targets: ['AllergyIntoleranceStatementRDA'] }, emptyReason: emptyReasonRule },
        },
        sectionProblems: {
          min: 1,
          max: 1,
          parts: { author: authorRule2, title: titleRule3, code: codeRule4, entry: { list: true, targets: ['ConditionStatementRDA'] }, emptyReason: emptyReasonRule },
        },
        sectionFamilyMemberHistory: {
          min: 1,
          max: 1,
          parts: {
            author: authorRule2,
            title: { min: 1, only: 'Historial de antecedentes familiares' },
            code: { min: 1, only: { coding: [{ system: 'http://loinc.org', code: '10157-6', display: 'History of family member diseases Narrative' }] } },
            entry: { list: true, targets: ['FamilyMemberHistoryRDA'] },
            emptyReason: emptyReasonRule,
          },
        },
      },
    },
  },
  periods: { 'event.period': { past: true, timeZone: 'America/Bogota', years: 1, days: true } },
});
const ICD10Rule: ElementRule = { max: 1, parts: { system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-10' }, code: { min: 1 }, display: { min: 1 } } };
/** `Condition` as `ConditionStatementRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionStatementRDA. */
export type ConditionStatementRDA = Condition;
export const ConditionStatementRDA: FhirSchema<ConditionStatementRDA> = defineProfile(Condition, {
  name: 'ConditionStatementRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionStatementRDA',
  renames,
  parts: {
    clinicalStatus: clinicalStatusRule,
    verificationStatus: {
      modifies: true,
      parts: { coding: { list: true, parts: { system: systemRule7, code: { min: 1, only: 'unconfirmed' }, display: { min: 1, only: 'Unconfirmed' } } } },
    },
    severity: { max: 0 },
    code: { min: 1, parts: { coding: { list: true, closed: true, slices: { ICD10: ICD10Rule, ICD11: ICD11Rule } } } },
    bodySite: { list: true, max: 0 },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: { max: 0 },
    'onset[x]': { max: 0 },
    'abatement[x]': { max: 0 },
    recordedDate: { max: 0 },
    recorder: { max: 0 },
    asserter: { max: 0 },
  },
});
/** `AllergyIntolerance` as `AllergyIntoleranceStatementRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceStatementRDA. */
export type AllergyIntoleranceStatementRDA = AllergyIntolerance;
export const AllergyIntoleranceStatementRDA: FhirSchema<AllergyIntoleranceStatementRDA> = defineProfile(AllergyIntolerance, {
  name: 'AllergyIntoleranceStatementRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceStatementRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    clinicalStatus: clinicalStatusRule2,
    verificationStatus: {
      modifies: true,
      parts: { coding: { list: true, parts: { system: systemRule8, code: { min: 1, only: 'unconfirmed' }, display: { min: 1, only: 'Unconfirmed' } } } },
    },
    category: { list: true, max: 0 },
    criticality: { max: 0 },
    code: codeRule7,
    patient: { min: 1, targets: ['PatientRDA'] },
    encounter: { max: 0 },
    recordedDate: { max: 0 },
    recorder: { max: 0 },
    asserter: { max: 0 },
    lastOccurrence: { max: 0 },
    note: { list: true, max: 0 },
    reaction: reactionRule,
  },
});
/** `MedicationStatement` as `MedicationStatementRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationStatementRDA. */
export type MedicationStatementRDA = MedicationStatement;
export const MedicationStatementRDA: FhirSchema<MedicationStatementRDA> = defineProfile(MedicationStatement, {
  name: 'MedicationStatementRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationStatementRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, max: 0 },
    status: { min: 1, modifies: true },
    statusReason: { list: true, max: 0 },
    category: { max: 0 },
    'medication[x]': { min: 1, types: ['CodeableConcept'] },
    medicationCodeableConcept: { parts: { coding: { list: true, closed: true, slices: { DCI: { parts: { system: systemRule10, code: { min: 1 }, display: { min: 1 } } } } } } },
    subject: { min: 1, targets: ['PatientRDA'] },
    context: { max: 0 },
    'effective[x]': { max: 0 },
    dateAsserted: { max: 0 },
    informationSource: { targets: ['PatientRDA'] },
    derivedFrom: { list: true, max: 0 },
    reasonCode: { list: true, max: 0 },
    reasonReference: { list: true, max: 0 },
    dosage: {
      list: true,
      parts: {
        sequence: { max: 0 },
        additionalInstruction: { list: true, max: 0 },
        patientInstruction: { max: 0 },
        timing: { max: 0 },
        'asNeeded[x]': { max: 0 },
        site: { max: 0 },
        route: { max: 0 },
        method: { max: 0 },
        doseAndRate: { list: true, max: 0 },
        maxDosePerPeriod: { max: 0 },
        maxDosePerAdministration: { max: 0 },
        maxDosePerLifetime: { max: 0 },
      },
    },
  },
});
/** `FamilyMemberHistory` as `FamilyMemberHistoryRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/FamilyMemberHistoryRDA. */
export type FamilyMemberHistoryRDA = FamilyMemberHistory;
export const FamilyMemberHistoryRDA: FhirSchema<FamilyMemberHistoryRDA> = defineProfile(FamilyMemberHistory, {
  name: 'FamilyMemberHistoryRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/FamilyMemberHistoryRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    instantiatesCanonical: { list: true, max: 0 },
    instantiatesUri: { list: true, max: 0 },
    status: { min: 1, modifies: true },
    dataAbsentReason: { max: 0 },
    patient: { min: 1, targets: ['PatientRDA'] },
    date: { max: 0 },
    name: { max: 0 },
    relationship: {
      min: 1,
      codes: codesParentescoAntecedenteCodigos,
      parts: {
        coding: { list: true, parts: { system: { only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ParentescoAntecedente' }, code: { min: 1 }, display: { min: 1 } } },
        text: { max: 0 },
      },
    },
    sex: { max: 0 },
    'born[x]': { max: 0 },
    'age[x]': { max: 0 },
    'deceased[x]': { max: 0 },
    reasonCode: { list: true, max: 0 },
    reasonReference: { list: true, max: 0 },
    note: { list: true, max: 0 },
    condition: {
      list: true,
      parts: {
        code: {
          min: 1,
          parts: {
            coding: {
              list: true,
              closed: true,
              slices: { ICD10: ICD10Rule, ICD11: { parts: { system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-11' }, code: { min: 1 }, display: { min: 1 } } } },
            },
          },
        },
        outcome: { max: 0 },
        contributedToDeath: { max: 0 },
        'onset[x]': { max: 0 },
        note: { list: true, max: 0 },
      },
    },
  },
});
/** What the document `BundlePatientStatementRDA` is written of: https://fhir.minsalud.gov.co/rda/StructureDefinition/BundlePatientStatementRDA. */
export interface PatientStatementRDA extends DocumentParts {
  /** The one that the guide takes. */
  status: 'final';
  /** The guide has no place for it. */
  encounter?: never;
  /** The guide has no place for it. */
  relatesTo?: never;
  /** Who wrote it. */
  author: Practitioner[];
  /** The clinic that keeps it. */
  custodian: Organization;
  /** The care it tells of, and when it was. */
  event: CompositionEvent[];
  /** History of Medication use Narrative: LOINC `10160-0`. */
  medications: MedicationStatement[];
  /** Allergies and adverse reactions Document: LOINC `48765-2`. */
  allergies: AllergyIntolerance[];
  /** Problem list - Reported: LOINC `11450-4`. */
  problems: Condition[];
  /** History of family member diseases Narrative: LOINC `10157-6`. */
  familyMemberHistory: FamilyMemberHistory[];
}
export const PatientStatementRDA: DocumentSchema<PatientStatementRDA> = defineDocument({
  name: 'PatientStatementRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/BundlePatientStatementRDA',
  title: 'Resumen Digital de Atención en Salud - RDA de antecedentes manifestados por el paciente',
  composition: CompositionPatientStatementRDA,
  profiles: [
    PatientRDA,
    CareDeliveryOrganizationRDA,
    PractitionerRDA,
    ConditionStatementRDA,
    AllergyIntoleranceStatementRDA,
    MedicationStatementRDA,
    FamilyMemberHistoryRDA,
    CareDeliveryLocationRDA,
  ],
  required: ['PatientRDA', 'PractitionerRDA'],
  closed: true,
  registeredId,
  identifierSystem: 'https://fhir.minsalud.gov.co/rda/NamingSystem/identifier-RDA',
  emptyText: 'No existen elementos conocidos para esta lista y/o el paciente no declara información',
});
