/** One record, written as Colombia, the United States and any other country ask for it. Everything is invented. */
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vite-plus/test';

import {
  Bundle,
  colombianInsurer,
  extensionOf,
  ICD_11,
  Patient,
  referenceTo,
  resourceFrom,
  toDocument,
  toProfile,
} from '../../../src/fhir';
import type {
  CompositionSection,
  Encounter,
  MedicationRequest,
  Organization,
  ServiceRequest,
} from '../../../src/fhir';
import {
  AmbulatoryRDA,
  CareDeliveryOrganizationRDA,
  ConditionRDA,
  EmergencyRDA,
  EncounterAmbulatoryRDA,
  ExtensionDiagnosisType,
  ExtensionPatientDisability,
  HealthBenefitPlanAdminOrganizationRDA,
  MedicationRequestRDA,
  PatientRDA,
  ServiceRequestRDA,
} from '../../../src/fhir/guides/colombia';
import { PatientIPS, SummaryIPS } from '../../../src/fhir/guides/international';
import { UsCorePatient } from '../../../src/fhir/guides/united-states';
import {
  clinic,
  CLINIC,
  composition,
  consultation,
  dengue,
  DENGUE,
  DOCUMENT,
  ENCOUNTER,
  epicrisis,
  everything,
  gastroenteritis,
  GASTROENTERITIS,
  insurer,
  INSURER,
  patient,
  PATIENT,
  penicillin,
  practitioner,
  WEIGHT,
  weight,
} from './record';

const RDA = 'https://fhir.minsalud.gov.co/rda';
const url = 'https://api.acme.example/fhir';
const timestamp = '2026-12-01T15:31:00Z';
const parts = { id: DOCUMENT, url, timestamp, composition, resources: everything };

/** The clinic with what the Ministry also asks of a provider. */
const registered: Organization = {
  ...clinic,
  type: [
    { coding: [{ system: `${RDA}/CodeSystem/ColombianProviderClass`, code: 'IPS' }] },
    ...(clinic.type ?? []),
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

describe('a resource as a guide asks for it', () => {
  it('writes the patient of the RDA with nothing missing', () => {
    const { resource, missing, leftOut } = toProfile(PatientRDA, patient);
    expect(missing).toStrictEqual([]);
    expect(leftOut).toStrictEqual(['Patient.extension[3]', 'Patient.telecom']);
    expect(Value.Check(Patient, resource)).toBe(true);
    expect(resource).toMatchObject({
      meta: { profile: [`${RDA}/StructureDefinition/PatientRDA`] },
      identifier: [{ id: 'NationalPersonIdentifier-0', value: '1020304050' }],
      name: [
        {
          _family: {
            extension: [
              { url: `${RDA}/StructureDefinition/ExtensionFathersFamilyName`, valueString: 'Rojas' },
              { url: `${RDA}/StructureDefinition/ExtensionMothersFamilyName`, valueString: 'Díaz' },
            ],
          },
        },
      ],
      address: [{ id: 'HomeAddress-0' }],
    });
  });

  it('does not change the resource it is given', () => {
    const before = structuredClone(patient);
    toProfile(PatientRDA, patient);
    expect(patient).toStrictEqual(before);
  });

  it('says by its place what nobody said', () => {
    const { missing } = toProfile(PatientRDA, { resourceType: 'Patient', gender: 'female' });
    expect(missing).toStrictEqual([
      'Patient.extension:ExtensionPatientNationality',
      'Patient.extension:ExtensionPatientEthnicity',
      'Patient.extension:ExtensionPatientDisability',
      'Patient.identifier',
      'Patient.active',
      'Patient.name:OfficialPatientName',
      'Patient.gender.extension:ExtensionBiologicalGender',
      'Patient.birthDate',
      'Patient.address:HomeAddress',
    ]);
  });

  it('asks for what a source left blank, and keeps the mark', () => {
    const blank = resourceFrom(Patient, { ...patient, birthDate: '' }, { extensionUrl: `${url}/` });
    const marked = { ...blank, _birthDate: { extension: [{ url: ABSENT, valueCode: 'unknown' }] } };
    const { resource, missing } = toProfile(PatientRDA, marked as Patient);
    expect(missing).toStrictEqual(['Patient.birthDate']);
    expect(resource).toHaveProperty('_birthDate.extension[0].url', ABSENT);
  });

  it('names a code of ICD-11 as the guide does', () => {
    const { resource } = toProfile(ConditionRDA, gastroenteritis);
    expect(resource.code?.coding?.map(({ system }) => system)).toStrictEqual([
      'http://hl7.org/fhir/sid/icd-10',
      'http://hl7.org/fhir/sid/icd-11',
    ]);
    expect(gastroenteritis.code?.coding?.[1]?.system).toBe(ICD_11);
  });

  it('writes the names and the ids that the guide gives', () => {
    const { resource, missing } = toProfile(EncounterAmbulatoryRDA, consultation);
    expect(missing).toStrictEqual([]);
    expect(resource).toMatchObject({
      class: { code: 'AMB', display: 'ambulatory' },
      participant: [{ id: 'AttenderPhysician' }],
      diagnosis: [{ id: 'MainDiagnosis', use: { coding: [{ display: 'diagnóstico primario' }] } }],
    });
  });

  it('never writes the value of the guide over another that was said', () => {
    const stopped: MedicationRequest = {
      resourceType: 'MedicationRequest',
      status: 'stopped',
      intent: 'order',
      medicationCodeableConcept: { text: 'Amoxicilina' },
      subject: referenceTo('Patient', PATIENT),
    };
    const { resource, missing, leftOut } = toProfile(MedicationRequestRDA, stopped);
    expect(resource).not.toHaveProperty('status');
    expect(missing).toContain('MedicationRequest.status');
    expect(leftOut).toContain('MedicationRequest.status');
  });

  it('asks for the status, which changes what the rest means', () => {
    const { status: _, ...unsaid } = consultation;
    const { resource, missing } = toProfile(EncounterAmbulatoryRDA, unsaid as Encounter);
    expect(missing).toStrictEqual(['Encounter.status']);
    expect(resource).not.toHaveProperty('status');
  });

  it('asks about a condition that is over, which the guide would send as one that is not', () => {
    expect(toProfile(ConditionRDA, dengue).missing).toContain('Condition.clinicalStatus');
  });

  it('writes the same patient for the United States and for any country', () => {
    for (const profile of [UsCorePatient, PatientIPS]) {
      const { resource, missing } = toProfile(profile, patient);
      expect(missing).toStrictEqual([]);
      expect(resource.telecom).toStrictEqual(patient.telecom);
      expect(JSON.stringify(resource)).not.toContain('acme.example');
      expect(resource.meta).toStrictEqual({ profile: [profile.url] });
    }
  });

  it('tells an insurer from a provider', () => {
    expect(toProfile(HealthBenefitPlanAdminOrganizationRDA, insurer).missing).toStrictEqual([]);
    expect(toProfile(CareDeliveryOrganizationRDA, registered).missing).toStrictEqual([]);
    expect(toProfile(CareDeliveryOrganizationRDA, insurer).missing).not.toStrictEqual([]);
  });
});

const ABSENT = 'http://hl7.org/fhir/StructureDefinition/data-absent-reason';

describe('an extension of a guide', () => {
  it('takes the system and the name of its code from the guide', () => {
    expect(extensionOf(ExtensionPatientDisability, '08')).toStrictEqual({
      url: `${RDA}/StructureDefinition/ExtensionPatientDisability`,
      valueCoding: {
        system: `${RDA}/CodeSystem/ColombianDisabilityClassification`,
        code: '08',
        display: 'Sin discapacidad',
      },
    });
    expect(extensionOf(ExtensionDiagnosisType, '02')).toMatchObject({
      valueCoding: { code: '02', display: 'Confirmado Nuevo' },
    });
  });
});

/** The sections of the first page of a document. */
const sectionsIn = ({ entry = [] }: Bundle): CompositionSection[] => {
  const [first] = entry;
  return first?.resource?.resourceType === 'Composition' ? (first.resource.section ?? []) : [];
};

describe('a document as a guide asks for it', () => {
  const empty = {
    sectionHistoryOfOccupation: 'nilknown',
    sectionAttendanceAllowance: 'nilknown',
    sectionMedications: 'nilknown',
    sectionRiskFactors: 'nilknown',
    sectionServiceRequests: 'nilknown',
  } as const;
  const complete = {
    ...parts,
    empty,
    resources: everything.map((resource) => (resource === clinic ? registered : resource)),
  };

  it('writes the RDA of a consultation with nothing missing', () => {
    const { document, missing, leftOut } = toDocument(AmbulatoryRDA, complete);
    expect(missing).toStrictEqual([]);
    expect(leftOut).toContain(`Observation/${WEIGHT}`);
    expect(Value.Check(Bundle, document)).toBe(true);
    const { entry: [first, second] = [], ...bundle } = document;
    expect(bundle).toStrictEqual({
      resourceType: 'Bundle',
      id: DOCUMENT,
      identifier: { system: `${RDA}/NamingSystem/identifier-RDA`, value: DOCUMENT },
      type: 'document',
      timestamp,
    });
    expect(first).toMatchObject({
      fullUrl: `${url}/Composition/${DOCUMENT}`,
      resource: {
        type: { coding: [{ code: '51845-6' }] },
        subject: { reference: `Patient/${PATIENT}` },
        encounter: { reference: `Encounter/${ENCOUNTER}` },
        custodian: { reference: `Organization/${CLINIC}` },
      },
    });
    expect(second?.fullUrl).toBe(`${url}/Patient/${PATIENT}`);
  });

  it('puts each resource in its section, and the patient in none', () => {
    const { document } = toDocument(AmbulatoryRDA, complete);
    const [first] = document.entry ?? [];
    expect(first?.resource).toHaveProperty('section.length', 9);
    expect(first?.resource).toHaveProperty('section[0].entry', [{ reference: `Organization/${INSURER}` }]);
    expect(first?.resource).toHaveProperty('section[1].emptyReason.coding[0].display', 'Nil Known');
    expect(first?.resource).toHaveProperty('section[1].text.div', expect.stringContaining('Nil Known'));
  });

  it('asks why a section has nothing', () => {
    const { missing } = toDocument(AmbulatoryRDA, { ...complete, empty: {} });
    expect(missing).toStrictEqual(Object.keys(empty).map((name) => `Composition.section:${name}`));
  });

  it('leaves out whole what would mean another thing, and asks for it when another names it', () => {
    const { document, missing, leftOut } = toDocument(AmbulatoryRDA, complete);
    expect(JSON.stringify(document)).not.toContain(DENGUE);
    expect(leftOut).toContain(`Condition/${DENGUE}.clinicalStatus`);
    expect(missing).toStrictEqual([]);
    const over = { ...dengue, id: GASTROENTERITIS };
    const resources = complete.resources.map((held) => (held === gastroenteritis ? over : held));
    const without = toDocument(AmbulatoryRDA, { ...complete, resources });
    expect(without.missing).toContain(`Condition/${GASTROENTERITIS}`);
  });

  it('asks which of two profiles a resource is of', () => {
    const request: ServiceRequest = {
      resourceType: 'ServiceRequest',
      id: 'request',
      status: 'active',
      intent: 'order',
      code: { text: 'Hemograma' },
      subject: referenceTo('Patient', PATIENT),
    };
    const writtenWith = (held: ServiceRequest) =>
      toDocument(EmergencyRDA, { ...complete, resources: [...complete.resources, held] });
    expect(writtenWith(request).missing).toContain('ServiceRequest/request.meta.profile');
    const said = { ...request, meta: { profile: [ServiceRequestRDA.url] } };
    expect(writtenWith(said).missing).not.toContain('ServiceRequest/request.meta.profile');
  });

  it('knows a prescription from what was given by what each says', () => {
    const prescribed: MedicationRequest = {
      resourceType: 'MedicationRequest',
      id: 'request',
      status: 'active',
      intent: 'order',
      medicationCodeableConcept: { text: 'Amoxicilina' },
      subject: referenceTo('Patient', PATIENT),
    };
    const { document } = toDocument(EmergencyRDA, {
      ...complete,
      resources: [...complete.resources, prescribed],
    });
    const held = document.entry?.find(({ resource }) => resource?.resourceType === 'MedicationRequest');
    expect(held?.resource?.meta?.profile).toStrictEqual([MedicationRequestRDA.url]);
  });

  it('writes the summary for any country, with a text that a person can read', () => {
    const { document, missing } = toDocument(SummaryIPS, {
      ...parts,
      empty: { sectionMedications: 'notasked' },
    });
    expect(missing).toStrictEqual([]);
    expect(Value.Check(Bundle, document)).toBe(true);
    expect(document.identifier).toStrictEqual({
      system: 'urn:ietf:rfc:3986',
      value: `urn:uuid:${DOCUMENT}`,
    });
    const sections = sectionsIn(document);
    expect(sections.map(({ title }) => title)).toStrictEqual([
      'Problems',
      'Allergies',
      'Medications',
      'Past Problems',
      'Vital Signs',
    ]);
    expect(sections[0]?.text?.div).toContain('<li>Gastroenteritis</li>');
    expect(sections[2]?.text?.div).toContain('<li>Not Asked</li>');
  });

  it('keeps the section the clinic chose', () => {
    const chosen = {
      title: 'Lo que ya pasó',
      code: { coding: [{ system: 'http://loinc.org', code: '11348-0' }] },
      entry: [referenceTo('Condition', GASTROENTERITIS)],
    };
    const { document } = toDocument(SummaryIPS, {
      ...parts,
      composition: { ...composition, section: [chosen] },
    });
    const section = sectionsIn(document);
    expect(section.find(({ title }) => title === chosen.title)?.entry).toHaveLength(2);
    expect(section.map(({ title }) => title)).not.toContain('Problems');
  });

  it('writes the text of a section with no markup of a record in it', () => {
    const named = { ...penicillin, code: { text: '<script>alert("x")</script> & more' } };
    const { document } = toDocument(SummaryIPS, {
      ...parts,
      resources: [patient, practitioner, named],
    });
    expect(JSON.stringify(document.entry?.[0])).toContain('&lt;script&gt;');
    expect(JSON.stringify(document.entry?.[0])).not.toContain('<script>');
  });

  it('asks for the author, the patient and the epicrisis that nobody gave', () => {
    const { missing } = toDocument(AmbulatoryRDA, {
      id: DOCUMENT,
      url,
      composition: { status: 'final', date: timestamp, title: 'Consulta' },
      resources: [weight],
    });
    expect(missing).toStrictEqual(
      expect.arrayContaining([
        'Composition.subject',
        'Composition.author',
        'PatientRDA',
        'PractitionerRDA',
        'DocumentReferenceEPIRDA',
      ])
    );
    expect(epicrisis.resourceType).toBe('DocumentReference');
    expect(colombianInsurer({ name: 'EPS Ejemplo' }).display).toBe('EPS Ejemplo');
  });
});
