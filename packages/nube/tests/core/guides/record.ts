/** A consultation as a service keeps it: FHIR as HL7 writes it, for no guide in particular. Everything is invented. */
import {
  colombianIdentifier,
  CUPS,
  ICD_10,
  ICD_11,
  IDENTIFIER_TYPES,
  LOINC,
  personName,
  referenceTo,
} from '../../../src/fhir';
import type {
  AllergyIntolerance,
  Composition,
  Condition,
  DocumentReference,
  Encounter,
  Identifier,
  Location,
  Observation,
  Organization,
  Patient,
  Practitioner,
} from '../../../src/fhir';
import {
  ExtensionBiologicalGender,
  ExtensionCountryCode,
  ExtensionDiagnosisType,
  ExtensionDivipolaMunicipality,
  ExtensionPatientDisability,
  ExtensionPatientEthnicity,
  ExtensionPatientNationality,
  ExtensionResidenceZone,
} from '../../../src/fhir/guides/colombia';
import { extensionOf } from '../../../src/fhir/guides/extension-of';

const RDA = 'https://fhir.minsalud.gov.co/rda';
const TERMS = 'http://terminology.hl7.org/CodeSystem';
/** A concept of the Ministry's lists, by its code alone. */
const listed = (list: string, code: string) => ({ coding: [{ system: `${RDA}/CodeSystem/${list}`, code }] });
const organizationIdentifier = (
  type: string,
  code: string,
  registry: string,
  number: string
): Identifier => ({
  type: {
    coding: [
      { system: IDENTIFIER_TYPES, code: type },
      { system: `${RDA}/CodeSystem/ColombianOrganizationIdentifiers`, code },
    ],
  },
  system: `${RDA}/NamingSystem/${registry}`,
  value: number,
});

export const PATIENT = '01941f29-7c00-7000-8000-000000000001';
export const ENCOUNTER = '01941f29-7c00-7000-8000-000000000002';
export const PRACTITIONER = '01941f29-7c00-7000-8000-000000000003';
export const CLINIC = '01941f29-7c00-7000-8000-000000000004';
export const GASTROENTERITIS = '01941f29-7c00-7000-8000-000000000005';
export const DENGUE = '01941f29-7c00-7000-8000-000000000006';
export const PENICILLIN = '01941f29-7c00-7000-8000-000000000007';
export const WEIGHT = '01941f29-7c00-7000-8000-000000000008';
export const SUMMARY = '01941f29-7c00-7000-8000-000000000009';
export const INSURER = '01941f29-7c00-7000-8000-000000000010';
export const OFFICE = '01941f29-7c00-7000-8000-000000000011';
export const DOCUMENT = '01941f29-7c00-7000-8000-000000000012';

const subject = referenceTo('Patient', PATIENT);
const encounter = referenceTo('Encounter', ENCOUNTER);

export const patient: Patient = {
  resourceType: 'Patient',
  id: PATIENT,
  active: true,
  extension: [
    extensionOf(ExtensionPatientNationality, '170', 'Colombia'),
    extensionOf(ExtensionPatientEthnicity, '6'),
    extensionOf(ExtensionPatientDisability, '08'),
    { url: 'https://acme.example/fhir/loyaltyLevel', valueString: 'gold' },
  ],
  identifier: [colombianIdentifier({ documentType: 'CC', documentNumber: '1020304050' })],
  name: [personName({ given: ['Ana', 'María'], family: ['Rojas', 'Díaz'] })],
  gender: 'female',
  _gender: { extension: [extensionOf(ExtensionBiologicalGender, '02')] },
  birthDate: '1985-03-14',
  deceasedBoolean: false,
  telecom: [{ system: 'phone', value: '+573001112233' }],
  address: [
    {
      extension: [extensionOf(ExtensionResidenceZone, '01')],
      use: 'home',
      type: 'physical',
      city: 'Medellín',
      _city: { extension: [extensionOf(ExtensionDivipolaMunicipality, '05001', 'MEDELLÍN')] },
      country: 'Colombia',
      _country: { extension: [extensionOf(ExtensionCountryCode, '170', 'Colombia')] },
    },
  ],
};

export const practitioner: Practitioner = {
  resourceType: 'Practitioner',
  id: PRACTITIONER,
  active: true,
  identifier: [colombianIdentifier({ documentType: 'CC', documentNumber: '52000111' })],
  name: [personName({ given: ['Laura'], family: ['Gómez', 'Ruiz'] })],
  qualification: [
    {
      identifier: [
        {
          use: 'official',
          type: { coding: [{ system: IDENTIFIER_TYPES, code: 'LN' }] },
          system: `${RDA}/NamingSystem/RETHUS`,
          value: '52000111',
        },
      ],
      code: {
        coding: [{ system: `${RDA}/CodeSystem/RETHUSqualification`, code: 'P01', display: 'MEDICINA' }],
      },
    },
  ],
};

export const clinic: Organization = {
  resourceType: 'Organization',
  id: CLINIC,
  active: true,
  name: 'Clínica Acme',
  identifier: [
    organizationIdentifier('TAX', 'NIT', 'DIAN', '900123456'),
    organizationIdentifier('PRN', 'CodigoPrestador', 'REPS', '050010000001'),
  ],
};
export const insurer: Organization = {
  resourceType: 'Organization',
  id: INSURER,
  active: true,
  name: 'EPS Ejemplo',
  identifier: [organizationIdentifier('NIIP', 'EAPB', 'EAPB', 'EPS000')],
};
export const office: Location = {
  resourceType: 'Location',
  id: OFFICE,
  status: 'active',
  name: 'Consultorio 201',
  identifier: [{ system: `${RDA}/NamingSystem/REPS`, value: '050010000001-01' }],
  managingOrganization: referenceTo('Organization', CLINIC),
};

export const consultation: Encounter = {
  resourceType: 'Encounter',
  id: ENCOUNTER,
  identifier: [{ use: 'usual', system: `${RDA}/NamingSystem/Encounters`, value: 'C-118' }],
  status: 'finished',
  class: { system: `${TERMS}/v3-ActCode`, code: 'AMB' },
  type: [listed('ColombianTechModality', '01'), listed('EntornoAtencion', '05')],
  serviceType: {
    coding: [{ system: CUPS, code: '890201', display: 'CONSULTA DE PRIMERA VEZ POR MEDICINA GENERAL' }],
  },
  subject,
  participant: [
    {
      type: [{ coding: [{ system: `${TERMS}/v3-ParticipationType`, code: 'ATND' }] }],
      individual: referenceTo('Practitioner', PRACTITIONER),
    },
  ],
  period: { start: '2026-12-01T10:00:00-05:00', end: '2026-12-01T10:30:00-05:00' },
  reasonCode: [listed('RIPSCausaExternaVersion2', '38')],
  diagnosis: [
    {
      extension: [extensionOf(ExtensionDiagnosisType, '02')],
      condition: referenceTo('Condition', GASTROENTERITIS),
      use: listed('ColombianDiagnosisRole', '8319008'),
      rank: 1,
    },
  ],
  location: [{ location: referenceTo('Location', OFFICE) }],
  serviceProvider: referenceTo('Organization', CLINIC),
};

export const gastroenteritis: Condition = {
  resourceType: 'Condition',
  id: GASTROENTERITIS,
  clinicalStatus: { coding: [{ system: `${TERMS}/condition-clinical`, code: 'active' }] },
  verificationStatus: { coding: [{ system: `${TERMS}/condition-ver-status`, code: 'confirmed' }] },
  code: {
    coding: [
      { system: ICD_10, code: 'A09.9', display: 'Gastroenteritis y colitis de origen no especificado' },
      { system: ICD_11, code: '1A40.Z', display: 'Gastroenteritis o colitis sin especificación' },
    ],
    text: 'Gastroenteritis',
  },
  subject,
  encounter,
  note: [{ text: 'Since yesterday, after a meal out.' }],
};
export const dengue: Condition = {
  resourceType: 'Condition',
  id: DENGUE,
  clinicalStatus: { coding: [{ system: `${TERMS}/condition-clinical`, code: 'resolved' }] },
  code: { coding: [{ system: ICD_10, code: 'A97.0', display: 'Dengue sin signos de alarma' }] },
  subject,
};
export const penicillin: AllergyIntolerance = {
  resourceType: 'AllergyIntolerance',
  id: PENICILLIN,
  clinicalStatus: { coding: [{ system: `${TERMS}/allergyintolerance-clinical`, code: 'active' }] },
  verificationStatus: { coding: [{ system: `${TERMS}/allergyintolerance-verification`, code: 'confirmed' }] },
  code: { ...listed('TipoAlergia', '01'), text: 'Penicilina' },
  patient: subject,
};
export const weight: Observation = {
  resourceType: 'Observation',
  id: WEIGHT,
  status: 'final',
  category: [{ coding: [{ system: `${TERMS}/observation-category`, code: 'vital-signs' }] }],
  code: { coding: [{ system: LOINC, code: '29463-7', display: 'Body weight' }] },
  subject,
  effectiveDateTime: '2026-12-01T10:05:00-05:00',
  valueQuantity: { value: 62.5, unit: 'kg', system: 'http://unitsofmeasure.org', code: 'kg' },
};
export const epicrisis: DocumentReference = {
  resourceType: 'DocumentReference',
  id: SUMMARY,
  masterIdentifier: { system: `${RDA}/NamingSystem/EPI`, value: 'EPI-118' },
  status: 'current',
  subject,
  date: '2026-12-01T15:30:00Z',
  author: [referenceTo('Organization', CLINIC)],
  content: [{ attachment: { data: 'SW52ZW50ZWQ=', title: 'Epicrisis' } }],
  context: { encounter: [encounter] },
};

/** What a document says of itself, for any guide. */
export const composition: Partial<Composition> = {
  status: 'final',
  date: '2026-12-01T10:30:00-05:00',
  title: 'Consulta de medicina general',
  author: [referenceTo('Practitioner', PRACTITIONER)],
};
export const everything = [
  patient,
  practitioner,
  clinic,
  insurer,
  office,
  consultation,
  gastroenteritis,
  dengue,
  penicillin,
  weight,
  epicrisis,
];
