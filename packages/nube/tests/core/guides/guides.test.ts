import { describe, expect, it } from 'bun:test';

/**
 * One record, written as Colombia, the United States and any other country ask for it. Everything is
 * invented.
 */
import type { StaticDecode, TSchema } from 'typebox';
import { Value } from 'typebox/value';

import {
  ABSENT as NO_PLACE,
  Bundle,
  defineProfile,
  fixed,
  guideIssues,
  guideOmissions,
  Icd11,
  Patient,
  payerReference,
  readResource,
  RecordIncompleteError,
  referenceTo,
  REQUIRED,
} from '../../../src/fhir';
import type {
  Composition,
  CompositionSection,
  Condition,
  Encounter,
  FhirSchema,
  MedicationRequest,
  ServiceRequest,
} from '../../../src/fhir';
import {
  AmbulatoryRDA,
  CareDeliveryOrganizationRDA,
  ConditionRDA,
  EmergencyRDA,
  EncounterAmbulatoryRDA,
  EntornoAtencion,
  extensionDiagnosisType,
  extensionDischargeDisposition,
  extensionPatientDisability,
  HealthBenefitPlanAdminOrganizationRDA,
  HospitalizationRDA,
  MedicationRequestRDA,
  PatientRDA,
  PatientStatementRDA,
} from '../../../src/fhir/guides/colombia';
import { PatientIPS, SummaryIPS } from '../../../src/fhir/guides/international';
import {
  extensionUsCoreIndividualSex,
  extensionUsCoreRace,
  UsCorePatient,
} from '../../../src/fhir/guides/united-states';
import {
  CLINIC,
  consultation,
  dengue,
  DOCUMENT,
  gastroenteritis,
  insurer,
  OFFICE,
  PATIENT,
  patient,
  penicillin,
  practitioner,
  registered,
  summary,
  visit,
} from './record';
import { emergency, hospitalization, statement } from './stays';

const RDA = 'https://fhir.minsalud.gov.co/rda';
const ABSENT = 'http://hl7.org/fhir/StructureDefinition/data-absent-reason';

/** What keeps a record from going out, by its place. */
const stopping = <S extends TSchema>(schema: S, said: StaticDecode<S>): string[] =>
  guideIssues(schema, said).map(({ code, path }) => `${code} ${path}`);
/** The JSON of a resource, which stays one of its type. */
const written = <R>(schema: FhirSchema<R>, said: R): R =>
  Value.Encode(schema as unknown as TSchema, said) as R;

it('takes the same visit for another country, and says what it has no place for', () => {
  const abroad: SummaryIPS = { ...visit, url: 'https://api.acme.example/fhir', medications: 'notasked' };
  expect(stopping(SummaryIPS, abroad)).toStrictEqual([]);
  expect(guideOmissions(SummaryIPS, abroad)).toContain('/payers');
  // @ts-expect-error The RDA links by id, and has no address.
  const withAddress: AmbulatoryRDA = { ...visit, url: 'https://api.acme.example/fhir' };
  expect(guideOmissions(AmbulatoryRDA, withAddress)).toContain('/url');
});

describe('a resource as a guide asks for it', () => {
  it('writes the patient of the RDA with nothing missing', () => {
    expect(stopping(PatientRDA, patient)).toStrictEqual([]);
    expect(guideOmissions(PatientRDA, patient)).toStrictEqual(['/extension/3', '/telecom']);
    const resource = written(PatientRDA, patient);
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
    written(PatientRDA, patient);
    expect(patient).toStrictEqual(before);
  });

  it('writes again what it wrote', () => {
    const once = written(PatientRDA, patient);
    expect(written(PatientRDA, once)).toStrictEqual(once);
  });

  it('says each thing that nobody said, by its place', () => {
    expect(guideIssues(PatientRDA, { resourceType: 'Patient', gender: 'female' })).toStrictEqual(
      [
        ['/extension', 'must have ExtensionPatientNationality'],
        ['/extension', 'must have ExtensionPatientEthnicity'],
        ['/extension', 'must have ExtensionPatientDisability'],
        ['/identifier', 'must be present'],
        ['/active', 'must be present'],
        ['/name', 'must have OfficialPatientName'],
        ['/_gender/extension', 'must have ExtensionBiologicalGender'],
        ['/birthDate', 'must be present'],
        ['/address', 'must have HomeAddress'],
      ].map(([path = '', message = '']) => ({ code: 'MISSING', path, message })),
    );
  });

  it('refuses a value that FHIR does not take', () => {
    expect(guideIssues(PatientRDA, { ...patient, birthDate: 'yesterday' })).toContainEqual(
      expect.objectContaining({ code: 'INVALID', path: '/birthDate' }),
    );
    expect(() => written(PatientRDA, { ...patient, birthDate: 'yesterday' })).toThrow(RecordIncompleteError);
  });

  it('asks for what a source left blank, though it says why', () => {
    const blank = readResource(
      Patient,
      { ...patient, birthDate: '' },
      { extensionUrl: 'https://api.acme.example/fhir/' },
    );
    const marked = { ...blank, _birthDate: { extension: [{ url: ABSENT, valueCode: 'unknown' }] } };
    expect(stopping(PatientRDA, marked as Patient)).toStrictEqual(['MISSING /birthDate']);
  });

  it('names a code of ICD-11 as the guide does', () => {
    const { code } = written(ConditionRDA, gastroenteritis);
    expect(code?.coding?.map(({ system }) => system)).toStrictEqual([
      'http://hl7.org/fhir/sid/icd-10',
      'http://hl7.org/fhir/sid/icd-11',
    ]);
    expect(gastroenteritis.code?.coding?.[1]?.system).toBe(Icd11.system);
  });

  it('writes the names and the ids that the guide gives', () => {
    expect(written(EncounterAmbulatoryRDA, consultation)).toMatchObject({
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
    expect(stopping(MedicationRequestRDA, stopped)).toContain('INVALID /status');
  });

  it('asks for the status, which changes what the rest means', () => {
    const { status: _, ...unsaid } = consultation;
    expect(stopping(EncounterAmbulatoryRDA, unsaid as Encounter)).toStrictEqual(['MISSING /status']);
  });

  it('refuses a condition that is over, which the guide would send as one that is not', () => {
    expect(stopping(ConditionRDA, dengue)).toStrictEqual(['INVALID /clinicalStatus']);
  });

  it('writes the same patient for the United States and for any country', () => {
    for (const profile of [UsCorePatient, PatientIPS]) {
      expect(stopping(profile, patient)).toStrictEqual([]);
      const resource = written(profile, patient);
      expect(resource.telecom).toStrictEqual(patient.telecom);
      expect(JSON.stringify(resource)).not.toContain('acme.example');
      expect(resource.meta?.profile).toHaveLength(1);
    }
  });

  it('asks what a profile of your own does', () => {
    const system = 'https://registry.example.com/patients';
    const url = 'https://registry.example.com/fhir/StructureDefinition/RegistryPatient';
    const RegistryPatient = defineProfile(Patient, {
      name: 'RegistryPatient',
      url,
      parts: {
        identifier: { list: true, min: 1, parts: { system: fixed(system), value: REQUIRED } },
        birthDate: REQUIRED,
        photo: NO_PLACE,
      },
    });
    const ana: Patient = {
      resourceType: 'Patient',
      identifier: [{ value: '42' }],
      birthDate: '1990-04-02',
      photo: [{ url: 'https://photos.example.com/42' }],
    };
    expect(Value.Encode(RegistryPatient, ana)).toStrictEqual({
      resourceType: 'Patient',
      meta: { profile: [url] },
      identifier: [{ system, value: '42' }],
      birthDate: '1990-04-02',
    });
    expect(guideOmissions(RegistryPatient, ana)).toStrictEqual(['/photo']);
    expect(guideIssues(RegistryPatient, { resourceType: 'Patient' }).map(({ path }) => path)).toStrictEqual([
      '/identifier',
      '/birthDate',
    ]);
  });

  it('tells an insurer from a provider', () => {
    expect(stopping(HealthBenefitPlanAdminOrganizationRDA, insurer)).toStrictEqual([]);
    expect(stopping(CareDeliveryOrganizationRDA, registered)).toStrictEqual([]);
    expect(stopping(CareDeliveryOrganizationRDA, insurer)).not.toStrictEqual([]);
  });
});

describe('an extension of a guide', () => {
  it('takes the system and the name of its code from the guide', () => {
    expect(extensionPatientDisability('08')).toStrictEqual({
      url: `${RDA}/StructureDefinition/ExtensionPatientDisability`,
      valueCoding: {
        system: `${RDA}/CodeSystem/ColombianDisabilityClassification`,
        code: '08',
        display: 'Sin discapacidad',
      },
    });
    expect(extensionDiagnosisType('02')).toMatchObject({
      valueCoding: { code: '02', display: 'Confirmado Nuevo' },
    });
    // @ts-expect-error -- the guide lists its codes, and this is none of them.
    extensionPatientDisability('8');
    expect(extensionUsCoreIndividualSex('248152002', 'Female')).toHaveProperty(
      'valueCoding.code',
      '248152002',
    );
  });

  it('takes each part of one that has several, by its name', () => {
    expect(
      extensionDischargeDisposition({
        DispositionCode: '02',
        ReferenceOrganization: referenceTo('Organization', CLINIC),
      }).extension,
    ).toStrictEqual([
      {
        url: 'DispositionCode',
        valueCoding: {
          system: `${RDA}/CodeSystem/CondicionyDestinoUsuarioEgreso`,
          code: '02',
          display: 'PACIENTE MUERTO',
        },
      },
      { url: 'ReferenceOrganization', valueReference: referenceTo('Organization', CLINIC) },
    ]);
    const white = { system: 'urn:oid:2.16.840.1.113883.6.238', code: '2106-3', display: 'White' };
    const race = extensionUsCoreRace({ ombCategory: [white], text: 'White' });
    expect(stopping(UsCorePatient, { ...patient, extension: [race] })).toStrictEqual([]);
    // @ts-expect-error -- the guide asks for the text of a race too.
    extensionUsCoreRace({ ombCategory: [white] });
  });
});

/** The sections of the first page of a document. */
const listSections = ({ entry = [] }: Bundle): CompositionSection[] => {
  const [first] = entry;
  return first?.resource?.resourceType === 'Composition' ? (first.resource.section ?? []) : [];
};

describe('a document as a guide asks for it', () => {
  it('writes the RDA of a consultation with nothing missing', () => {
    expect(stopping(AmbulatoryRDA, visit)).toStrictEqual([]);
    const document = Value.Encode(AmbulatoryRDA, visit);
    expect(Value.Check(Bundle, document)).toBe(true);
    const { entry: [first, second] = [], ...bundle } = document;
    expect(bundle).toStrictEqual({
      resourceType: 'Bundle',
      id: DOCUMENT,
      identifier: { system: `${RDA}/NamingSystem/identifier-RDA`, value: DOCUMENT },
      type: 'document',
      timestamp: '2026-12-01T15:31:00Z',
    });
    expect(first).toMatchObject({
      resource: {
        type: { coding: [{ code: '51845-6' }] },
        date: '2026-12-01T10:30:00-05:00',
        id: 'Composition-0',
        subject: { reference: '#CC-1020304050' },
        encounter: { reference: '#Encounter-0' },
        author: [{ reference: '#CC-52000111' }],
        custodian: { reference: '#0500100000' },
      },
    });
    expect(second).not.toHaveProperty('fullUrl');
    expect(document.entry?.map(({ resource }) => resource?.resourceType)).toStrictEqual([
      'Composition',
      'Patient',
      'Encounter',
      'Practitioner',
      'Organization',
      'Organization',
      'AllergyIntolerance',
      'Condition',
      'DocumentReference',
      'Location',
    ]);
  });

  it.each([
    ['an emergency', EmergencyRDA, emergency, 13],
    ['a stay in the hospital', HospitalizationRDA, hospitalization, 12],
    ['what a patient says of their health', PatientStatementRDA, statement, 4],
  ] as [string, TSchema, unknown, number][])('writes the RDA of %s', (_name, schema, said, sections) => {
    expect(stopping(schema, said)).toStrictEqual([]);
    const document = Value.Encode(schema, said) as Bundle;
    expect(Value.Check(Bundle, document)).toBe(true);
    expect(listSections(document)).toHaveLength(sections);
    // Everything it points to goes with it.
    const ids = new Set(document.entry?.map(({ resource }) => `#${resource?.id}`));
    const links = JSON.stringify(document).matchAll(/"reference":"(#[^"]+)"/gv);
    expect([...links].filter(([, link = '']) => !ids.has(link))).toStrictEqual([]);
  });

  // HL7's validator says the same of each, with the files of the Ministry's guide.
  it.each([
    ['an hour ago', '2026-12-01T15:00:00-05:00', '2026-12-01T16:00:00-05:00', []],
    ['days ago, with no hour', '2026-11-28', '2026-11-28', []],
    ['a year ago to the day', '2025-12-01', '2026-11-28', []],
    ['more than a year ago', '2025-11-30', '2026-11-28', ['start']],
    ['not over yet', '2026-12-01T16:00:00-05:00', '2026-12-01T22:00:00-05:00', ['end']],
    ['to come', '2026-12-05', '2026-12-06', ['start', 'end']],
    // It is the next day in UTC already.
    ['of today, with no hour', '2026-12-01', '2026-12-01', ['start', 'end']],
    ['over before it starts', '2026-11-29', '2026-11-28', ['end']],
    ['with an hour at one end alone', '2026-11-28', '2026-11-28T10:00:00-05:00', ['end']],
    ['of a month', '2026-11', '2026-11', ['start', 'end']],
  ])('says what the RDA does not take of a visit %s', (_name, start, end, refused) => {
    const said = (path: string, document: TSchema, held: object): void => {
      const issues = guideIssues(document, { ...held, timestamp: '2026-12-01T20:30:00-05:00' });
      expect(issues.map((issue) => `${issue.code} ${issue.path}`)).toStrictEqual(
        refused.map((name) => `INVALID ${path}/${name}`),
      );
    };
    const period = { start, end };
    said('/encounter/period', AmbulatoryRDA, { ...visit, encounter: { ...consultation, period } });
    const [event] = statement.event ?? [];
    said('/event/0/period', PatientStatementRDA, { ...statement, event: [{ ...event, period }] });
  });

  it('counts the year of a visit from now, or from the moment that the document was put together', () => {
    const period = { start: '2020-03-02T10:00:00-05:00', end: '2020-03-02T10:30:00-05:00' };
    const old: AmbulatoryRDA = { ...visit, encounter: { ...consultation, period } };
    const { timestamp: _, ...unsent } = old;
    expect(guideIssues(AmbulatoryRDA, unsent).map(({ path }) => path)).toStrictEqual([
      '/encounter/period/start',
      '/encounter/period/end',
    ]);
    // One that was sent then, and an encounter alone, read the same years later.
    expect(guideIssues(AmbulatoryRDA, { ...old, timestamp: '2020-03-02T15:31:00Z' })).toStrictEqual([]);
    expect(guideIssues(EncounterAmbulatoryRDA, old.encounter)).toStrictEqual([]);
    const backwards = { ...consultation, period: { start: period.end, end: period.start } };
    expect(guideIssues(EncounterAmbulatoryRDA, backwards).map(({ path }) => path)).toStrictEqual([
      '/period/end',
    ]);
  });

  it('takes the ids of defineId, which FHIR would not, and its references with them', () => {
    const renamed = JSON.parse(
      JSON.stringify(visit).replaceAll(PATIENT, 'patient_01jfw8c3'),
    ) as AmbulatoryRDA;
    const document = Value.Encode(AmbulatoryRDA, { ...renamed, id: 'care_summary_1', language: 'es-CO' });
    expect(document).toMatchObject({
      id: 'care-summary-1',
      language: 'es-CO',
      identifier: { value: 'care_summary_1' },
    });
    expect(JSON.stringify(document)).not.toContain('01jfw8c3');
    // The address of the IPS is one that others ask for, so it goes as it is or not at all.
    const elsewhere: SummaryIPS = {
      ...renamed,
      url: 'https://api.acme.example/fhir',
      medications: 'notasked',
    };
    expect(stopping(SummaryIPS, elsewhere)).toStrictEqual(['INVALID /patient/id']);
  });

  it('names each resource as the manual of the Ministry does, whatever its id is in your database', () => {
    const second: Condition = { ...gastroenteritis, id: 'condition_2' };
    const { entry = [] } = Value.Encode(AmbulatoryRDA, { ...visit, problems: [gastroenteritis, second] });
    const listIds = (type: string) =>
      entry.flatMap(({ resource }) => (resource?.resourceType === type ? [resource.id] : []));
    expect(listIds('Composition')).toStrictEqual(['Composition-0']);
    expect(listIds('Patient')).toStrictEqual(['CC-1020304050']);
    expect(listIds('Practitioner')).toStrictEqual(['CC-52000111']);
    expect(listIds('Organization')).toStrictEqual(['0500100000', 'EPS000']);
    expect(listIds('Location')).toStrictEqual(['0500100000-01']);
    expect(listIds('Condition')).toStrictEqual(['Condition-0', 'Condition-1']);
    // Two of one registry number would be one to whoever reads it.
    const same = { ...insurer, id: 'another' };
    expect(stopping(AmbulatoryRDA, { ...visit, payers: [insurer, same] })).toStrictEqual([
      'INVALID /payers/1/identifier',
    ]);
  });

  it('takes the date as code has it', () => {
    const { date: _, ...undated } = visit;
    const date = Temporal.Instant.from('2026-12-01T15:30:00Z');
    expect(Value.Encode(AmbulatoryRDA, { ...undated, date }).entry?.[0]?.resource).toHaveProperty(
      'date',
      '2026-12-01T15:30:00Z',
    );
  });

  it('puts each resource in its section, and in an empty one what the manual of the Ministry fixes', () => {
    const sections = listSections(Value.Encode(AmbulatoryRDA, visit));
    expect(sections).toHaveLength(9);
    expect(sections[0]?.entry).toStrictEqual([{ reference: '#EPS000' }]);
    expect(sections[1]).not.toHaveProperty('entry');
    expect(sections[1]).toMatchObject({
      text: {
        status: 'generated',
        div: '<div xmlns="http://www.w3.org/1999/xhtml">No existen elementos conocidos para esta lista y/o el paciente no declara información</div>',
      },
      emptyReason: {
        coding: [
          {
            system: 'http://terminology.hl7.org/CodeSystem/list-empty-reason',
            code: 'nilknown',
            display: 'Nil Known',
          },
        ],
      },
    });
  });

  it('goes with the title of the guide, unless the visit has its own', () => {
    const getTitle = (document: Bundle) => (document.entry?.[0]?.resource as Composition).title;
    expect(getTitle(Value.Encode(AmbulatoryRDA, visit))).toBe('RDA Consulta');
    expect(getTitle(Value.Encode(AmbulatoryRDA, { ...visit, title: 'Control' }))).toBe('Control');
    // The guide refuses any other title in this one.
    expect(getTitle(Value.Encode(PatientStatementRDA, { ...statement, title: 'Antecedentes' }))).toBe(
      'Resumen Digital de Atención en Salud - RDA de antecedentes manifestados por el paciente',
    );
    const { title: _, ...untitled } = summary;
    expect(getTitle(Value.Encode(SummaryIPS, untitled))).toBe('International Patient Summary');
  });

  it('asks for a section that nobody gave, and for the one that is never empty', () => {
    const { allergies: _, ...unsaid } = visit;
    // @ts-expect-error -- `allergies` is missing.
    expect(guideIssues(AmbulatoryRDA, unsaid)).toStrictEqual([
      { code: 'MISSING', path: '/allergies', message: 'must be a list, empty when there is none' },
    ]);
    expect(guideIssues(AmbulatoryRDA, { ...visit, allergies: [] })).toStrictEqual([]);
    expect(guideIssues(AmbulatoryRDA, { ...visit, addendumDocuments: [] })).toStrictEqual([
      { code: 'MISSING', path: '/addendumDocuments', message: 'must have at least one' },
    ]);
    expect(stopping(AmbulatoryRDA, { ...visit, problems: [] })).toContain('MISSING /problems');
  });

  it('asks why a section is empty when the guide takes several reasons', () => {
    expect(guideIssues(SummaryIPS, { ...summary, allergies: [] })).toStrictEqual([
      {
        code: 'MISSING',
        path: '/allergies',
        message: "must have at least one, or say why it has none: 'nilknown'",
      },
    ]);
    expect(guideIssues(SummaryIPS, { ...summary, allergies: 'nilknown', vitalSigns: [] })).toStrictEqual([]);
  });

  it('refuses a reason for an empty section that the guide does not take', () => {
    const unasked = { ...visit, medications: 'notasked' } as unknown as AmbulatoryRDA;
    expect(stopping(AmbulatoryRDA, unasked)).toContain('INVALID /medications');
  });

  it('reads none of what another system sends', () => {
    expect(() => Value.Decode(AmbulatoryRDA, Value.Encode(AmbulatoryRDA, visit))).toThrow('reads none');
  });

  it('says every thing at once, each where the visit has it', () => {
    const { birthDate: _, ...unborn } = patient;
    const { status: _status, ...unsaid } = consultation;
    const { code: _code, ...uncoded } = penicillin;
    const incomplete = {
      ...visit,
      patient: unborn,
      encounter: unsaid as Encounter,
      allergies: [penicillin, { ...uncoded, id: 'other' }],
      title: '',
    };
    const found = stopping(AmbulatoryRDA, incomplete);
    expect(found).toContain('MISSING /patient/birthDate');
    expect(found).toContain('MISSING /encounter/status');
    expect(found).toContain('MISSING /allergies/1/code');
    expect(found.filter((one) => one.includes('/allergies/0'))).toStrictEqual([]);
  });

  it('refuses what would mean another thing without what the guide does not take', () => {
    expect(stopping(AmbulatoryRDA, { ...visit, problems: [gastroenteritis, dengue] })).toStrictEqual([
      'INVALID /problems/1/clinicalStatus',
    ]);
  });

  it('refuses a resource in a section of others', () => {
    const problems = [penicillin] as unknown as Condition[];
    expect(guideIssues(AmbulatoryRDA, { ...visit, problems })).toContainEqual({
      code: 'INVALID',
      path: '/problems/0',
      message: 'must be ConditionRDA',
    });
  });

  it('asks for what a resource points to, and leaves out what none does', () => {
    const { included: _, ...alone } = visit;
    expect(guideIssues(AmbulatoryRDA, alone)).toContainEqual({
      code: 'MISSING',
      path: '/included',
      message: `must have Location/${OFFICE}`,
    });
    const other = { ...practitioner, id: 'other' };
    expect(
      guideOmissions(AmbulatoryRDA, { ...visit, included: [...(visit.included ?? []), other] }),
    ).toContain('/included/1');
    const ofAnother = { ...gastroenteritis, subject: referenceTo('Patient', 'another') };
    expect(guideIssues(AmbulatoryRDA, { ...visit, problems: [ofAnother] })).toContainEqual({
      code: 'MISSING',
      path: '/included',
      message: 'must have Patient/another',
    });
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
    expect(stopping(AmbulatoryRDA, { ...visit, serviceRequests: [request] })).toContain(
      'MISSING /serviceRequests/0/meta/profile',
    );
    const said = { ...request, meta: { profile: [`${RDA}/StructureDefinition/ServiceRequestRDA`] } };
    expect(stopping(AmbulatoryRDA, { ...visit, serviceRequests: [said] })).not.toContain(
      'MISSING /serviceRequests/0/meta/profile',
    );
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
    const seen = { ...visit, medications: [prescribed], triage: [], proceduresHx: [] };
    const found = guideIssues(EmergencyRDA, seen as unknown as EmergencyRDA);
    expect(found).not.toContainEqual(expect.objectContaining({ path: '/medications/0/meta/profile' }));
  });

  it('writes the summary for any country, with a text that a person can read', () => {
    expect(stopping(SummaryIPS, summary)).toStrictEqual([]);
    const document = Value.Encode(SummaryIPS, summary);
    expect(Value.Check(Bundle, document)).toBe(true);
    expect(document.identifier).toStrictEqual({
      system: 'urn:ietf:rfc:3986',
      value: `urn:uuid:${DOCUMENT}`,
    });
    expect(document.entry?.[1]?.fullUrl).toBe(`https://api.acme.example/fhir/Patient/${PATIENT}`);
    const sections = listSections(document);
    expect(sections.map(({ title }) => title)).toStrictEqual([
      'Problems',
      'Allergies',
      'Medications',
      'Past Problems',
      'Vital Signs',
    ]);
    expect(sections[0]?.text?.div).toContain('<li>Gastroenteritis</li>');
    expect(sections[2]?.text?.div).toBe('<div xmlns="http://www.w3.org/1999/xhtml">Not Asked</div>');
  });

  it('writes the text of a section with no markup of a record in it', () => {
    const named = { ...penicillin, code: { text: '<script>alert("x")</script> & more' } };
    const document = Value.Encode(SummaryIPS, { ...summary, allergies: [named] });
    expect(JSON.stringify(document.entry?.[0])).toContain('&lt;script&gt;');
    expect(JSON.stringify(document.entry?.[0])).not.toContain('<script>');
  });

  it('asks for the author and the patient that nobody gave', () => {
    const { author: _author, patient: _patient, ...unsaid } = visit;
    const found = stopping(AmbulatoryRDA, unsaid as AmbulatoryRDA);
    expect(found).toContain('MISSING /patient');
    expect(found).toContain('MISSING /author');
    expect(payerReference({ country: 'CO', name: 'EPS Ejemplo' }).display).toBe('EPS Ejemplo');
  });
});

describe('a list of codes of a guide', () => {
  it('writes a code with its address and its name, and is the schema of one', () => {
    expect(EntornoAtencion.coding('05')).toStrictEqual({
      system: `${RDA}/CodeSystem/EntornoAtencion`,
      code: '05',
      display: 'Institucional',
    });
    expect([...EntornoAtencion.names.keys()]).toStrictEqual(['01', '02', '03', '04', '05']);
    expect(EntornoAtencion.Code).toHaveProperty('$id', 'EntornoAtencionCode');
    expect(Value.Check(EntornoAtencion.Code, '05')).toBe(true);
    expect(Value.Check(EntornoAtencion.Code, '99')).toBe(false);
  });
});
