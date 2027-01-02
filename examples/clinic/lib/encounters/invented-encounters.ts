/**
 * Two encounters, in the FHIR that a clinic keeps, in place of a database. Everything is invented. Ana's has
 * all that the RDA asks for, and Luis's lacks his day of birth.
 */
import {
  Cups,
  documentIdentifier,
  Icd10,
  IDENTIFIER_TYPES,
  personName,
  referenceTo,
} from '@arbol-ai/nube/fhir';
import type {
  AllergyIntolerance,
  Condition,
  DocumentReference,
  Encounter,
  Location,
  Organization,
  Patient,
  Practitioner,
  ResourceType,
} from '@arbol-ai/nube/fhir';
import {
  ColombianDiagnosisRole,
  ColombianOrganizationIdentifiers,
  ColombianProviderClass,
  ColombianTechModality,
  EntornoAtencion,
  extensionBiologicalGender,
  extensionCountryCode,
  extensionDiagnosisType,
  extensionDivipolaMunicipality,
  extensionPatientDisability,
  extensionPatientEthnicity,
  extensionPatientNationality,
  extensionResidenceZone,
  RIPSCausaExternaVersion2,
  TipoAlergia,
} from '@arbol-ai/nube/fhir/colombia';

const MINISTRY = 'https://fhir.minsalud.gov.co/rda';
const HL7 = 'http://terminology.hl7.org/CodeSystem';
const createReference = ({ resourceType, id = '' }: { resourceType: ResourceType; id?: string }) =>
  referenceTo(resourceType, id);

const clinic: Organization = {
  resourceType: 'Organization',
  id: 'organization-01jgfjjz00e008000000000001',
  active: true,
  name: 'Clínica Acme',
  type: [{ coding: [ColombianProviderClass.coding('IPS')] }],
  identifier: [
    {
      type: {
        coding: [{ system: IDENTIFIER_TYPES, code: 'TAX' }, ColombianOrganizationIdentifiers.coding('NIT')],
      },
      system: `${MINISTRY}/NamingSystem/DIAN`,
      value: '900123456',
    },
    {
      type: {
        coding: [
          { system: IDENTIFIER_TYPES, code: 'PRN' },
          ColombianOrganizationIdentifiers.coding('CodigoPrestador'),
        ],
      },
      system: `${MINISTRY}/NamingSystem/REPS`,
      value: '0500100000',
    },
  ],
  address: [
    {
      use: 'work',
      type: 'physical',
      text: 'Calle 1 # 2-3, Medellín',
      line: ['Calle 1 # 2-3'],
      city: 'Medellín',
      state: 'Antioquia',
      country: 'CO',
    },
  ],
};

const insurer: Organization = {
  resourceType: 'Organization',
  id: 'organization-01jgfjjz00e008000000000002',
  active: true,
  name: 'EPS Ejemplo',
  identifier: [
    {
      type: {
        coding: [{ system: IDENTIFIER_TYPES, code: 'NIIP' }, ColombianOrganizationIdentifiers.coding('EAPB')],
      },
      system: `${MINISTRY}/NamingSystem/EAPB`,
      value: 'EPS000',
    },
  ],
};

const office: Location = {
  resourceType: 'Location',
  id: 'location-01jgfjjz00e008000000000001',
  status: 'active',
  name: 'Consultorio 201',
  identifier: [{ system: `${MINISTRY}/NamingSystem/REPS`, value: '050010000001' }],
  managingOrganization: createReference(clinic),
};

const laura: Practitioner = {
  resourceType: 'Practitioner',
  id: 'practitioner-01jgfjjz00e008000000000001',
  active: true,
  identifier: [documentIdentifier({ documentType: 'CC', documentNumber: '52000111' })],
  name: [personName({ given: ['Laura'], family: ['Gómez', 'Ruiz'] })],
  qualification: [
    {
      identifier: [
        {
          use: 'official',
          type: { coding: [{ system: IDENTIFIER_TYPES, code: 'LN' }] },
          system: `${MINISTRY}/NamingSystem/RETHUS`,
          value: '52000111',
        },
      ],
      code: {
        coding: [{ system: `${MINISTRY}/CodeSystem/RETHUSqualification`, code: '003', display: 'Medicina' }],
      },
    },
  ],
};

/** What both patients have in common: they live in Medellín. */
const medellinResident = {
  resourceType: 'Patient',
  active: true,
  extension: [
    extensionPatientNationality('170', 'Colombia'),
    extensionPatientEthnicity('6'),
    extensionPatientDisability('08'),
  ],
  deceasedBoolean: false,
  address: [
    {
      extension: [extensionResidenceZone('01')],
      use: 'home',
      type: 'physical',
      city: 'Medellín',
      _city: { extension: [extensionDivipolaMunicipality('05001', 'MEDELLÍN')] },
      country: 'Colombia',
      _country: { extension: [extensionCountryCode('170', 'Colombia')] },
    },
  ],
} satisfies Patient;
const ana: Patient = {
  ...medellinResident,
  id: 'patient-01jgfjjz00e008000000000001',
  identifier: [documentIdentifier({ documentType: 'CC', documentNumber: '1020304050' })],
  name: [personName({ given: ['Ana', 'María'], family: ['Rojas', 'Díaz'] })],
  gender: 'female',
  _gender: { extension: [extensionBiologicalGender('02')] },
  birthDate: '1985-03-14',
};
/** Nobody wrote down when he was born. */
const luis: Patient = {
  ...medellinResident,
  id: 'patient-01jgfjjz00e008000000000002',
  identifier: [documentIdentifier({ documentType: 'CC', documentNumber: '1050403020' })],
  name: [personName({ given: ['Luis'], family: ['Mora', 'Peña'] })],
  gender: 'male',
  _gender: { extension: [extensionBiologicalGender('01')] },
};

/** A visit to Laura for an upset stomach, on the first of December. `number` ends the id of each record. */
const createEncounter = (patient: Patient, number: 1 | 2) => {
  const suffix = `01jgfjjz00e00800000000000${number}`;
  const subject = createReference(patient);
  const gastroenteritis: Condition = {
    resourceType: 'Condition',
    id: `condition-${suffix}`,
    clinicalStatus: { coding: [{ system: `${HL7}/condition-clinical`, code: 'active' }] },
    verificationStatus: { coding: [{ system: `${HL7}/condition-ver-status`, code: 'confirmed' }] },
    code: {
      coding: [Icd10.coding('A09.9', 'Gastroenteritis y colitis de origen no especificado')],
      text: 'Gastroenteritis',
    },
    subject,
  };
  const encounter: Encounter = {
    resourceType: 'Encounter',
    id: `encounter-${suffix}`,
    status: 'finished',
    class: { system: `${HL7}/v3-ActCode`, code: 'AMB' },
    type: [{ coding: [ColombianTechModality.coding('01')] }, { coding: [EntornoAtencion.coding('05')] }],
    serviceType: { coding: [Cups.coding('890201', 'CONSULTA DE PRIMERA VEZ POR MEDICINA GENERAL')] },
    subject,
    participant: [
      {
        type: [{ coding: [{ system: `${HL7}/v3-ParticipationType`, code: 'ATND' }] }],
        individual: createReference(laura),
      },
    ],
    period: { start: '2026-12-01T10:00:00-05:00', end: '2026-12-01T10:30:00-05:00' },
    reasonCode: [{ coding: [RIPSCausaExternaVersion2.coding('38')] }],
    diagnosis: [
      {
        extension: [extensionDiagnosisType('02')],
        condition: createReference(gastroenteritis),
        use: { coding: [ColombianDiagnosisRole.coding('8319008')] },
        rank: 1,
      },
    ],
    location: [{ location: createReference(office) }],
    serviceProvider: createReference(clinic),
  };
  const penicillin: AllergyIntolerance = {
    resourceType: 'AllergyIntolerance',
    id: `allergy-intolerance-${suffix}`,
    clinicalStatus: { coding: [{ system: `${HL7}/allergyintolerance-clinical`, code: 'active' }] },
    verificationStatus: {
      coding: [{ system: `${HL7}/allergyintolerance-verification`, code: 'confirmed' }],
    },
    code: { coding: [TipoAlergia.coding('01')], text: 'Penicilina' },
    patient: subject,
  };
  const dischargeSummary: DocumentReference = {
    resourceType: 'DocumentReference',
    id: `document-reference-${suffix}`,
    masterIdentifier: { system: `${MINISTRY}/NamingSystem/EPI`, value: `EPI-${number}` },
    status: 'current',
    subject,
    date: '2026-12-01T15:30:00Z',
    author: [createReference(clinic)],
    // The PDF, in base64.
    content: [{ attachment: { data: 'SW52ZW50ZWQ=', title: 'Epicrisis' } }],
    context: { encounter: [createReference(encounter)] },
  };
  return {
    organizationId: 'org_example',
    documentId: `composition-${suffix}`,
    signedAt: '2026-12-01T10:30:00-05:00',
    sentAt: '2026-12-01T10:31:00-05:00',
    patient,
    encounter,
    practitioner: laura,
    clinic,
    insurer,
    office,
    conditions: [gastroenteritis],
    allergies: [penicillin],
    dischargeSummary,
  };
};

export const inventedEncounters = [createEncounter(ana, 1), createEncounter(luis, 2)];
