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
import { ABSENT, fixed, REQUIRED } from './rules';
import type { ElementRule } from './rules';

/** What the guide names in another way than HL7 and WHO do. */
const renames = {
  'http://id.who.int/icd/release/11/mms': 'http://hl7.org/fhir/sid/icd-11',
  'http://hl7.org/fhir/StructureDefinition/humanname-fathers-family': 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionFathersFamilyName',
  'http://hl7.org/fhir/StructureDefinition/humanname-mothers-family': 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMothersFamilyName',
};
const valueCodingRule: ElementRule = { parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ISO31661'), version: ABSENT, code: REQUIRED, userSelected: ABSENT } };
const extensionPatientNationalityRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientNationality'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: valueCodingRule,
  },
};
/** The extension `ExtensionPatientNationality`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientNationality. */
export const extensionPatientNationality: CodeExtension = defineExtension(extensionPatientNationalityRule);
const extensionBirthPlaceRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthPlace'),
    'value[x]': { min: 1, types: ['Address'] },
    valueAddress: {
      parts: { use: ABSENT, type: ABSENT, text: ABSENT, line: ABSENT, city: REQUIRED, district: ABSENT, state: REQUIRED, postalCode: ABSENT, country: REQUIRED, period: ABSENT },
    },
  },
};
/** The extension `ExtensionBirthPlace`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthPlace. */
export const extensionBirthPlace: GuideExtension<Address> = defineExtension(extensionBirthPlaceRule);
const codesColombianEthnicGroupCodes = [
  ['1', 'Indigena'],
  ['2', 'ROM (Gitano)'],
  ['3', 'Raizal (Archipielago San Andrés y Providencia)'],
  ['4', 'Palenquero de San Basilio'],
  ['5', 'Negro(a) o mulato(a) o afrocolombiano(a) o afrodescendiente'],
  ['6', 'Otras etnias'],
  ['99', 'Ninguna de las anteriores'],
] as const;
/** The codes of `ColombianEthnicGroup`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianEthnicGroup. */
export const ColombianEthnicGroup: CodeList<(typeof codesColombianEthnicGroupCodes)[number][0]> = defineCodeList(
  'ColombianEthnicGroup',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianEthnicGroup',
  codesColombianEthnicGroupCodes,
);
const extensionPatientEthnicityRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicity'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianEthnicGroupCodes,
      parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianEthnicGroup'), version: ABSENT, code: REQUIRED, display: REQUIRED, userSelected: ABSENT },
    },
  },
};
/** The extension `ExtensionPatientEthnicity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicity. */
export const extensionPatientEthnicity: GuideExtension<(typeof codesColombianEthnicGroupCodes)[number][0]> = defineExtension(extensionPatientEthnicityRule);
const extensionPatientEthnicCommunityRule: ElementRule = {
  parts: { extension: ABSENT, url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicCommunity'), 'value[x]': { min: 1, types: ['String'] } },
};
/** The extension `ExtensionPatientEthnicCommunity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicCommunity. */
export const extensionPatientEthnicCommunity: GuideExtension<string> = defineExtension(extensionPatientEthnicCommunityRule);
const codesColombianDisabilityClassificationCodes = [
  ['01', 'Discapacidad física'],
  ['02', 'Discapacidad visual'],
  ['03', 'Discapacidad auditiva'],
  ['04', 'Discapacidad intelectual'],
  ['05', 'Discapacidad sicosocial'],
  ['06', 'Sordoceguera'],
  ['07', 'Discapacidad múltiple'],
  ['08', 'Sin discapacidad'],
] as const;
/** The codes of `ColombianDisabilityClassification`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDisabilityClassification. */
export const ColombianDisabilityClassification: CodeList<(typeof codesColombianDisabilityClassificationCodes)[number][0]> = defineCodeList(
  'ColombianDisabilityClassification',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDisabilityClassification',
  codesColombianDisabilityClassificationCodes,
);
const extensionPatientDisabilityRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientDisability'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianDisabilityClassificationCodes,
      parts: {
        system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDisabilityClassification'),
        version: ABSENT,
        code: REQUIRED,
        display: REQUIRED,
        userSelected: ABSENT,
      },
    },
  },
};
/** The extension `ExtensionPatientDisability`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientDisability. */
export const extensionPatientDisability: GuideExtension<(typeof codesColombianDisabilityClassificationCodes)[number][0]> = defineExtension(extensionPatientDisabilityRule);
const codesColombianGenderIdentityCodes = [
  ['01', 'Masculino'],
  ['02', 'Femenino'],
  ['03', 'Transgénero'],
  ['04', 'Neutro'],
  ['05', 'No lo declara'],
] as const;
/** The codes of `ColombianGenderIdentity`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderIdentity. */
export const ColombianGenderIdentity: CodeList<(typeof codesColombianGenderIdentityCodes)[number][0]> = defineCodeList(
  'ColombianGenderIdentity',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderIdentity',
  codesColombianGenderIdentityCodes,
);
const extensionPatientGenderIdentityRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientGenderIdentity'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianGenderIdentityCodes,
      parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderIdentity'), version: ABSENT, code: REQUIRED, display: REQUIRED, userSelected: ABSENT },
    },
  },
};
/** The extension `ExtensionPatientGenderIdentity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientGenderIdentity. */
export const extensionPatientGenderIdentity: GuideExtension<(typeof codesColombianGenderIdentityCodes)[number][0]> = defineExtension(extensionPatientGenderIdentityRule);
const codesColombianPersonIdentifierCodes = [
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
] as const;
const extensionFathersFamilyNameRule: ElementRule = {
  parts: { extension: ABSENT, url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionFathersFamilyName'), 'value[x]': { min: 1, types: ['String'] } },
};
/** The extension `ExtensionFathersFamilyName`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionFathersFamilyName. */
export const extensionFathersFamilyName: GuideExtension<string> = defineExtension(extensionFathersFamilyNameRule);
const extensionMothersFamilyNameRule: ElementRule = {
  parts: {
    id: { only: 'ExtensionMothersFamilyName' },
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMothersFamilyName'),
    'value[x]': { min: 1, types: ['String'] },
  },
};
/** The extension `ExtensionMothersFamilyName`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMothersFamilyName. */
export const extensionMothersFamilyName: GuideExtension<string> = defineExtension(extensionMothersFamilyNameRule);
const codesColombianGenderGroupCodes = [
  ['01', 'Hombre'],
  ['02', 'Mujer'],
  ['03', 'Indeterminado o Intersexual'],
] as const;
/** The codes of `ColombianGenderGroup`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderGroup. */
export const ColombianGenderGroup: CodeList<(typeof codesColombianGenderGroupCodes)[number][0]> = defineCodeList(
  'ColombianGenderGroup',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderGroup',
  codesColombianGenderGroupCodes,
);
const extensionBiologicalGenderRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBiologicalGender'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianGenderGroupCodes,
      parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderGroup'), version: ABSENT, code: REQUIRED, display: REQUIRED, userSelected: ABSENT },
    },
  },
};
/** The extension `ExtensionBiologicalGender`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBiologicalGender. */
export const extensionBiologicalGender: GuideExtension<(typeof codesColombianGenderGroupCodes)[number][0]> = defineExtension(extensionBiologicalGenderRule);
const extensionBirthTimeRule: ElementRule = {
  parts: { extension: ABSENT, url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthTime'), 'value[x]': { min: 1, types: ['Time'] } },
};
/** The extension `ExtensionBirthTime`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthTime. */
export const extensionBirthTime: GuideExtension<string> = defineExtension(extensionBirthTimeRule);
const codesColombianResidenceZoneCodes = [
  ['01', 'Urbana'],
  ['02', 'Rural'],
] as const;
/** The codes of `ColombianResidenceZone`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianResidenceZone. */
export const ColombianResidenceZone: CodeList<(typeof codesColombianResidenceZoneCodes)[number][0]> = defineCodeList(
  'ColombianResidenceZone',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianResidenceZone',
  codesColombianResidenceZoneCodes,
);
const extensionResidenceZoneRule: ElementRule = {
  parts: {
    id: { only: 'ExtensionResidenceZone' },
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionResidenceZone'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianResidenceZoneCodes,
      parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianResidenceZone'), version: ABSENT, code: REQUIRED, display: REQUIRED, userSelected: ABSENT },
    },
  },
};
/** The extension `ExtensionResidenceZone`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionResidenceZone. */
export const extensionResidenceZone: GuideExtension<(typeof codesColombianResidenceZoneCodes)[number][0]> = defineExtension(extensionResidenceZoneRule);
const systemRule: ElementRule = fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/DIVIPOLA');
const extensionDivipolaMunicipalityRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaMunicipality'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: { parts: { system: systemRule, version: ABSENT, code: REQUIRED, userSelected: ABSENT } },
  },
};
/** The extension `ExtensionDivipolaMunicipality`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaMunicipality. */
export const extensionDivipolaMunicipality: CodeExtension = defineExtension(extensionDivipolaMunicipalityRule);
const extensionCountryCodeRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionCountryCode'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: valueCodingRule,
  },
};
/** The extension `ExtensionCountryCode`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionCountryCode. */
export const extensionCountryCode: CodeExtension = defineExtension(extensionCountryCodeRule);
const codesColombianOrganizationIdentifierCodes = [
  ['NIT', 'Número de Identificación Tributaria'],
  ['CodigoPrestador', 'Código de habilitación de prestador de servicios de salud'],
  ['EAPB', 'Entidad Administradora de Planes de Beneficios'],
] as const;
/** The codes of `ColombianOrganizationIdentifiers`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianOrganizationIdentifiers. */
export const ColombianOrganizationIdentifiers: CodeList<(typeof codesColombianOrganizationIdentifierCodes)[number][0]> = defineCodeList(
  'ColombianOrganizationIdentifiers',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianOrganizationIdentifiers',
  codesColombianOrganizationIdentifierCodes,
);
const codesColombianProviderClassCodes = [
  ['IPS', 'Institución Prestadora de Servicios de Salud'],
  ['TEP', 'Transporte Especial de Pacientes'],
  ['OTHER', 'Objeto social diferente a la prestación de servicios de salud'],
  ['GFA', 'Gestor Farmacéutico'],
  ['IND', 'Profesional Independiente'],
] as const;
/** The codes of `ColombianProviderClass`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianProviderClass. */
export const ColombianProviderClass: CodeList<(typeof codesColombianProviderClassCodes)[number][0]> = defineCodeList(
  'ColombianProviderClass',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianProviderClass',
  codesColombianProviderClassCodes,
);
const codesColombianLegalNatureTypeCodes = [
  ['PRIV', 'Privada'],
  ['PUB', 'Pública'],
  ['ESE', 'Empresa Social del Estado'],
  ['MIX', 'Mixta'],
] as const;
/** The codes of `ColombianLegalNatureType`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLegalNatureType. */
export const ColombianLegalNatureType: CodeList<(typeof codesColombianLegalNatureTypeCodes)[number][0]> = defineCodeList(
  'ColombianLegalNatureType',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLegalNatureType',
  codesColombianLegalNatureTypeCodes,
);
const codesColombianHealthcareLevelCodes = [
  ['1', 'Nivel I'],
  ['2', 'Nivel II'],
  ['3', 'Nivel III'],
  ['4', 'Nivel IV'],
] as const;
/** The codes of `ColombianHealthcareLevel`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthcareLevel. */
export const ColombianHealthcareLevel: CodeList<(typeof codesColombianHealthcareLevelCodes)[number][0]> = defineCodeList(
  'ColombianHealthcareLevel',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthcareLevel',
  codesColombianHealthcareLevelCodes,
);
const codesDIVIPOLAdepartments = [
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
] as const;
const extensionDivipolaDepartmentRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaDepartment'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: { codes: codesDIVIPOLAdepartments, parts: { system: systemRule, version: ABSENT, code: REQUIRED, userSelected: ABSENT } },
  },
};
/** The extension `ExtensionDivipolaDepartment`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaDepartment. */
export const extensionDivipolaDepartment: GuideExtension<(typeof codesDIVIPOLAdepartments)[number][0]> = defineExtension(extensionDivipolaDepartmentRule);
const codesTipoAlergiaCodigos = [
  ['01', 'Medicamento'],
  ['02', 'Alimento'],
  ['03', 'Sustancia del ambiente'],
  ['04', 'Sustancia que entran en contacto con la piel'],
  ['05', 'Picadura de insectos'],
  ['06', 'Otra'],
] as const;
/** The codes of `TipoAlergia`: https://fhir.minsalud.gov.co/rda/CodeSystem/TipoAlergia. */
export const TipoAlergia: CodeList<(typeof codesTipoAlergiaCodigos)[number][0]> = defineCodeList(
  'TipoAlergia',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/TipoAlergia',
  codesTipoAlergiaCodigos,
);
const codesColombianHealthTechnologyMedicationCodes = [
  ['02', 'Medicamento con registro sanitario'],
  ['03', 'Medicamento vital no disponible'],
  ['04', 'Preparación magistral'],
  ['05', 'Medicamento UNIRS'],
] as const;
const cityRule: ElementRule = { parts: { extension: { list: true, slices: { ExtensionDivipolaMunicipality: { from: extensionDivipolaMunicipalityRule, max: 1 } } } } };
const stateRule: ElementRule = { parts: { extension: { list: true, slices: { ExtensionDivipolaDepartment: { from: extensionDivipolaDepartmentRule, max: 1 } } } } };
const countryRule: ElementRule = { parts: { extension: { list: true, min: 1, slices: { ExtensionCountryCode: { from: extensionCountryCodeRule, min: 1, max: 1 } } } } };
const extensionAddressRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionAddress'),
    'value[x]': { min: 1, types: ['Address'] },
    valueAddress: {
      parts: { use: ABSENT, type: ABSENT, line: ABSENT, _city: cityRule, district: ABSENT, _state: stateRule, postalCode: ABSENT, _country: countryRule, period: ABSENT },
    },
  },
};
/** The extension `ExtensionAddress`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionAddress. */
export const extensionAddress: GuideExtension<Address> = defineExtension(extensionAddressRule);
const extensionTelecomPhoneRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionTelecomPhone'),
    'value[x]': { min: 1, types: ['ContactPoint'] },
    valueContactPoint: { parts: { system: fixed('phone'), value: REQUIRED, rank: ABSENT, period: ABSENT } },
  },
};
/** The extension `ExtensionTelecomPhone`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionTelecomPhone. */
export const extensionTelecomPhone: GuideExtension<ContactPoint> = defineExtension(extensionTelecomPhoneRule);
const codesRIPSFinalidadConsultaVersion2Codigos = [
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
] as const;
/** The codes of `RIPSFinalidadConsultaVersion2`: https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSFinalidadConsultaVersion2. */
export const RIPSFinalidadConsultaVersion2: CodeList<(typeof codesRIPSFinalidadConsultaVersion2Codigos)[number][0]> = defineCodeList(
  'RIPSFinalidadConsultaVersion2',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSFinalidadConsultaVersion2',
  codesRIPSFinalidadConsultaVersion2Codigos,
);
const codesMipresSpecialInstructionCodes = [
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
] as const;
/** The codes of `MipresSpecialInstruction`: https://fhir.minsalud.gov.co/rda/CodeSystem/MipresSpecialInstruction. */
export const MipresSpecialInstruction: CodeList<(typeof codesMipresSpecialInstructionCodes)[number][0]> = defineCodeList(
  'MipresSpecialInstruction',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresSpecialInstruction',
  codesMipresSpecialInstructionCodes,
);
const codesMedicationTimeCodes = [
  ['1', 'Minutos'],
  ['2', 'Horas'],
  ['3', 'Día'],
  ['4', 'Semanas'],
  ['5', 'Mes'],
  ['6', 'Año'],
  ['7', 'Según respuesta al tratamiento'],
] as const;
/** The codes of `MedicationTime`: https://fhir.minsalud.gov.co/rda/CodeSystem/MedicationTime. */
export const MedicationTime: CodeList<(typeof codesMedicationTimeCodes)[number][0]> = defineCodeList(
  'MedicationTime',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/MedicationTime',
  codesMedicationTimeCodes,
);
const codesMipresDoseFormCodes = [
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
] as const;
/** The codes of `MipresDoseForm`: https://fhir.minsalud.gov.co/rda/CodeSystem/MipresDoseForm. */
export const MipresDoseForm: CodeList<(typeof codesMipresDoseFormCodes)[number][0]> = defineCodeList(
  'MipresDoseForm',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresDoseForm',
  codesMipresDoseFormCodes,
);
const extensionMedicationDispenseQuantityRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationDispenseQuantity'),
    'value[x]': { min: 1, types: ['Quantity'] },
    valueQuantity: {
      parts: { value: REQUIRED, comparator: ABSENT, unit: REQUIRED, system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/MipresDispenseUnit'), code: REQUIRED },
    },
  },
};
/** The extension `ExtensionMedicationDispenseQuantity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationDispenseQuantity. */
export const extensionMedicationDispenseQuantity: GuideExtension<Quantity> = defineExtension(extensionMedicationDispenseQuantityRule);
const codesColombianLicenseScopeCodes = [
  ['01', 'Nueva'],
  ['02', 'Prórroga'],
] as const;
/** The codes of `ColombianLicenseScope`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLicenseScope. */
export const ColombianLicenseScope: CodeList<(typeof codesColombianLicenseScopeCodes)[number][0]> = defineCodeList(
  'ColombianLicenseScope',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLicenseScope',
  codesColombianLicenseScopeCodes,
);
const codesColombianRetroactiveReasonCodes = [
  ['1', 'Internación del paciente'],
  ['2', 'Trastorno de Memoria'],
  ['3', 'Evento catastrófico y terrorista'],
] as const;
/** The codes of `ColombianRetroactiveReason`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianRetroactiveReason. */
export const ColombianRetroactiveReason: CodeList<(typeof codesColombianRetroactiveReasonCodes)[number][0]> = defineCodeList(
  'ColombianRetroactiveReason',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianRetroactiveReason',
  codesColombianRetroactiveReasonCodes,
);
const codesColombianMemoryDisorderCodes = [
  ['1', 'Confusión mental'],
  ['2', 'Desorientación en persona tiempo y lugar'],
  ['3', 'Otras alteraciones de la esfera psíquica, orgánica o funcional'],
] as const;
/** The codes of `ColombianMemoryDisorder`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianMemoryDisorder. */
export const ColombianMemoryDisorder: CodeList<(typeof codesColombianMemoryDisorderCodes)[number][0]> = defineCodeList(
  'ColombianMemoryDisorder',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianMemoryDisorder',
  codesColombianMemoryDisorderCodes,
);
const codesFactorRiesgoCodigos = [
  ['01', 'Químicos'],
  ['02', 'Físicos'],
  ['03', 'Biomecánicos'],
  ['04', 'Psicosociales'],
  ['05', 'Biológicos'],
  ['06', 'Otro'],
] as const;
/** The codes of `FactorRiesgo`: https://fhir.minsalud.gov.co/rda/CodeSystem/FactorRiesgo. */
export const FactorRiesgo: CodeList<(typeof codesFactorRiesgoCodigos)[number][0]> = defineCodeList(
  'FactorRiesgo',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/FactorRiesgo',
  codesFactorRiesgoCodigos,
);
const codesColombianHealthTechnologyCodes = [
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
] as const;
/** The codes of `ColombianHealthTechnologyCategory`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory. */
export const ColombianHealthTechnologyCategory: CodeList<(typeof codesColombianHealthTechnologyCodes)[number][0]> = defineCodeList(
  'ColombianHealthTechnologyCategory',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory',
  codesColombianHealthTechnologyCodes,
);
const codesColombianOtherHealthTechnologyCategoryCodes = [
  ['06', 'Dispositivo médico'],
  ['07', 'Componentes sanguíneos'],
  ['08', 'Fluidos orgánicos'],
  ['09', 'Órganos'],
  ['10', 'Tejidos'],
  ['11', 'Células'],
  ['12', 'Producto Soporte Nutricional'],
  ['13', 'Servicio complementario'],
] as const;
const extensionContentSignatureRDARule: ElementRule = {
  parts: {
    extension: {
      list: true,
      slices: {
        Signature: {
          max: 1,
          parts: {
            extension: ABSENT,
            url: fixed('Signature'),
            'value[x]': { min: 1, types: ['Signature'] },
            valueSignature: {
              parts: {
                type: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: { system: fixed('urn:iso-astm:E1762-95:2013'), code: fixed('1.2.840.10065.1.12.1.14'), display: fixed('Source Signature') },
                },
                when: REQUIRED,
                who: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
                targetFormat: fixed('application/pdf'),
              },
            },
          },
        },
        GlobalValidationSuccess: { max: 1, parts: { extension: ABSENT, url: fixed('GlobalValidationSuccess'), 'value[x]': { min: 1, types: ['Boolean'] } } },
        DigitalRecordItemUuid: { max: 1, parts: { extension: ABSENT, url: fixed('DigitalRecordItemUuid'), 'value[x]': { min: 1, types: ['String'] } } },
        RegistrationDate: { max: 1, parts: { extension: ABSENT, url: fixed('RegistrationDate'), 'value[x]': { min: 1, types: ['DateTime'] } } },
        ValidationSuccess: { max: 1, parts: { extension: ABSENT, url: fixed('ValidationSuccess'), 'value[x]': { min: 1, types: ['Boolean'] } } },
        IntegrityValidation: { max: 1, parts: { extension: ABSENT, url: fixed('IntegrityValidation'), 'value[x]': { min: 1, types: ['Boolean'] } } },
        ExpirationDateValidation: { max: 1, parts: { extension: ABSENT, url: fixed('ExpirationDateValidation'), 'value[x]': { min: 1, types: ['Boolean'] } } },
        TrustValidation: { max: 1, parts: { extension: ABSENT, url: fixed('TrustValidation'), 'value[x]': { min: 1, types: ['Boolean'] } } },
        CRLRevocationValidation: { max: 1, parts: { extension: ABSENT, url: fixed('CRLRevocationValidation'), 'value[x]': { min: 1, types: ['Boolean'] } } },
        ResponsePropertiesListName: { max: 1, parts: { extension: ABSENT, url: fixed('ResponsePropertiesListName'), 'value[x]': { min: 1, types: ['String'] } } },
        ResponsePropertiesListValue: { max: 1, parts: { extension: ABSENT, url: fixed('ResponsePropertiesListValue'), 'value[x]': { min: 1, types: ['String'] } } },
        ErrorMessage: { max: 1, parts: { extension: ABSENT, url: fixed('ErrorMessage'), 'value[x]': { min: 1, types: ['String'] } } },
      },
    },
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionContentSignatureRDA'),
    'value[x]': ABSENT,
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
const codesCondicionyDestinoUsuarioEgresoCodigos = [
  ['01', 'PACIENTE CON DESTINO A SU DOMICILIO'],
  ['02', 'PACIENTE MUERTO'],
  ['03', 'PACIENTE DERIVADO A OTRO SERVICIO'],
  ['04', 'REFERIDO A OTRA INSTITUCION'],
  ['05', 'CONTRAREFERIDO A OTRA INSTITUCION'],
  ['06', 'DERIVADO O REFERIDO A HOSPITALIZACION DOMICILIRIA'],
  ['07', 'DERIVADO A SERVICIO SOCIAL'],
  ['08', 'PACIENTE CONTINUA EN EL SERVICIO (CORTE FACTURACION)'],
] as const;
/** The codes of `CondicionyDestinoUsuarioEgreso`: https://fhir.minsalud.gov.co/rda/CodeSystem/CondicionyDestinoUsuarioEgreso. */
export const CondicionyDestinoUsuarioEgreso: CodeList<(typeof codesCondicionyDestinoUsuarioEgresoCodigos)[number][0]> = defineCodeList(
  'CondicionyDestinoUsuarioEgreso',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/CondicionyDestinoUsuarioEgreso',
  codesCondicionyDestinoUsuarioEgresoCodigos,
);
const systemRule2: ElementRule = fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/CondicionyDestinoUsuarioEgreso');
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
            extension: ABSENT,
            url: fixed('DispositionCode'),
            'value[x]': { min: 1, types: ['Coding'] },
            valueCoding: {
              codes: codesCondicionyDestinoUsuarioEgresoCodigos,
              parts: { system: systemRule2, version: ABSENT, code: REQUIRED, display: REQUIRED, userSelected: ABSENT },
            },
          },
        },
        ReferenceOrganization: {
          max: 1,
          parts: {
            extension: ABSENT,
            url: fixed('ReferenceOrganization'),
            'value[x]': { min: 1, types: ['Reference'] },
            valueReference: { targets: ['CareDeliveryOrganizationRDA', 'CareDeliveryLocationRDA'], parts: { identifier: ABSENT, display: ABSENT } },
          },
        },
      },
    },
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDisposition'),
    'value[x]': ABSENT,
  },
};
/** The extension `ExtensionDischargeDisposition`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDisposition. */
export const extensionDischargeDisposition: GuideExtension<{ DispositionCode: (typeof codesCondicionyDestinoUsuarioEgresoCodigos)[number][0]; ReferenceOrganization?: Reference }> =
  defineExtension(extensionDischargeDispositionRule);
const codesColombianTechModalityCodes = [
  ['01', 'Intramural'],
  ['02', 'Extramural unidad móvil'],
  ['03', 'Extramural domiciliaria'],
  ['04', 'Extramural jornada de salud'],
  ['05', 'Extramural (atención pre hospitalaria o transporte asistencial)'],
  ['06', 'Telemedicina interactiva'],
  ['07', 'Telemedicina no interactiva'],
  ['08', 'Telemedicina - Telexperticia'],
  ['09', 'Telemedicina - Telemonitoreo'],
] as const;
/** The codes of `ColombianTechModality`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianTechModality. */
export const ColombianTechModality: CodeList<(typeof codesColombianTechModalityCodes)[number][0]> = defineCodeList(
  'ColombianTechModality',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianTechModality',
  codesColombianTechModalityCodes,
);
const codesGrupoServiciosCodigos = [
  ['01', 'Consulta externa'],
  ['02', 'Apoyo diagnóstico y complementación terapéutica'],
  ['03', 'Internación'],
  ['04', 'Quirúrgico'],
  ['05', 'Atención inmediata'],
] as const;
/** The codes of `GrupoServicios`: https://fhir.minsalud.gov.co/rda/CodeSystem/GrupoServicios. */
export const GrupoServicios: CodeList<(typeof codesGrupoServiciosCodigos)[number][0]> = defineCodeList(
  'GrupoServicios',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/GrupoServicios',
  codesGrupoServiciosCodigos,
);
const codesEntornoAtencionCodigos = [
  ['01', 'Hogar'],
  ['02', 'Comunitario'],
  ['03', 'Escolar'],
  ['04', 'Laboral'],
  ['05', 'Institucional'],
] as const;
/** The codes of `EntornoAtencion`: https://fhir.minsalud.gov.co/rda/CodeSystem/EntornoAtencion. */
export const EntornoAtencion: CodeList<(typeof codesEntornoAtencionCodigos)[number][0]> = defineCodeList(
  'EntornoAtencion',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/EntornoAtencion',
  codesEntornoAtencionCodigos,
);
const codesMipresAmbitosAtencionAmbulatorio = [
  ['11', 'Ambulatorio - priorizado'],
  ['12', 'Ambulatorio - no priorizado'],
] as const;
const codesRIPSCausaExternaVersion2Codigos = [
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
] as const;
/** The codes of `RIPSCausaExternaVersion2`: https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSCausaExternaVersion2. */
export const RIPSCausaExternaVersion2: CodeList<(typeof codesRIPSCausaExternaVersion2Codigos)[number][0]> = defineCodeList(
  'RIPSCausaExternaVersion2',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSCausaExternaVersion2',
  codesRIPSCausaExternaVersion2Codigos,
);
const codesRIPSTipoDiagnosticoPrincipalVersion2Codigos = [
  ['01', 'Impresión Diagnóstica'],
  ['02', 'Confirmado Nuevo'],
  ['03', 'Confirmado Repetido'],
] as const;
/** The codes of `RIPSTipoDiagnosticoPrincipalVersion2`: https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSTipoDiagnosticoPrincipalVersion2. */
export const RIPSTipoDiagnosticoPrincipalVersion2: CodeList<(typeof codesRIPSTipoDiagnosticoPrincipalVersion2Codigos)[number][0]> = defineCodeList(
  'RIPSTipoDiagnosticoPrincipalVersion2',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSTipoDiagnosticoPrincipalVersion2',
  codesRIPSTipoDiagnosticoPrincipalVersion2Codigos,
);
const extensionDiagnosisTypeRule: ElementRule = {
  parts: {
    id: { only: 'SurgicalMethod' },
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDiagnosisType'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesRIPSTipoDiagnosticoPrincipalVersion2Codigos,
      parts: {
        system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSTipoDiagnosticoPrincipalVersion2'),
        version: ABSENT,
        code: REQUIRED,
        display: REQUIRED,
        userSelected: ABSENT,
      },
    },
  },
};
/** The extension `ExtensionDiagnosisType`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDiagnosisType. */
export const extensionDiagnosisType: GuideExtension<(typeof codesRIPSTipoDiagnosticoPrincipalVersion2Codigos)[number][0]> = defineExtension(extensionDiagnosisTypeRule);
const codesColombianDiagnosisRoleCodes = [
  ['8319008', 'diagnóstico primario'],
  ['398192003', 'comorbilidades'],
  ['89100005', 'diagnóstico final (alta)'],
  ['16100001', 'diagnóstico de la causa de muerte'],
  ['52870002', 'diagnóstico de ingreso'],
  ['263718001', 'complicación'],
] as const;
/** The codes of `ColombianDiagnosisRole`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole. */
export const ColombianDiagnosisRole: CodeList<(typeof codesColombianDiagnosisRoleCodes)[number][0]> = defineCodeList(
  'ColombianDiagnosisRole',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
  codesColombianDiagnosisRoleCodes,
);
const codesClaseTriageCodigos = [
  ['01', 'Triage I'],
  ['02', 'Triage II'],
  ['03', 'Triage III'],
  ['04', 'Triage IV'],
  ['05', 'Triage V'],
] as const;
/** The codes of `ClaseTriage`: https://fhir.minsalud.gov.co/rda/CodeSystem/ClaseTriage. */
export const ClaseTriage: CodeList<(typeof codesClaseTriageCodigos)[number][0]> = defineCodeList(
  'ClaseTriage',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ClaseTriage',
  codesClaseTriageCodigos,
);
const extensionMedicationQuantityRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationQuantity'),
    'value[x]': { min: 1, types: ['Quantity'] },
    valueQuantity: { parts: { value: REQUIRED, comparator: ABSENT, unit: REQUIRED, system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/UMM'), code: REQUIRED } },
  },
};
/** The extension `ExtensionMedicationQuantity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationQuantity. */
export const extensionMedicationQuantity: GuideExtension<Quantity> = defineExtension(extensionMedicationQuantityRule);
const extensionDoseQuantityRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDoseQuantity'),
    'value[x]': { min: 1, types: ['Quantity'] },
    valueQuantity: {
      parts: { value: REQUIRED, comparator: ABSENT, unit: REQUIRED, system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/FormaFarmaceutica'), code: REQUIRED },
    },
  },
};
/** The extension `ExtensionDoseQuantity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDoseQuantity. */
export const extensionDoseQuantity: GuideExtension<Quantity> = defineExtension(extensionDoseQuantityRule);
const codesColombianSurgicalMethodCodes = [
  ['1', 'Único o unilateral'],
  ['2', 'Múltiple o bilateral, misma vía, diferente especialidad'],
  ['3', 'Múltiple o bilateral, misma vía, igual especialidad'],
  ['4', 'Múltiple o bilateral, diferente vía, diferente especialidad'],
  ['5', 'Múltiple o bilateral, diferente vía, igual especialidad'],
] as const;
/** The codes of `ColombianSurgicalMethod`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianSurgicalMethod. */
export const ColombianSurgicalMethod: CodeList<(typeof codesColombianSurgicalMethodCodes)[number][0]> = defineCodeList(
  'ColombianSurgicalMethod',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianSurgicalMethod',
  codesColombianSurgicalMethodCodes,
);
const extensionSurgicalMethodRule: ElementRule = {
  parts: {
    id: { only: 'SurgicalMethod' },
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionSurgicalMethod'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianSurgicalMethodCodes,
      parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianSurgicalMethod'), version: ABSENT, code: REQUIRED, display: REQUIRED, userSelected: ABSENT },
    },
  },
};
/** The extension `ExtensionSurgicalMethod`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionSurgicalMethod. */
export const extensionSurgicalMethod: GuideExtension<(typeof codesColombianSurgicalMethodCodes)[number][0]> = defineExtension(extensionSurgicalMethodRule);
const codesColombianHealthTechnologyCategoryCodes = [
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
] as const;
const codesMipresAmbitosAtencionUrgencias = [['30', 'Urgencias']] as const;
const codesColombianDischargeDeceasedStatusCodes = [
  ['1', 'Vivo (a)'],
  ['2', 'Muerto (a)'],
] as const;
/** The codes of `ColombianDischargeDeceasedStatus`: https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDischargeDeceasedStatus. */
export const ColombianDischargeDeceasedStatus: CodeList<(typeof codesColombianDischargeDeceasedStatusCodes)[number][0]> = defineCodeList(
  'ColombianDischargeDeceasedStatus',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDischargeDeceasedStatus',
  codesColombianDischargeDeceasedStatusCodes,
);
const extensionDischargeDeceasedStatusRule: ElementRule = {
  parts: {
    extension: ABSENT,
    url: fixed('https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDeceasedStatus'),
    'value[x]': { min: 1, types: ['Coding'] },
    valueCoding: {
      codes: codesColombianDischargeDeceasedStatusCodes,
      parts: {
        system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDischargeDeceasedStatus'),
        version: ABSENT,
        code: REQUIRED,
        display: REQUIRED,
        userSelected: ABSENT,
      },
    },
  },
};
/** The extension `ExtensionDischargeDeceasedStatus`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDeceasedStatus. */
export const extensionDischargeDeceasedStatus: GuideExtension<(typeof codesColombianDischargeDeceasedStatusCodes)[number][0]> =
  defineExtension(extensionDischargeDeceasedStatusRule);
const codesViaIngresoCodigos = [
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
] as const;
/** The codes of `ViaIngreso`: https://fhir.minsalud.gov.co/rda/CodeSystem/ViaIngreso. */
export const ViaIngreso: CodeList<(typeof codesViaIngresoCodigos)[number][0]> = defineCodeList(
  'ViaIngreso',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ViaIngreso',
  codesViaIngresoCodigos,
);
const codesMipresAmbitosAtencionHospitalario = [
  ['21', 'Hospitalario - domiciliario'],
  ['22', 'Hospitalario - internación'],
] as const;
const codesDocumentTypeCodesRDA = [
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
] as const;
const codesParentescoAntecedenteCodigos = [
  ['01', 'Padres'],
  ['02', 'Hermanos'],
  ['03', 'Tíos'],
  ['04', 'Abuelos'],
] as const;
/** The codes of `ParentescoAntecedente`: https://fhir.minsalud.gov.co/rda/CodeSystem/ParentescoAntecedente. */
export const ParentescoAntecedente: CodeList<(typeof codesParentescoAntecedenteCodigos)[number][0]> = defineCodeList(
  'ParentescoAntecedente',
  'https://fhir.minsalud.gov.co/rda/CodeSystem/ParentescoAntecedente',
  codesParentescoAntecedenteCodigos,
);
const subjectRule: ElementRule = { min: 1, targets: ['PatientRDA'], parts: { reference: REQUIRED } };
const authorRule: ElementRule = { list: true, min: 1, max: 1, targets: ['CareDeliveryOrganizationRDA', 'PractitionerRDA'] };
const attesterRule: ElementRule = { list: true, max: 1, parts: { mode: fixed('legal'), party: { targets: ['CareDeliveryOrganizationRDA', 'PractitionerRDA'] } } };
const relatesToRule: ElementRule = {
  list: true,
  max: 1,
  parts: { code: fixed('appends'), 'target[x]': { min: 1, types: ['Reference'] }, targetReference: { targets: ['CompositionPatientStatementRDA'] } },
};
const authorRule2: ElementRule = { list: true, targets: ['Practitioner', 'PractitionerRole', 'Device', 'Patient', 'RelatedPerson', 'Organization'] };
const codeRule: ElementRule = fixed({ coding: [{ system: 'http://loinc.org', code: '48768-6', display: 'Payment sources Document' }] });
const emptyReasonRule: ElementRule = {
  parts: { coding: { list: true, parts: { system: fixed('http://terminology.hl7.org/CodeSystem/list-empty-reason'), code: fixed('nilknown'), display: fixed('Nil Known') } } },
};
const sectionHistoryOfOccupationRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: { only: 'Otros datos demográficos' },
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '74208-0', display: 'Demographic information + History of occupation Document' }] }),
    entry: { list: true, max: 1, targets: ['PatientOccupationAtEncounterRDA'] },
    emptyReason: emptyReasonRule,
  },
};
const titleRule: ElementRule = fixed('Datos incapacidad (SIPE – Sistema de Incapacidades y Prestaciones Economicas)');
const sectionAttendanceAllowanceRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: titleRule,
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '105583-9', display: 'Worker Sick leave form' }] }),
    entry: { list: true, max: 1, targets: ['AttendanceAllowanceRDA'] },
    emptyReason: emptyReasonRule,
  },
};
const codeRule2: ElementRule = fixed({ coding: [{ system: 'http://loinc.org', code: '10160-0', display: 'History of Medication use Narrative' }] });
const titleRule2: ElementRule = fixed('Historial de alergias, intolerancias y reacciones adversas');
const codeRule3: ElementRule = fixed({ coding: [{ system: 'http://loinc.org', code: '48765-2', display: 'Allergies and adverse reactions Document' }] });
const sectionAllergiesRule: ElementRule = {
  min: 1,
  max: 1,
  parts: { author: authorRule2, title: titleRule2, code: codeRule3, entry: { list: true, targets: ['AllergyIntoleranceRDA'] }, emptyReason: emptyReasonRule },
};
const codeRule4: ElementRule = fixed({ coding: [{ system: 'http://loinc.org', code: '11450-4', display: 'Problem list - Reported' }] });
const sectionProblemsRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: fixed('Historial de diagnósticos de problemas de salud'),
    code: codeRule4,
    entry: { list: true, min: 1, targets: ['ConditionRDA'] },
    emptyReason: emptyReasonRule,
  },
};
const sectionRiskFactorsRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: fixed('Factores de riesgo'),
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '75492-9', display: 'Risk assessment and screening note' }] }),
    entry: { list: true, targets: ['RiskFactorRDA'] },
    emptyReason: emptyReasonRule,
  },
};
const sectionServiceRequestsRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: fixed('Órdenes, prescripciones o solicitudes de servicio'),
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '61146-1', display: 'Orders for services Document' }] }),
    entry: { list: true, slices: { serviceRequest: { targets: ['ServiceRequestRDA'] }, OtherTechnologyServiceRequest: { targets: ['OtherTechnologyServiceRequestRDA'] } } },
    emptyReason: emptyReasonRule,
  },
};
const sectionClarificationNotesRule: ElementRule = {
  max: 1,
  parts: {
    author: authorRule2,
    title: fixed('Notas aclaratorias'),
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '34109-9', display: 'Note' }] }),
    entry: { list: true, min: 1, targets: ['ObservationClarificationNoteRDA'] },
  },
};
const codeRule5: ElementRule = fixed({ coding: [{ system: 'http://loinc.org', code: '55107-7', display: 'Addendum Document' }] });
const sectionAddendumDocumentsRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: fixed('Documentos de soporte'),
    code: codeRule5,
    entry: { list: true, min: 1, max: 1, targets: ['DocumentReferenceEPIRDA'] },
    emptyReason: ABSENT,
  },
};
/** `Composition` as `CompositionAmbulatoryRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionAmbulatoryRDA. */
export type CompositionAmbulatoryRDA = Composition;
export const CompositionAmbulatoryRDA: FhirSchema<CompositionAmbulatoryRDA> = defineProfile(Composition, {
  name: 'CompositionAmbulatoryRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionAmbulatoryRDA',
  renames,
  parts: {
    text: ABSENT,
    status: { min: 1, modifies: true },
    type: { min: 1, parts: { coding: { list: true, parts: { system: fixed('http://loinc.org'), code: fixed('51845-6'), display: { only: 'Outpatient Consult note' } } } } },
    subject: subjectRule,
    encounter: { min: 1, targets: ['EncounterAmbulatoryRDA'], parts: { reference: REQUIRED } },
    date: REQUIRED,
    author: authorRule,
    title: REQUIRED,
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
            title: fixed('Entidad(es) responsable(s) por el plan de beneficios en salud (consulta)'),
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
            title: fixed('Historial de medicamentos'),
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
const InternationalCodeRule: ElementRule = {
  min: 1,
  max: 1,
  parts: { system: fixed('http://terminology.hl7.org/CodeSystem/v2-0203'), code: fixed('PN'), display: fixed('Person number') },
};
const ColombianCodeRule: ElementRule = {
  min: 1,
  max: 1,
  codes: codesColombianPersonIdentifierCodes,
  parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianPersonIdentifier'), code: REQUIRED, display: REQUIRED },
};
const systemRule3: ElementRule = { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/RNEC' };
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
            id: fixed('NationalPersonIdentifier-0'),
            use: fixed('official'),
            type: {
              min: 1,
              parts: { coding: { list: true, min: 2, max: 2, closed: true, slices: { InternationalCode: InternationalCodeRule, ColombianCode: ColombianCodeRule } } },
            },
            system: systemRule3,
            value: REQUIRED,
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
            use: fixed('official'),
            family: REQUIRED,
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
          parts: { extension: ABSENT, use: fixed('usual'), text: REQUIRED, family: ABSENT, given: ABSENT, prefix: ABSENT, suffix: ABSENT, period: ABSENT },
        },
      },
    },
    telecom: ABSENT,
    _gender: { parts: { extension: { list: true, min: 1, slices: { ExtensionBiologicalGender: { from: extensionBiologicalGenderRule, min: 1, max: 1 } } } } },
    birthDate: REQUIRED,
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
            id: fixed('HomeAddress-0'),
            extension: { list: true, min: 1, slices: { ExtensionResidenceZone: { from: extensionResidenceZoneRule, min: 1, max: 1 } } },
            use: fixed('home'),
            type: fixed('physical'),
            text: ABSENT,
            line: ABSENT,
            city: REQUIRED,
            _city: cityRule,
            district: ABSENT,
            state: ABSENT,
            postalCode: ABSENT,
            country: REQUIRED,
            _country: countryRule,
          },
        },
      },
    },
    maritalStatus: ABSENT,
    'multipleBirth[x]': ABSENT,
    photo: ABSENT,
    contact: ABSENT,
    communication: ABSENT,
    generalPractitioner: ABSENT,
    managingOrganization: { targets: ['HealthBenefitPlanAdminOrganizationRDA'] },
    link: { list: true, modifies: true, parts: { other: { min: 1, targets: ['PatientRDA'] }, type: REQUIRED } },
  },
});
const systemRule4: ElementRule = fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianOrganizationIdentifiers');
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
            id: fixed('TaxIdentifier-0'),
            use: fixed('official'),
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
                      parts: { system: fixed('http://terminology.hl7.org/CodeSystem/v2-0203'), code: fixed('TAX'), display: fixed('Tax ID number') },
                    },
                    ColombianCode: {
                      min: 1,
                      max: 1,
                      codes: codesColombianOrganizationIdentifierCodes,
                      parts: { system: systemRule4, code: fixed('NIT'), display: fixed('Número de Identificación Tributaria') },
                    },
                  },
                },
              },
            },
            system: { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/DIAN' },
            value: REQUIRED,
            period: { parts: { start: REQUIRED } },
            assigner: { parts: { display: { only: 'DIAN' } } },
          },
        },
        HealthcareProviderIdentifier: {
          min: 1,
          max: 1,
          parts: {
            id: fixed('HealthcareProviderIdentifier-0'),
            use: fixed('official'),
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
                      parts: { system: fixed('http://terminology.hl7.org/CodeSystem/v2-0203'), code: fixed('PRN'), display: fixed('Provider number') },
                    },
                    ColombianCode: {
                      min: 1,
                      max: 1,
                      codes: codesColombianOrganizationIdentifierCodes,
                      parts: { system: systemRule4, code: fixed('CodigoPrestador'), display: fixed('Código de habilitación de prestador de servicios de salud') },
                    },
                  },
                },
              },
            },
            system: { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/REPS' },
            value: REQUIRED,
            period: { parts: { start: REQUIRED } },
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
              parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianProviderClass'), code: REQUIRED, display: REQUIRED },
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
              parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLegalNatureType'), code: REQUIRED, display: REQUIRED },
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
              parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthcareLevel'), code: REQUIRED, display: REQUIRED },
            },
          },
        },
        TerritorialJurisdiction: { max: 1 },
      },
    },
    name: REQUIRED,
    telecom: {
      list: true,
      slices: {
        TelecomPhone: { parts: { id: fixed('TelecomPhone-0'), system: fixed('phone'), value: REQUIRED } },
        TelecomMobile: { parts: { id: fixed('TelecomMobile-0'), system: fixed('phone'), value: REQUIRED, use: fixed('mobile') } },
        TelecomEmail: { parts: { id: fixed('TelecomEmail-0'), system: fixed('email'), value: REQUIRED } },
        TelecomURL: { parts: { id: fixed('TelecomURL-0'), system: fixed('url'), value: REQUIRED } },
      },
    },
    address: {
      list: true,
      min: 1,
      parts: { use: fixed('work'), type: fixed('physical'), text: REQUIRED, city: REQUIRED, _city: cityRule, state: REQUIRED, _state: stateRule, country: fixed('CO') },
    },
  },
});
const codeRule6: ElementRule = {
  min: 1,
  parts: { coding: { list: true, min: 1, max: 1, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/RETHUSqualification'), code: REQUIRED, display: REQUIRED } } },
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
            id: fixed('NationalPersonIdentifier-0'),
            use: fixed('official'),
            type: { min: 1, parts: { coding: { list: true, min: 2, max: 2, slices: { InternationalCode: InternationalCodeRule, ColombianCode: ColombianCodeRule } } } },
            system: systemRule3,
            value: REQUIRED,
            period: ABSENT,
            assigner: ABSENT,
          },
        },
      },
    },
    active: REQUIRED,
    name: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        use: fixed('official'),
        family: REQUIRED,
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
        prefix: ABSENT,
        suffix: ABSENT,
      },
    },
    telecom: ABSENT,
    address: {
      list: true,
      max: 1,
      parts: { use: fixed('work'), type: fixed('physical'), city: REQUIRED, _city: cityRule, state: REQUIRED, _state: stateRule, country: fixed('CO') },
    },
    qualification: {
      list: true,
      min: 1,
      parts: { code: REQUIRED },
      slices: {
        Rethus: {
          parts: {
            code: codeRule6,
            identifier: {
              list: true,
              min: 1,
              parts: {
                use: fixed('official'),
                type: {
                  min: 1,
                  parts: { coding: { list: true, parts: { system: fixed('http://terminology.hl7.org/CodeSystem/v2-0203'), code: fixed('LN'), display: fixed('License number') } } },
                },
                system: fixed('https://fhir.minsalud.gov.co/rda/NamingSystem/RETHUS'),
                value: REQUIRED,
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
                use: fixed('official'),
                type: {
                  min: 1,
                  parts: {
                    coding: {
                      list: true,
                      parts: { system: fixed('http://terminology.hl7.org/CodeSystem/v2-0203'), code: fixed('TRL'), display: fixed('Training License Number') },
                    },
                  },
                },
                system: fixed('https://fhir.minsalud.gov.co/rda/NamingSystem/SSO'),
                value: REQUIRED,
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
            use: fixed('official'),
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
                      parts: { system: fixed('http://terminology.hl7.org/CodeSystem/v2-0203'), code: fixed('NIIP'), display: fixed('National Insurance Payor Identifier') },
                    },
                    ColombianCode: {
                      min: 1,
                      max: 1,
                      codes: codesColombianOrganizationIdentifierCodes,
                      parts: { system: systemRule4, code: fixed('EAPB'), display: fixed('Entidad Administradora de Planes de Beneficios') },
                    },
                  },
                },
              },
            },
            system: fixed('https://fhir.minsalud.gov.co/rda/NamingSystem/EAPB'),
            value: REQUIRED,
          },
        },
      },
    },
    active: { min: 1, modifies: true },
    name: REQUIRED,
  },
});
const clinicalStatusRule: ElementRule = {
  modifies: true,
  parts: { coding: { list: true, parts: { system: fixed('http://terminology.hl7.org/CodeSystem/condition-clinical'), code: fixed('active'), display: fixed('Active') } } },
};
const systemRule5: ElementRule = { only: 'http://terminology.hl7.org/CodeSystem/condition-ver-status' };
const ICD11Rule: ElementRule = { max: 1, parts: { system: fixed('http://hl7.org/fhir/sid/icd-11'), code: REQUIRED, display: REQUIRED } };
/** `Condition` as `ConditionRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionRDA. */
export type ConditionRDA = Condition;
export const ConditionRDA: FhirSchema<ConditionRDA> = defineProfile(Condition, {
  name: 'ConditionRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionRDA',
  renames,
  parts: {
    clinicalStatus: clinicalStatusRule,
    verificationStatus: { modifies: true, parts: { coding: { list: true, parts: { system: systemRule5, code: fixed('confirmed'), display: fixed('Confirmed') } } } },
    severity: ABSENT,
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          closed: true,
          slices: {
            ICD10: { min: 1, max: 1, parts: { system: fixed('http://hl7.org/fhir/sid/icd-10'), code: REQUIRED, display: REQUIRED } },
            ICD11: ICD11Rule,
            EHuerfana: { max: 1, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/MipresOrphanDiseases'), code: REQUIRED, display: REQUIRED } },
          },
        },
      },
    },
    bodySite: ABSENT,
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: ABSENT,
    'onset[x]': ABSENT,
    'abatement[x]': ABSENT,
    recordedDate: ABSENT,
    recorder: ABSENT,
    asserter: ABSENT,
    note: ABSENT,
  },
});
const clinicalStatusRule2: ElementRule = {
  modifies: true,
  parts: { coding: { list: true, parts: { system: { only: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical' }, code: REQUIRED } } },
};
const systemRule6: ElementRule = { only: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-verification' };
const codeRule7: ElementRule = {
  min: 1,
  codes: codesTipoAlergiaCodigos,
  parts: { coding: { list: true, max: 1, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/TipoAlergia'), code: REQUIRED, display: REQUIRED } }, text: REQUIRED },
};
const encounterRule: ElementRule = { targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'] };
/** `AllergyIntolerance` as `AllergyIntoleranceRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceRDA. */
export type AllergyIntoleranceRDA = AllergyIntolerance;
export const AllergyIntoleranceRDA: FhirSchema<AllergyIntoleranceRDA> = defineProfile(AllergyIntolerance, {
  name: 'AllergyIntoleranceRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceRDA',
  renames,
  parts: {
    identifier: ABSENT,
    clinicalStatus: clinicalStatusRule2,
    verificationStatus: { modifies: true, parts: { coding: { list: true, parts: { system: systemRule6, code: fixed('confirmed'), display: fixed('Confirmed') } } } },
    type: ABSENT,
    category: ABSENT,
    criticality: ABSENT,
    code: codeRule7,
    patient: { min: 1, targets: ['PatientRDA'] },
    encounter: encounterRule,
    recordedDate: ABSENT,
    recorder: ABSENT,
    asserter: ABSENT,
    lastOccurrence: ABSENT,
    note: ABSENT,
    reaction: ABSENT,
  },
});
const systemRule7: ElementRule = fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory');
const codingRule: ElementRule = {
  list: true,
  closed: true,
  slices: { R866: { max: 1, codes: codesColombianHealthTechnologyMedicationCodes, parts: { system: systemRule7, code: REQUIRED, display: REQUIRED } } },
};
const categoryRule: ElementRule = { list: true, min: 1, max: 1, parts: { coding: codingRule } };
const systemRule8: ElementRule = fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/MipresINN');
const reasonCodeRule: ElementRule = {
  list: true,
  min: 1,
  max: 1,
  codes: codesRIPSFinalidadConsultaVersion2Codigos,
  parts: { coding: { list: true, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSFinalidadConsultaVersion2'), code: REQUIRED, display: REQUIRED } } },
};
const systemRule9: ElementRule = fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/MedicationTime');
const codeRule8: ElementRule = { min: 1, parts: { coding: { list: true, codes: codesMedicationTimeCodes, parts: { system: systemRule9, code: REQUIRED, display: REQUIRED } } } };
const routeRule: ElementRule = {
  min: 1,
  parts: { coding: { list: true, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/VAD'), code: REQUIRED, display: REQUIRED } } },
};
/** `MedicationRequest` as `MedicationRequestRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationRequestRDA. */
export type MedicationRequestRDA = MedicationRequest;
export const MedicationRequestRDA: FhirSchema<MedicationRequestRDA> = defineProfile(MedicationRequest, {
  name: 'MedicationRequestRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationRequestRDA',
  renames,
  parts: {
    contained: ABSENT,
    identifier: {
      list: true,
      max: 2,
      slices: {
        PrescriptionNumber: { max: 1, parts: { id: fixed('PrescriptionNumber'), system: REQUIRED, value: REQUIRED } },
        MipresID: { max: 1, parts: { id: fixed('MipresID'), system: fixed('https://fhir.minsalud.gov.co/rda/NamingSystem/MIPRES'), value: REQUIRED } },
      },
    },
    status: { min: 1, only: 'active', modifies: true },
    intent: { min: 1, only: 'order', modifies: true },
    category: categoryRule,
    priority: ABSENT,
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
            DCI: { parts: { system: systemRule8, code: REQUIRED } },
            IUMPrimerNivel: { max: 1, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/IUMPrimerNivel'), code: REQUIRED } },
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
    supportingInformation: ABSENT,
    authoredOn: REQUIRED,
    requester: {
      targets: ['PractitionerRDA'],
      parts: {
        extension: {
          list: true,
          slices: { ExtensionPrescriberAddress: { from: extensionAddressRule, max: 1 }, ExtensionPrescriberPhone: { from: extensionTelecomPhoneRule, max: 1 } },
        },
      },
    },
    performer: ABSENT,
    performerType: ABSENT,
    recorder: ABSENT,
    reasonCode: reasonCodeRule,
    reasonReference: { list: true, targets: ['ConditionRDA'] },
    instantiatesCanonical: ABSENT,
    instantiatesUri: ABSENT,
    basedOn: ABSENT,
    groupIdentifier: { parts: { system: REQUIRED, value: REQUIRED } },
    courseOfTherapyType: ABSENT,
    insurance: ABSENT,
    dosageInstruction: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        sequence: ABSENT,
        additionalInstruction: {
          list: true,
          max: 1,
          parts: {
            coding: {
              list: true,
              codes: codesMipresSpecialInstructionCodes,
              parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/MipresSpecialInstruction'), code: REQUIRED, display: REQUIRED },
            },
          },
        },
        timing: {
          min: 1,
          parts: { event: ABSENT, repeat: { min: 1, parts: { duration: REQUIRED, durationMax: ABSENT, durationUnit: REQUIRED, frequencyMax: ABSENT } }, code: codeRule8 },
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
                doseQuantity: { parts: { value: REQUIRED, comparator: ABSENT, system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/UMM'), code: REQUIRED } },
                'rate[x]': { min: 1, types: ['Quantity'] },
                rateQuantity: { parts: { value: REQUIRED, comparator: ABSENT, system: systemRule9, code: { min: 1, codes: codesMedicationTimeCodes } } },
              },
            },
            MipresDoseForm: {
              max: 1,
              parts: {
                'dose[x]': { min: 1, types: ['Quantity'] },
                doseQuantity: {
                  parts: {
                    value: REQUIRED,
                    comparator: ABSENT,
                    system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/MipresDoseForm'),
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
    substitution: { parts: { 'allowed[x]': REQUIRED } },
  },
});
const codingRule2: ElementRule = { list: true, min: 1, max: 1, parts: { system: fixed('http://snomed.info/sct'), code: fixed('410670007'), display: fixed('tiempo') } };
const valueQuantityRule: ElementRule = { min: 1, parts: { value: REQUIRED, unit: fixed('días'), system: fixed('http://unitsofmeasure.org'), code: fixed('d') } };
/** `Observation` as `AttendanceAllowanceRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/AttendanceAllowanceRDA. */
export type AttendanceAllowanceRDA = Observation;
export const AttendanceAllowanceRDA: FhirSchema<AttendanceAllowanceRDA> = defineProfile(Observation, {
  name: 'AttendanceAllowanceRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/AttendanceAllowanceRDA',
  renames,
  parts: {
    extension: ABSENT,
    modifierExtension: { max: 0, modifies: true },
    identifier: ABSENT,
    basedOn: ABSENT,
    partOf: ABSENT,
    status: { min: 1, only: 'final', modifies: true },
    category: ABSENT,
    code: {
      min: 1,
      parts: {
        coding: { list: true, min: 1, max: 1, parts: { system: fixed('http://snomed.info/sct'), code: fixed('160983005'), display: fixed('permiso de concurrencia') } },
        text: titleRule,
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: ABSENT,
    encounter: encounterRule,
    'effective[x]': ABSENT,
    issued: ABSENT,
    performer: ABSENT,
    'value[x]': ABSENT,
    dataAbsentReason: ABSENT,
    interpretation: ABSENT,
    note: ABSENT,
    bodySite: ABSENT,
    method: ABSENT,
    specimen: ABSENT,
    device: ABSENT,
    referenceRange: ABSENT,
    hasMember: ABSENT,
    derivedFrom: ABSENT,
    component: {
      list: true,
      min: 2,
      max: 8,
      closed: true,
      parts: { extension: ABSENT, modifierExtension: ABSENT, code: REQUIRED, dataAbsentReason: ABSENT, interpretation: ABSENT, referenceRange: ABSENT },
      slices: {
        LicenseScope: {
          min: 1,
          max: 1,
          parts: {
            extension: ABSENT,
            modifierExtension: ABSENT,
            code: {
              min: 1,
              parts: {
                coding: { list: true, min: 1, max: 1, parts: { system: fixed('http://snomed.info/sct'), code: fixed('255590007'), display: fixed('alcance') } },
                text: fixed('Incapacidad - Alcance de la incapacidad'),
              },
            },
            dataAbsentReason: ABSENT,
            interpretation: ABSENT,
            referenceRange: ABSENT,
            id: fixed('LicenseScope'),
            'value[x]': { min: 1, types: ['CodeableConcept'] },
            valueCodeableConcept: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  codes: codesColombianLicenseScopeCodes,
                  parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLicenseScope'), code: REQUIRED, display: REQUIRED },
                },
              },
            },
          },
        },
        LicenseTime: {
          max: 1,
          parts: {
            extension: ABSENT,
            modifierExtension: ABSENT,
            code: { min: 1, parts: { coding: codingRule2, text: fixed('Días de incapacidad') } },
            dataAbsentReason: ABSENT,
            interpretation: ABSENT,
            referenceRange: ABSENT,
            id: fixed('LicenseTime'),
            'value[x]': { min: 1, types: ['Quantity'] },
            valueQuantity: valueQuantityRule,
          },
        },
        LicensePeriod: {
          max: 1,
          parts: {
            extension: ABSENT,
            modifierExtension: ABSENT,
            code: {
              min: 1,
              parts: {
                coding: { list: true, min: 1, max: 1, parts: { system: fixed('http://snomed.info/sct'), code: fixed('259037005'), display: fixed('por período') } },
                text: fixed('Período de incapacidad'),
              },
            },
            dataAbsentReason: ABSENT,
            interpretation: ABSENT,
            referenceRange: ABSENT,
            id: fixed('LicensePeriod'),
            'value[x]': { min: 1, types: ['Period'] },
            valuePeriod: { min: 1, parts: { start: REQUIRED, end: REQUIRED } },
          },
        },
        Prospective: {
          max: 1,
          parts: {
            extension: ABSENT,
            modifierExtension: ABSENT,
            code: {
              min: 1,
              parts: {
                coding: { list: true, min: 1, max: 1, parts: { system: fixed('http://snomed.info/sct'), code: fixed('255234002'), display: fixed('después') } },
                text: fixed('Incapacidad - Prospectiva'),
              },
            },
            dataAbsentReason: ABSENT,
            interpretation: ABSENT,
            referenceRange: ABSENT,
            id: fixed('Prospective'),
            'value[x]': { min: 1, types: ['Boolean'] },
            valueBoolean: REQUIRED,
          },
        },
        Retroactive: {
          max: 1,
          parts: {
            extension: ABSENT,
            modifierExtension: ABSENT,
            code: {
              min: 1,
              parts: {
                coding: { list: true, min: 1, max: 1, parts: { system: fixed('http://snomed.info/sct'), code: fixed('288556008'), display: fixed('antes') } },
                text: fixed('Incapacidad - Retroactiva'),
              },
            },
            dataAbsentReason: ABSENT,
            interpretation: ABSENT,
            referenceRange: ABSENT,
            id: fixed('Retroactive'),
            'value[x]': { min: 1, types: ['Boolean'] },
            valueBoolean: REQUIRED,
          },
        },
        RetroactiveReason: {
          max: 1,
          parts: {
            extension: ABSENT,
            modifierExtension: ABSENT,
            code: {
              min: 1,
              parts: {
                coding: { list: true, min: 1, max: 1, parts: { system: fixed('http://snomed.info/sct'), code: fixed('410666004'), display: fixed('motivo de') } },
                text: fixed('Incapacidad - Motivo de la retroactividad'),
              },
            },
            dataAbsentReason: ABSENT,
            interpretation: ABSENT,
            referenceRange: ABSENT,
            id: fixed('RetroactiveReason'),
            'value[x]': { min: 1, types: ['CodeableConcept'] },
            valueCodeableConcept: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  codes: codesColombianRetroactiveReasonCodes,
                  parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianRetroactiveReason'), code: REQUIRED, display: REQUIRED },
                },
              },
            },
          },
        },
        MemoryDisorder: {
          max: 1,
          parts: {
            extension: ABSENT,
            modifierExtension: ABSENT,
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: { system: fixed('http://snomed.info/sct'), code: fixed('106136008'), display: fixed('hallazgo en el área de la memoria') },
                },
                text: fixed('Incapacidad - Motivo de la retroactividad - hallazgo en el área de la memoria'),
              },
            },
            dataAbsentReason: ABSENT,
            interpretation: ABSENT,
            referenceRange: ABSENT,
            id: fixed('MemoryDisorder'),
            'value[x]': { min: 1, types: ['CodeableConcept'] },
            valueCodeableConcept: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  codes: codesColombianMemoryDisorderCodes,
                  parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianMemoryDisorder'), code: REQUIRED, display: REQUIRED },
                },
              },
            },
          },
        },
        MaternityLicenseTime: {
          max: 1,
          parts: {
            extension: ABSENT,
            modifierExtension: ABSENT,
            code: { min: 1, parts: { coding: codingRule2, text: fixed('Días de licencia de maternidad') } },
            dataAbsentReason: ABSENT,
            interpretation: ABSENT,
            referenceRange: ABSENT,
            id: fixed('MaternityLicenseTime'),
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
    extension: ABSENT,
    modifierExtension: { max: 0, modifies: true },
    identifier: ABSENT,
    basedOn: ABSENT,
    partOf: ABSENT,
    status: { min: 1, only: 'final', modifies: true },
    category: ABSENT,
    code: {
      min: 1,
      parts: {
        coding: { list: true, min: 1, max: 1, parts: { system: fixed('http://snomed.info/sct'), code: fixed('184104002'), display: fixed('ocupación del paciente') } },
        text: fixed('Ocupación del paciente en el momento de la atención'),
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: ABSENT,
    encounter: encounterRule,
    'effective[x]': ABSENT,
    issued: ABSENT,
    performer: ABSENT,
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: {
      parts: {
        coding: { list: true, min: 1, max: 1, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/CIUO88AC'), code: REQUIRED, display: REQUIRED } },
        text: ABSENT,
      },
    },
    dataAbsentReason: ABSENT,
    interpretation: ABSENT,
    note: ABSENT,
    bodySite: ABSENT,
    method: ABSENT,
    specimen: ABSENT,
    device: ABSENT,
    referenceRange: ABSENT,
    hasMember: ABSENT,
    derivedFrom: ABSENT,
    component: ABSENT,
  },
});
/** `RiskAssessment` as `RiskFactorRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/RiskFactorRDA. */
export type RiskFactorRDA = RiskAssessment;
export const RiskFactorRDA: FhirSchema<RiskFactorRDA> = defineProfile(RiskAssessment, {
  name: 'RiskFactorRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/RiskFactorRDA',
  renames,
  parts: {
    identifier: ABSENT,
    basedOn: ABSENT,
    parent: ABSENT,
    status: fixed('registered'),
    method: ABSENT,
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          codes: codesFactorRiesgoCodigos,
          parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/FactorRiesgo'), code: REQUIRED, display: REQUIRED },
        },
        text: REQUIRED,
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: { min: 1, targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'] },
    'occurrence[x]': ABSENT,
    condition: ABSENT,
    performer: ABSENT,
    reasonCode: ABSENT,
    reasonReference: ABSENT,
    basis: ABSENT,
    prediction: ABSENT,
    mitigation: ABSENT,
    note: ABSENT,
  },
});
const codeRule9: ElementRule = {
  min: 1,
  parts: { coding: { list: true, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/CUPS'), code: REQUIRED, display: REQUIRED } } },
};
/** `ServiceRequest` as `ServiceRequestRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ServiceRequestRDA. */
export type ServiceRequestRDA = ServiceRequest;
export const ServiceRequestRDA: FhirSchema<ServiceRequestRDA> = defineProfile(ServiceRequest, {
  name: 'ServiceRequestRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ServiceRequestRDA',
  renames,
  parts: {
    identifier: ABSENT,
    instantiatesCanonical: ABSENT,
    instantiatesUri: ABSENT,
    basedOn: ABSENT,
    replaces: ABSENT,
    requisition: ABSENT,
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
          slices: { R866: { max: 1, codes: codesColombianHealthTechnologyCodes, parts: { system: systemRule7, code: fixed('01'), display: fixed('Procedimiento en salud') } } },
        },
      },
    },
    priority: ABSENT,
    doNotPerform: { max: 0, modifies: true },
    code: codeRule9,
    orderDetail: ABSENT,
    'quantity[x]': ABSENT,
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: encounterRule,
    'occurrence[x]': ABSENT,
    'asNeeded[x]': ABSENT,
    authoredOn: REQUIRED,
    requester: { targets: ['PractitionerRDA'] },
    performerType: ABSENT,
    performer: ABSENT,
    locationCode: ABSENT,
    locationReference: ABSENT,
    reasonCode: reasonCodeRule,
    reasonReference: ABSENT,
    insurance: ABSENT,
    supportingInfo: ABSENT,
    specimen: ABSENT,
    bodySite: ABSENT,
    note: ABSENT,
    patientInstruction: ABSENT,
    relevantHistory: ABSENT,
  },
});
/** `ServiceRequest` as `OtherTechnologyServiceRequestRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/OtherTechnologyServiceRequestRDA. */
export type OtherTechnologyServiceRequestRDA = ServiceRequest;
export const OtherTechnologyServiceRequestRDA: FhirSchema<OtherTechnologyServiceRequestRDA> = defineProfile(ServiceRequest, {
  name: 'OtherTechnologyServiceRequestRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/OtherTechnologyServiceRequestRDA',
  renames,
  parts: {
    identifier: ABSENT,
    instantiatesCanonical: ABSENT,
    instantiatesUri: ABSENT,
    basedOn: ABSENT,
    replaces: ABSENT,
    requisition: ABSENT,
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
          slices: { R866: { max: 1, codes: codesColombianOtherHealthTechnologyCategoryCodes, parts: { system: systemRule7, code: REQUIRED, display: REQUIRED } } },
        },
      },
    },
    priority: ABSENT,
    doNotPerform: { max: 0, modifies: true },
    code: { min: 1, parts: { coding: { list: true, max: 1, parts: { system: { only: 'http://snomed.info/sct' }, code: REQUIRED } }, text: REQUIRED } },
    orderDetail: ABSENT,
    'quantity[x]': ABSENT,
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: encounterRule,
    'occurrence[x]': ABSENT,
    'asNeeded[x]': ABSENT,
    authoredOn: REQUIRED,
    requester: { targets: ['PractitionerRDA'] },
    performerType: ABSENT,
    performer: ABSENT,
    locationCode: ABSENT,
    locationReference: ABSENT,
    reasonCode: reasonCodeRule,
    reasonReference: ABSENT,
    insurance: ABSENT,
    supportingInfo: ABSENT,
    specimen: ABSENT,
    bodySite: ABSENT,
    note: ABSENT,
    patientInstruction: ABSENT,
    relevantHistory: ABSENT,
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
      parts: { use: ABSENT, type: ABSENT, system: { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/EPI' }, value: REQUIRED, period: ABSENT, assigner: ABSENT },
    },
    identifier: ABSENT,
    status: { min: 1, only: 'current', modifies: true },
    docStatus: ABSENT,
    type: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 2,
          closed: true,
          slices: {
            LOINC: { min: 1, max: 1, parts: { system: fixed('http://loinc.org'), code: fixed('18842-5'), display: fixed('Discharge summary') } },
            R2284: {
              min: 1,
              max: 1,
              parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDocumentTypes'), code: fixed('EPI'), display: fixed('Epicrisis') },
            },
          },
        },
      },
    },
    category: {
      list: true,
      min: 1,
      max: 1,
      parts: { coding: { list: true, parts: { system: { only: 'http://loinc.org' }, code: fixed('55108-5'), display: { only: 'Clinical presentation Document' } } } },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    date: REQUIRED,
    author: authorRule,
    custodian: { min: 1, parts: { reference: { only: 'Organization/MinSalud' } } },
    relatesTo: ABSENT,
    description: fixed('Epicrisis del encuentro de atención en salud - RDA'),
    securityLabel: {
      list: true,
      min: 1,
      max: 1,
      parts: { coding: { list: true, parts: { system: fixed('http://terminology.hl7.org/CodeSystem/v3-Confidentiality'), code: fixed('R'), display: fixed('restricted') } } },
    },
    content: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        attachment: { min: 1, parts: { contentType: ABSENT } },
        format: { parts: { system: fixed('urn:ietf:bcp:13'), code: fixed('application/pdf'), display: { only: 'PDF' } } },
      },
    },
    context: {
      parts: {
        encounter: { list: true, min: 1, max: 1, targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'] },
        event: ABSENT,
        period: ABSENT,
        facilityType: ABSENT,
        practiceSetting: ABSENT,
        sourcePatientInfo: ABSENT,
        related: ABSENT,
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
      parts: { id: fixed('EncounterIdentifier'), use: fixed('usual'), system: fixed('https://fhir.minsalud.gov.co/rda/NamingSystem/Encounters'), value: REQUIRED },
    },
  },
};
const statusHistoryRule: ElementRule = { list: true, parts: { status: REQUIRED, period: REQUIRED } };
const systemRule10: ElementRule = { only: 'http://terminology.hl7.org/CodeSystem/v3-ActCode' };
const classHistoryRule: ElementRule = { list: true, parts: { class: REQUIRED, period: REQUIRED } };
const systemRule11: ElementRule = fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianTechModality');
const encounterModalityRule: ElementRule = {
  min: 1,
  max: 1,
  codes: codesColombianTechModalityCodes,
  parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule11, code: REQUIRED, display: REQUIRED } } },
};
const systemRule12: ElementRule = fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/GrupoServicios');
const systemRule13: ElementRule = fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/EntornoAtencion');
const encounterEnvironmentRule: ElementRule = {
  min: 1,
  max: 1,
  codes: codesEntornoAtencionCodigos,
  parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule13, code: REQUIRED, display: REQUIRED } } },
};
const codingRule3: ElementRule = {
  list: true,
  min: 1,
  max: 1,
  parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/MipresAmbitosAtencion'), code: REQUIRED, display: REQUIRED },
};
const systemRule14: ElementRule = fixed('http://terminology.hl7.org/CodeSystem/v3-ParticipationType');
const reasonCodeRule2: ElementRule = {
  list: true,
  min: 1,
  max: 1,
  codes: codesRIPSCausaExternaVersion2Codigos,
  parts: { coding: { list: true, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSCausaExternaVersion2'), code: REQUIRED, display: REQUIRED } } },
};
const extensionRule: ElementRule = { list: true, min: 1, slices: { ExtensionDiagnosisType: { from: extensionDiagnosisTypeRule, min: 1, max: 1 } } };
const systemRule15: ElementRule = fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole');
const useRule: ElementRule = {
  min: 1,
  codes: codesColombianDiagnosisRoleCodes,
  parts: { coding: { list: true, parts: { system: systemRule15, code: fixed('398192003'), display: fixed('comorbilidades') } } },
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
    class: { min: 1, parts: { system: systemRule10, code: fixed('AMB'), display: fixed('ambulatory') } },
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
          parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule12, code: fixed('01'), display: fixed('Consulta externa') } } },
        },
        encounterService: {
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/REPShealthcareServices'), code: REQUIRED, display: REQUIRED },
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
            id: fixed('AttenderPhysician'),
            type: {
              list: true,
              min: 1,
              max: 1,
              parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule14, code: fixed('ATND'), display: fixed('attender') } } },
            },
            period: ABSENT,
            individual: { min: 1, targets: ['PractitionerRDA'] },
          },
        },
      },
    },
    period: { min: 1, parts: { start: REQUIRED, end: REQUIRED } },
    reasonCode: reasonCodeRule2,
    diagnosis: {
      list: true,
      min: 1,
      max: 4,
      closed: true,
      parts: { condition: REQUIRED },
      slices: {
        MainDiagnosis: {
          min: 1,
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: fixed('MainDiagnosis'),
            extension: extensionRule,
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: { coding: { list: true, parts: { system: systemRule15, code: fixed('8319008'), display: fixed('diagnóstico primario') } } },
            },
            rank: fixed(1),
          },
        },
        'Comorbidity-1': { max: 1, parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: fixed('Comorbidity-1'), use: useRule, rank: fixed(2) } },
        'Comorbidity-2': { max: 1, parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: fixed('Comorbidity-2'), use: useRule, rank: fixed(3) } },
        'Comorbidity-3': { max: 1, parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: fixed('Comorbidity-3'), use: useRule, rank: fixed(4) } },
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
    extension: ABSENT,
    modifierExtension: { max: 0, modifies: true },
    identifier: ABSENT,
    basedOn: ABSENT,
    partOf: ABSENT,
    status: { min: 1, only: 'final', modifies: true },
    category: ABSENT,
    code: {
      min: 1,
      parts: {
        coding: { list: true, min: 1, max: 1, parts: { system: fixed('http://snomed.info/sct'), code: fixed('445664008'), display: fixed('informe enmendado') } },
        text: fixed('Nota aclaratoria'),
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
          parts: { id: fixed('CompositionRDA') },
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
          parts: { id: fixed('Resource-1') },
        },
      },
    },
    encounter: { targets: ['EncounterEmergencyRDA', 'EncounterHospitalizationRDA', 'EncounterAmbulatoryRDA'] },
    'effective[x]': { min: 1, types: ['DateTime'] },
    issued: ABSENT,
    performer: performerRule,
    'value[x]': { min: 1, types: ['String'] },
    dataAbsentReason: ABSENT,
    interpretation: ABSENT,
    note: ABSENT,
    bodySite: ABSENT,
    method: ABSENT,
    specimen: ABSENT,
    device: ABSENT,
    referenceRange: ABSENT,
    hasMember: ABSENT,
    derivedFrom: ABSENT,
    component: ABSENT,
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
        REPS: { max: 1, parts: { use: { only: 'official' }, system: fixed('https://fhir.minsalud.gov.co/rda/NamingSystem/REPS'), value: REQUIRED } },
        NoREPS: { max: 1, parts: { use: { only: 'official' }, system: fixed('https://fhir.minsalud.gov.co/rda/NamingSystem/NoREPS'), value: REQUIRED } },
      },
    },
    status: { min: 1, modifies: true },
    name: REQUIRED,
    alias: ABSENT,
    description: ABSENT,
    mode: { only: 'instance' },
    type: ABSENT,
    telecom: ABSENT,
    address: { parts: { use: fixed('work'), type: fixed('physical'), city: REQUIRED, _city: cityRule, state: REQUIRED, _state: stateRule, country: fixed('CO') } },
    position: ABSENT,
    managingOrganization: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    partOf: ABSENT,
    availabilityExceptions: ABSENT,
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
    title: fixed('Historial de medicamentos'),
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
    title: fixed('Historial de procedimientos'),
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '47519-4', display: 'History of Procedures Document' }] }),
    entry: { list: true, targets: ['ProcedureRDA'] },
    emptyReason: emptyReasonRule,
  },
};
const sectionResultsRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    author: authorRule2,
    title: fixed('Resultados del uso de las tecnologías en salud'),
    code: fixed({ coding: [{ system: 'http://loinc.org', code: '30954-2', display: 'Relevant diagnostic tests/laboratory data note' }] }),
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
      parts: { coding: { list: true, parts: { system: fixed('http://loinc.org'), code: fixed('59258-4'), display: { only: 'Emergency department Discharge summary' } } } },
    },
    subject: subjectRule,
    encounter: { min: 1, targets: ['EncounterEmergencyRDA'], parts: { reference: REQUIRED } },
    date: REQUIRED,
    author: authorRule,
    title: REQUIRED,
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
          parts: { author: authorRule2, title: fixed('Entidad(es) responsable(s) por el plan de beneficios en salud (urgencias)'), code: codeRule, entry: entryRule },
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
            title: fixed('Clasificación de triaje'),
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '54094-8', display: 'Emergency department Triage note' }] }),
            entry: { list: true, min: 1, max: 1, targets: ['ObservationTriageRDA'] },
            emptyReason: ABSENT,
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
    extension: ABSENT,
    modifierExtension: { max: 0, modifies: true },
    identifier: ABSENT,
    basedOn: ABSENT,
    partOf: ABSENT,
    status: { min: 1, only: 'final', modifies: true },
    category: ABSENT,
    code: {
      min: 1,
      parts: {
        coding: { list: true, min: 1, max: 1, parts: { system: fixed('http://snomed.info/sct'), code: fixed('225390008'), display: fixed('triaje') } },
        text: fixed('Triage'),
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: ABSENT,
    encounter: { targets: ['EncounterEmergencyRDA'] },
    'effective[x]': { min: 1, types: ['DateTime'] },
    issued: ABSENT,
    performer: ABSENT,
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: {
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          codes: codesClaseTriageCodigos,
          parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ClaseTriage'), code: REQUIRED, display: REQUIRED },
        },
        text: ABSENT,
      },
    },
    dataAbsentReason: ABSENT,
    interpretation: ABSENT,
    note: ABSENT,
    bodySite: ABSENT,
    method: ABSENT,
    specimen: ABSENT,
    device: ABSENT,
    referenceRange: ABSENT,
    hasMember: ABSENT,
    derivedFrom: ABSENT,
    component: ABSENT,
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
        IUM: { max: 1, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/IUM'), code: REQUIRED } },
        CUMS: { max: 1, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/CUMS'), code: REQUIRED } },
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
    identifier: ABSENT,
    status: { min: 1, only: 'completed', modifies: true },
    category: { min: 1, parts: { coding: codingRule } },
    'medication[x]': { min: 1, types: ['CodeableConcept'] },
    medicationCodeableConcept: medicationCodeableConceptRule,
    subject: { min: 1, targets: ['PatientRDA'] },
    context: encounterRule,
    supportingInformation: {
      list: true,
      closed: true,
      slices: { CareDeliveryOrganization: { max: 1, targets: ['CareDeliveryOrganizationRDA'], parts: { id: fixed('CareDeliveryOrganization'), reference: REQUIRED } } },
    },
    'effective[x]': { min: 1, types: ['DateTime'] },
    performer: { list: true, max: 1, parts: { actor: { min: 1, targets: ['PractitionerRDA'] } } },
    request: { min: 1, targets: ['MedicationAdminRequestRDA'] },
    dosage: {
      min: 1,
      parts: {
        text: ABSENT,
        route: routeRule,
        dose: { min: 1, parts: { value: REQUIRED, comparator: ABSENT, unit: REQUIRED, system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/UMM'), code: REQUIRED } },
        'rate[x]': { min: 1, types: ['Quantity'] },
        rateQuantity: { codes: codesMedicationTimeCodes, parts: { value: REQUIRED, comparator: ABSENT, system: systemRule9, code: REQUIRED } },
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
    contained: ABSENT,
    identifier: ABSENT,
    status: { min: 1, only: 'completed', modifies: true },
    statusReason: ABSENT,
    intent: { min: 1, only: 'order', modifies: true },
    category: categoryRule,
    priority: ABSENT,
    doNotPerform: { max: 0, modifies: true },
    'reported[x]': { min: 1, types: ['Boolean'] },
    'medication[x]': { min: 1, types: ['CodeableConcept'] },
    medicationCodeableConcept: medicationCodeableConceptRule,
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: encounterRule,
    supportingInformation: ABSENT,
    authoredOn: REQUIRED,
    requester: { targets: ['PractitionerRDA'] },
    performer: { targets: ['CareDeliveryOrganizationRDA'] },
    performerType: ABSENT,
    recorder: ABSENT,
    reasonCode: reasonCodeRule,
    reasonReference: ABSENT,
    instantiatesCanonical: ABSENT,
    instantiatesUri: ABSENT,
    basedOn: ABSENT,
    groupIdentifier: ABSENT,
    courseOfTherapyType: ABSENT,
    insurance: ABSENT,
    note: ABSENT,
    dosageInstruction: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        sequence: ABSENT,
        text: ABSENT,
        additionalInstruction: ABSENT,
        patientInstruction: ABSENT,
        timing: {
          min: 1,
          parts: {
            event: ABSENT,
            repeat: {
              min: 1,
              parts: {
                duration: REQUIRED,
                durationMax: ABSENT,
                durationUnit: REQUIRED,
                frequency: ABSENT,
                frequencyMax: ABSENT,
                period: ABSENT,
                periodMax: ABSENT,
                periodUnit: ABSENT,
              },
            },
            code: codeRule8,
          },
        },
        'asNeeded[x]': ABSENT,
        site: ABSENT,
        route: ABSENT,
        method: ABSENT,
        doseAndRate: ABSENT,
        maxDosePerPeriod: ABSENT,
        maxDosePerAdministration: ABSENT,
        maxDosePerLifetime: ABSENT,
      },
    },
    dispenseRequest: ABSENT,
    substitution: ABSENT,
    priorPrescription: ABSENT,
    detectedIssue: ABSENT,
    eventHistory: ABSENT,
  },
});
/** `Procedure` as `ProcedureRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureRDA. */
export type ProcedureRDA = Procedure;
export const ProcedureRDA: FhirSchema<ProcedureRDA> = defineProfile(Procedure, {
  name: 'ProcedureRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureRDA',
  renames,
  parts: {
    contained: ABSENT,
    extension: { list: true, slices: { ExtensionSurgicalMethod: { from: extensionSurgicalMethodRule, max: 1 } } },
    modifierExtension: { max: 0, modifies: true },
    status: { min: 1, modifies: true },
    category: {
      codes: codesColombianHealthTechnologyCategoryCodes,
      parts: { coding: { list: true, parts: { system: systemRule7, code: fixed('01'), display: fixed('Procedimiento en salud') } } },
    },
    code: codeRule9,
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: encounterRule,
    'performed[x]': { min: 1, types: ['DateTime'] },
    performer: { list: true, min: 1, parts: { function: ABSENT, actor: { min: 1, targets: ['PractitionerRDA'] } } },
    reasonCode: reasonCodeRule,
    reasonReference: {
      list: true,
      min: 2,
      closed: true,
      slices: {
        MainDiagnosis: { min: 1, max: 1, targets: ['ConditionRDA'], parts: { id: fixed('MainDiagnosis') } },
        Comobility: { min: 1, max: 1, targets: ['ConditionRDA'], parts: { id: fixed('Comobility-1') } },
      },
    },
    complication: { list: true, parts: { coding: { list: true, parts: { system: fixed('http://hl7.org/fhir/sid/icd-10'), code: REQUIRED, display: REQUIRED } } } },
    focalDevice: { list: true, parts: { manipulated: REQUIRED } },
  },
});
/** `Observation` as `ProcedureResultRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureResultRDA. */
export type ProcedureResultRDA = Observation;
export const ProcedureResultRDA: FhirSchema<ProcedureResultRDA> = defineProfile(Observation, {
  name: 'ProcedureResultRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureResultRDA',
  renames,
  parts: {
    identifier: ABSENT,
    basedOn: ABSENT,
    partOf: { list: true, min: 1, max: 1, targets: ['ProcedureRDA'] },
    status: { min: 1, only: 'final', modifies: true },
    code: codeRule9,
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: ABSENT,
    encounter: encounterRule,
    'effective[x]': REQUIRED,
    effectiveDateTime: REQUIRED,
    issued: ABSENT,
    performer: performerRule,
    'value[x]': ABSENT,
    dataAbsentReason: ABSENT,
    interpretation: ABSENT,
    note: ABSENT,
    bodySite: ABSENT,
    method: ABSENT,
    specimen: ABSENT,
    device: { parts: { identifier: { parts: { value: REQUIRED } } } },
    referenceRange: ABSENT,
    hasMember: ABSENT,
    derivedFrom: ABSENT,
    component: {
      list: true,
      min: 1,
      parts: {
        code: { min: 1, parts: { text: REQUIRED } },
        'value[x]': { types: ['Quantity', 'CodeableConcept', 'String'] },
        dataAbsentReason: ABSENT,
        interpretation: ABSENT,
        referenceRange: ABSENT,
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
        id: fixed('DischargePhysician'),
        type: { list: true, min: 1, max: 1, parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule14, code: fixed('DIS'), display: fixed('discharger') } } } },
        period: ABSENT,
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
    id: fixed('AdmissionDiagnosis'),
    extension: extensionRule,
    use: {
      min: 1,
      codes: codesColombianDiagnosisRoleCodes,
      parts: { coding: { list: true, parts: { system: systemRule15, code: fixed('52870002'), display: fixed('diagnóstico de ingreso') } } },
    },
    rank: fixed(1),
  },
};
const DischargeDiagnosisRule: ElementRule = {
  min: 1,
  max: 1,
  parts: {
    condition: { min: 1, targets: ['ConditionRDA'] },
    id: fixed('DischargeDiagnosis'),
    extension: extensionRule,
    use: {
      min: 1,
      codes: codesColombianDiagnosisRoleCodes,
      parts: { coding: { list: true, parts: { system: systemRule15, code: fixed('89100005'), display: fixed('diagnóstico final (alta)') } } },
    },
    rank: fixed(2),
  },
};
const DischargeComorbidity1Rule: ElementRule = {
  max: 1,
  parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: fixed('DischargeComorbidity-1'), use: useRule, rank: fixed(3) },
};
const DischargeComorbidity2Rule: ElementRule = {
  max: 1,
  parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: fixed('DischargeComorbidity-2'), use: useRule, rank: fixed(4) },
};
const DischargeComorbidity3Rule: ElementRule = {
  max: 1,
  parts: { condition: { min: 1, targets: ['ConditionRDA'] }, id: fixed('DischargeComorbidity-3'), use: useRule, rank: fixed(5) },
};
const ComplicationDiagnosisRule: ElementRule = {
  max: 1,
  parts: {
    condition: { min: 1, targets: ['ConditionRDA'] },
    id: fixed('ComplicationDiagnosis'),
    use: {
      min: 1,
      codes: codesColombianDiagnosisRoleCodes,
      parts: { coding: { list: true, parts: { system: systemRule15, code: fixed('263718001'), display: fixed('complicación') } } },
    },
    rank: fixed(7),
  },
};
const CauseOfDeathRule: ElementRule = {
  max: 1,
  parts: {
    condition: { min: 1, targets: ['ConditionRDA'] },
    id: fixed('CauseOfDeath'),
    use: {
      min: 1,
      codes: codesColombianDiagnosisRoleCodes,
      parts: { coding: { list: true, parts: { system: systemRule15, code: fixed('16100001'), display: fixed('diagnóstico de la causa de muerte') } } },
    },
    rank: fixed(6),
  },
};
const hospitalizationRule: ElementRule = {
  parts: {
    extension: { list: true, slices: { ExtensionDischargeDeceasedStatus: { from: extensionDischargeDeceasedStatusRule, max: 1 } } },
    admitSource: {
      codes: codesViaIngresoCodigos,
      parts: { coding: { list: true, parts: { system: fixed('https://fhir.minsalud.gov.co/rda/CodeSystem/ViaIngreso'), code: REQUIRED, display: REQUIRED } } },
    },
    destination: { targets: ['CareDeliveryOrganizationRDA'] },
    dischargeDisposition: {
      codes: codesCondicionyDestinoUsuarioEgresoCodigos,
      parts: { coding: { list: true, parts: { system: systemRule2, code: REQUIRED, display: REQUIRED } } },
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
    class: { min: 1, parts: { system: systemRule10, code: fixed('EMER'), display: fixed('emergency') } },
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
          parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule12, code: fixed('05'), display: fixed('Atención inmediata') } } },
        },
        encounterEnvironment: {
          min: 1,
          max: 1,
          codes: codesEntornoAtencionCodigos,
          parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule13, code: fixed('05'), display: fixed('Institucional') } } },
        },
        encounterAmbitosAtencionMipres: { max: 1, codes: codesMipresAmbitosAtencionUrgencias, parts: { coding: codingRule3 } },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    participant: participantRule,
    period: { min: 1, parts: { start: REQUIRED, end: REQUIRED } },
    reasonCode: reasonCodeRule2,
    diagnosis: {
      list: true,
      min: 2,
      max: 5,
      closed: true,
      parts: { condition: REQUIRED },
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
    type: { min: 1, parts: { coding: { list: true, parts: { system: fixed('http://loinc.org'), code: fixed('34105-7'), display: { only: 'Hospital Discharge summary' } } } } },
    subject: subjectRule,
    encounter: { min: 1, targets: ['EncounterHospitalizationRDA'], parts: { reference: REQUIRED } },
    date: REQUIRED,
    author: { list: true, min: 1, max: 1, targets: ['CareDeliveryOrganizationRDA'] },
    title: REQUIRED,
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
            title: fixed('Entidad(es) responsable(s) por el plan de beneficios en salud (Hospitalización / Internación)'),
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
          parts: {
            author: authorRule2,
            title: fixed('Historial de diagnósticos de problemas de salud'),
            code: codeRule4,
            entry: { list: true, targets: ['ConditionRDA'] },
            emptyReason: emptyReasonRule,
          },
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
            title: fixed('Documentos de soporte'),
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
    class: { min: 1, parts: { system: systemRule10, code: fixed('IMP'), display: fixed('inpatient encounter') } },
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
          parts: { coding: { list: true, min: 1, max: 1, parts: { system: systemRule12, code: fixed('03'), display: fixed('Internación') } } },
        },
        encounterEnvironment: encounterEnvironmentRule,
        encounterAmbitosAtencionMipres: { max: 1, codes: codesMipresAmbitosAtencionHospitalario, parts: { coding: codingRule3 } },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    participant: participantRule,
    period: { min: 1, parts: { start: REQUIRED, end: REQUIRED } },
    reasonCode: reasonCodeRule2,
    diagnosis: {
      list: true,
      min: 2,
      max: 7,
      closed: true,
      parts: { condition: REQUIRED },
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
    identifier: { parts: { system: fixed('https://fhir.minsalud.gov.co/rda/NamingSystem/identifier-RDA'), value: REQUIRED, assigner: { targets: ['Organization'] } } },
    status: { min: 1, only: 'final', modifies: true },
    type: {
      min: 1,
      codes: codesDocumentTypeCodesRDA,
      parts: { coding: { list: true, parts: { system: fixed('http://loinc.org'), code: fixed('102089-0'), display: { only: 'FHIR resource patient medical record' } } } },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: ABSENT,
    date: REQUIRED,
    author: performerRule,
    title: fixed('Resumen Digital de Atención en Salud - RDA de antecedentes manifestados por el paciente'),
    confidentiality: { only: 'N' },
    attester: { list: true, max: 1, parts: { mode: fixed('legal'), party: { targets: ['PatientRDA'], parts: { reference: REQUIRED } } } },
    custodian: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    relatesTo: ABSENT,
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
                coding: { list: true, min: 1, max: 1, codes: codesColombianTechModalityCodes, parts: { system: systemRule11, code: REQUIRED, display: REQUIRED } },
                text: ABSENT,
              },
            },
            eventCodeServiceGroup: {
              min: 1,
              max: 1,
              parts: {
                coding: { list: true, min: 1, max: 1, codes: codesGrupoServiciosCodigos, parts: { system: systemRule12, code: REQUIRED, display: REQUIRED } },
                text: ABSENT,
              },
            },
          },
        },
        period: { min: 1, parts: { start: REQUIRED, end: REQUIRED } },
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
            title: fixed('Historial de medicamentos'),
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
          parts: {
            author: authorRule2,
            title: fixed('Historial de diagnósticos de problemas de salud'),
            code: codeRule4,
            entry: { list: true, targets: ['ConditionStatementRDA'] },
            emptyReason: emptyReasonRule,
          },
        },
        sectionFamilyMemberHistory: {
          min: 1,
          max: 1,
          parts: {
            author: authorRule2,
            title: fixed('Historial de antecedentes familiares'),
            code: fixed({ coding: [{ system: 'http://loinc.org', code: '10157-6', display: 'History of family member diseases Narrative' }] }),
            entry: { list: true, targets: ['FamilyMemberHistoryRDA'] },
            emptyReason: emptyReasonRule,
          },
        },
      },
    },
  },
  periods: { 'event.period': { past: true, timeZone: 'America/Bogota', years: 1, days: true } },
});
const ICD10Rule: ElementRule = { max: 1, parts: { system: fixed('http://hl7.org/fhir/sid/icd-10'), code: REQUIRED, display: REQUIRED } };
/** `Condition` as `ConditionStatementRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionStatementRDA. */
export type ConditionStatementRDA = Condition;
export const ConditionStatementRDA: FhirSchema<ConditionStatementRDA> = defineProfile(Condition, {
  name: 'ConditionStatementRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionStatementRDA',
  renames,
  parts: {
    clinicalStatus: clinicalStatusRule,
    verificationStatus: { modifies: true, parts: { coding: { list: true, parts: { system: systemRule5, code: fixed('unconfirmed'), display: fixed('Unconfirmed') } } } },
    severity: ABSENT,
    code: { min: 1, parts: { coding: { list: true, closed: true, slices: { ICD10: ICD10Rule, ICD11: ICD11Rule } } } },
    bodySite: ABSENT,
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: ABSENT,
    'onset[x]': ABSENT,
    'abatement[x]': ABSENT,
    recordedDate: ABSENT,
    recorder: ABSENT,
    asserter: ABSENT,
  },
});
/** `AllergyIntolerance` as `AllergyIntoleranceStatementRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceStatementRDA. */
export type AllergyIntoleranceStatementRDA = AllergyIntolerance;
export const AllergyIntoleranceStatementRDA: FhirSchema<AllergyIntoleranceStatementRDA> = defineProfile(AllergyIntolerance, {
  name: 'AllergyIntoleranceStatementRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceStatementRDA',
  renames,
  parts: {
    identifier: ABSENT,
    clinicalStatus: clinicalStatusRule2,
    verificationStatus: { modifies: true, parts: { coding: { list: true, parts: { system: systemRule6, code: fixed('unconfirmed'), display: fixed('Unconfirmed') } } } },
    category: ABSENT,
    criticality: ABSENT,
    code: codeRule7,
    patient: { min: 1, targets: ['PatientRDA'] },
    encounter: ABSENT,
    recordedDate: ABSENT,
    recorder: ABSENT,
    asserter: ABSENT,
    lastOccurrence: ABSENT,
    note: ABSENT,
    reaction: ABSENT,
  },
});
/** `MedicationStatement` as `MedicationStatementRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationStatementRDA. */
export type MedicationStatementRDA = MedicationStatement;
export const MedicationStatementRDA: FhirSchema<MedicationStatementRDA> = defineProfile(MedicationStatement, {
  name: 'MedicationStatementRDA',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationStatementRDA',
  renames,
  parts: {
    identifier: ABSENT,
    basedOn: ABSENT,
    partOf: ABSENT,
    status: { min: 1, modifies: true },
    statusReason: ABSENT,
    category: ABSENT,
    'medication[x]': { min: 1, types: ['CodeableConcept'] },
    medicationCodeableConcept: { parts: { coding: { list: true, closed: true, slices: { DCI: { parts: { system: systemRule8, code: REQUIRED, display: REQUIRED } } } } } },
    subject: { min: 1, targets: ['PatientRDA'] },
    context: ABSENT,
    'effective[x]': ABSENT,
    dateAsserted: ABSENT,
    informationSource: { targets: ['PatientRDA'] },
    derivedFrom: ABSENT,
    reasonCode: ABSENT,
    reasonReference: ABSENT,
    dosage: {
      list: true,
      parts: {
        sequence: ABSENT,
        additionalInstruction: ABSENT,
        patientInstruction: ABSENT,
        timing: ABSENT,
        'asNeeded[x]': ABSENT,
        site: ABSENT,
        route: ABSENT,
        method: ABSENT,
        doseAndRate: ABSENT,
        maxDosePerPeriod: ABSENT,
        maxDosePerAdministration: ABSENT,
        maxDosePerLifetime: ABSENT,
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
    identifier: ABSENT,
    instantiatesCanonical: ABSENT,
    instantiatesUri: ABSENT,
    status: { min: 1, modifies: true },
    dataAbsentReason: ABSENT,
    patient: { min: 1, targets: ['PatientRDA'] },
    date: ABSENT,
    name: ABSENT,
    relationship: {
      min: 1,
      codes: codesParentescoAntecedenteCodigos,
      parts: {
        coding: { list: true, parts: { system: { only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ParentescoAntecedente' }, code: REQUIRED, display: REQUIRED } },
        text: ABSENT,
      },
    },
    sex: ABSENT,
    'born[x]': ABSENT,
    'age[x]': ABSENT,
    'deceased[x]': ABSENT,
    reasonCode: ABSENT,
    reasonReference: ABSENT,
    note: ABSENT,
    condition: {
      list: true,
      parts: {
        code: {
          min: 1,
          parts: {
            coding: {
              list: true,
              closed: true,
              slices: { ICD10: ICD10Rule, ICD11: { parts: { system: fixed('http://hl7.org/fhir/sid/icd-11'), code: REQUIRED, display: REQUIRED } } },
            },
          },
        },
        outcome: ABSENT,
        contributedToDeath: ABSENT,
        'onset[x]': ABSENT,
        note: ABSENT,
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
