/** An emergency, a stay in the hospital and what a patient says of their health. Everything is invented. */
import { referenceTo } from '../../../src/fhir';
import type {
  Condition,
  Encounter,
  FamilyMemberHistory,
  MedicationAdministration,
  MedicationRequest,
  MedicationStatement,
  Observation,
  Procedure,
  RiskAssessment,
  ServiceRequest,
} from '../../../src/fhir';
import { extensionDiagnosisType } from '../../../src/fhir/guides/colombia';
import type {
  EmergencyRDA,
  HospitalizationRDA,
  PatientStatementRDA,
} from '../../../src/fhir/guides/colombia';
import {
  consultation,
  DOCUMENT,
  encounter,
  GASTROENTERITIS,
  gastroenteritis,
  insurer,
  listed,
  OFFICE,
  office,
  patient,
  penicillin,
  PRACTITIONER,
  practitioner,
  registered,
  subject,
  visit,
} from './record';

const TERMS = 'http://terminology.hl7.org/CodeSystem';
const doctor = referenceTo('Practitioner', PRACTITIONER);
const DEHYDRATION = '01941f29-7c00-7000-8000-000000000020';
const PROCEDURE = '01941f29-7c00-7000-8000-000000000021';
const ORDER = '01941f29-7c00-7000-8000-000000000022';

const dehydration: Condition = {
  ...gastroenteritis,
  id: DEHYDRATION,
  code: {
    coding: [{ system: 'http://hl7.org/fhir/sid/icd-10', code: 'E86.X', display: 'Depleción del volumen' }],
  },
};
const role = (code: string, condition: string, rank: number) => ({
  extension: [extensionDiagnosisType('02')],
  condition: referenceTo('Condition', condition),
  use: listed('ColombianDiagnosisRole', code),
  rank,
});
/** A visit to a clinic with beds, of the class that each guide asks for. */
const createStay = (code: string, group: string): Encounter => ({
  ...consultation,
  class: { system: `${TERMS}/v3-ActCode`, code },
  type: [
    listed('ColombianTechModality', '01'),
    listed('GrupoServicios', group),
    listed('EntornoAtencion', '05'),
  ],
  participant: [
    {
      type: [{ coding: [{ system: `${TERMS}/v3-ParticipationType`, code: 'DIS' }] }],
      individual: doctor,
    },
  ],
  diagnosis: [role('52870002', GASTROENTERITIS, 1), role('89100005', GASTROENTERITIS, 2)],
  hospitalization: { dischargeDisposition: listed('CondicionyDestinoUsuarioEgreso', '01') },
  location: [{ location: referenceTo('Location', OFFICE) }],
});

const triage: Observation = {
  resourceType: 'Observation',
  id: '01941f29-7c00-7000-8000-000000000023',
  status: 'final',
  code: { coding: [{ system: 'http://snomed.info/sct', code: '225390008' }], text: 'Triage' },
  subject,
  encounter,
  effectiveDateTime: '2026-12-01T09:50:00-05:00',
  valueCodeableConcept: listed('ClaseTriage', '02'),
};
const occupation: Observation = {
  resourceType: 'Observation',
  id: '01941f29-7c00-7000-8000-000000000024',
  status: 'final',
  code: {
    coding: [{ system: 'http://snomed.info/sct', code: '184104002' }],
    text: 'Ocupación del paciente en el momento de la atención',
  },
  subject,
  encounter,
  valueCodeableConcept: {
    coding: [
      {
        system: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CIUO88AC',
        code: '2',
        display: 'PROFESIONALES UNIVERSITARIOS, CIENTÍFICOS E INTELECTUALES',
      },
    ],
  },
};
const risk: RiskAssessment = {
  resourceType: 'RiskAssessment',
  id: '01941f29-7c00-7000-8000-000000000025',
  status: 'registered',
  code: { ...listed('FactorRiesgo', '05'), text: 'Biológicos' },
  subject,
  encounter,
};
const cups = (code: string, display: string) => ({
  coding: [{ system: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUPS', code, display }],
});
const hydration: Procedure = {
  resourceType: 'Procedure',
  id: PROCEDURE,
  status: 'completed',
  category: listed('ColombianHealthTechnologyCategory', '01'),
  code: cups('992990', 'INYECCIÓN O INFUSIÓN DE SUSTANCIA'),
  subject,
  encounter,
  performedDateTime: '2026-12-01T10:15:00-05:00',
  performer: [{ actor: doctor }],
  reasonCode: [listed('RIPSFinalidadConsultaVersion2', '44')],
  reasonReference: [referenceTo('Condition', GASTROENTERITIS), referenceTo('Condition', DEHYDRATION)],
};
const potassium: Observation = {
  resourceType: 'Observation',
  id: '01941f29-7c00-7000-8000-000000000026',
  partOf: [referenceTo('Procedure', PROCEDURE)],
  status: 'final',
  code: cups('903859', 'POTASIO EN SUERO U OTROS FLUIDOS'),
  subject,
  encounter,
  effectiveDateTime: '2026-12-01T10:40:00-05:00',
  performer: [doctor],
  component: [
    {
      code: { text: 'Potasio' },
      valueQuantity: { value: 3.6, unit: 'mmol/L', system: 'http://unitsofmeasure.org', code: 'mmol/L' },
    },
  ],
};
const drug = {
  coding: [
    {
      system: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUMS',
      code: '19936821-1',
      display: 'Solución salina',
    },
  ],
};
const intravenous = {
  coding: [
    { system: 'https://fhir.minsalud.gov.co/rda/CodeSystem/VAD', code: '042', display: 'INTRAVENOSA' },
  ],
};
const order: MedicationRequest = {
  resourceType: 'MedicationRequest',
  id: ORDER,
  status: 'completed',
  intent: 'order',
  category: [listed('ColombianHealthTechnologyCategory', '02')],
  reportedBoolean: false,
  medicationCodeableConcept: drug,
  subject,
  encounter,
  authoredOn: '2026-12-01T10:05:00-05:00',
  requester: doctor,
  reasonCode: [listed('RIPSFinalidadConsultaVersion2', '44')],
  dosageInstruction: [
    { timing: { repeat: { duration: 1, durationUnit: 'h' }, code: listed('MedicationTime', '2') } },
  ],
};
const administration: MedicationAdministration = {
  resourceType: 'MedicationAdministration',
  id: '01941f29-7c00-7000-8000-000000000027',
  status: 'completed',
  category: listed('ColombianHealthTechnologyCategory', '02'),
  medicationCodeableConcept: drug,
  subject,
  context: encounter,
  effectiveDateTime: '2026-12-01T10:10:00-05:00',
  performer: [{ actor: doctor }],
  request: referenceTo('MedicationRequest', ORDER),
  dosage: {
    route: intravenous,
    dose: { value: 500, unit: 'mL', system: 'https://fhir.minsalud.gov.co/rda/CodeSystem/UMM', code: '176' },
    rateQuantity: {
      value: 1,
      system: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MedicationTime',
      code: '2',
    },
  },
};
const bloodCount: ServiceRequest = {
  resourceType: 'ServiceRequest',
  id: '01941f29-7c00-7000-8000-000000000028',
  meta: { profile: ['https://fhir.minsalud.gov.co/rda/StructureDefinition/ServiceRequestRDA'] },
  status: 'active',
  intent: 'order',
  category: [listed('ColombianHealthTechnologyCategory', '01')],
  code: cups(
    '902210',
    'HEMOGRAMA IV (HEMOGLOBINA HEMATOCRITO RECUENTO DE ERITROCITOS INDICES ERITROCITARIOS LEUCOGRAMA RECUENTO DE PLAQUETAS INDICES PLAQUETARIOS Y MORFOLOGIA ELECTRONICA E HISTOGRAMA) AUTOMATIZADO',
  ),
  subject,
  encounter,
  authoredOn: '2026-12-01T11:00:00-05:00',
  requester: doctor,
  reasonCode: [listed('RIPSFinalidadConsultaVersion2', '15')],
};
/** What was corrected of the document after it was signed. */
const clarification: Observation = {
  resourceType: 'Observation',
  id: '01941f29-7c00-7000-8000-000000000029',
  status: 'final',
  code: { coding: [{ system: 'http://snomed.info/sct', code: '445664008' }], text: 'Nota aclaratoria' },
  subject,
  focus: [referenceTo('Composition', DOCUMENT)],
  encounter,
  effectiveDateTime: '2026-12-01T12:00:00-05:00',
  performer: [doctor],
  valueString: 'La hora de ingreso fue 9:45.',
};

/** What an emergency and a stay in the hospital both have. */
const stay = {
  ...visit,
  payers: [insurer],
  historyOfOccupation: [occupation],
  medications: [administration, order],
  problems: [gastroenteritis, dehydration],
  riskFactors: [risk],
  proceduresHx: [hydration],
  results: [potassium],
  serviceRequests: [bloodCount],
  clarificationNotes: [clarification],
};
export const emergency: EmergencyRDA = {
  ...stay,
  title: 'Atención de urgencias',
  encounter: createStay('EMER', '05'),
  triage: [triage],
};
export const hospitalization: HospitalizationRDA = {
  ...stay,
  title: 'Hospitalización',
  encounter: createStay('IMP', '03'),
  author: [registered],
  included: [office, practitioner],
};

const unconfirmed = (system: string) => ({ coding: [{ system: `${TERMS}/${system}`, code: 'unconfirmed' }] });
const statin: MedicationStatement = {
  resourceType: 'MedicationStatement',
  id: '01941f29-7c00-7000-8000-000000000030',
  status: 'active',
  medicationCodeableConcept: { text: 'Atorvastatina 20 mg' },
  subject,
};
const mother: FamilyMemberHistory = {
  resourceType: 'FamilyMemberHistory',
  id: '01941f29-7c00-7000-8000-000000000031',
  status: 'completed',
  patient: subject,
  relationship: listed('ParentescoAntecedente', '01'),
  condition: [
    {
      code: {
        coding: [
          { system: 'http://hl7.org/fhir/sid/icd-10', code: 'I10.X', display: 'Hipertensión esencial' },
        ],
      },
    },
  ],
};
export const statement: PatientStatementRDA = {
  id: DOCUMENT,
  status: 'final',
  title: 'Antecedentes declarados por el paciente',
  date: '2026-12-01T10:30:00-05:00',
  timestamp: '2026-12-01T15:31:00Z',
  patient,
  author: [practitioner],
  custodian: registered,
  event: [
    {
      code: [listed('ColombianTechModality', '01'), listed('GrupoServicios', '01')],
      period: { start: '2026-12-01T10:00:00-05:00', end: '2026-12-01T10:30:00-05:00' },
      detail: [referenceTo('Location', OFFICE)],
    },
  ],
  medications: [statin],
  allergies: [{ ...penicillin, verificationStatus: unconfirmed('allergyintolerance-verification') }],
  problems: [{ ...gastroenteritis, verificationStatus: unconfirmed('condition-ver-status') }],
  familyMemberHistory: [mother],
  included: [office],
};
