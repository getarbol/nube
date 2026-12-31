import { describe, expect, it } from 'bun:test';

/**
 * A FHIR resource out of what a source writes its own way: what fits is in its field and the rest is kept.
 * Everything is invented.
 */
import { Value } from 'typebox/value';

import {
  Appointment,
  Coverage,
  Encounter,
  Observation,
  Patient,
  readResource,
  ServiceRequest,
} from '../../src/fhir';

const FROM = { extensionUrl: 'https://acme.example/fhir/' };
const ABSENT = {
  extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/data-absent-reason', valueCode: 'unknown' }],
};
const subject = { reference: 'Patient/1' };

describe('the facts of a source as a resource', () => {
  it('leaves a resource that is already right as it is', () => {
    const patient = {
      resourceType: 'Patient' as const,
      id: 'ana',
      name: [{ family: 'Rojas', given: ['Ana', 'María'] }],
      birthDate: '1985-03',
      _gender: ABSENT,
    };
    expect(readResource(Patient, patient, FROM)).toStrictEqual(patient);
  });

  it('keeps a repeated primitive extension beside the right given name', () => {
    const given = ['Ana', 'Maria'];
    const name = {
      given,
      _given: [null, { extension: [{ url: 'https://example.test/source', valueString: 'A' }] }],
    };
    const record = readResource(Patient, { name: [name, { given, _given: [null, null] }] }, FROM);
    expect(record.name).toStrictEqual<unknown>([name, { given }]);
    expect(Value.Check(Patient, record)).toBe(true);
  });

  it('keeps a missing given name distinct from the one that follows it', () => {
    const name = { given: [null, 'Maria'], _given: [ABSENT, null] };
    const extraBlanks = { given: [null, null, 'Maria'], _given: [null, ABSENT, null] };
    const record = readResource(Patient, { name: [name, extraBlanks] }, FROM);
    expect(record.name).toStrictEqual<unknown>([name, name]);
    expect(Value.Check(Patient, record)).toBe(true);
    for (const broken of [
      { given: [null, 'Maria'] },
      { given: [null, 'Maria'], _given: [null, ABSENT] },
      { given: ['Maria'], _given: [null] },
      { given: [null], _given: [ABSENT] },
      { given: ['Maria'], _given: [ABSENT, null] },
    ]) {
      expect(Value.Check(Patient, { resourceType: 'Patient', name: [broken] })).toBe(false);
    }
  });

  it('keeps the reason given for a missing required primitive', () => {
    const reason = {
      extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/data-absent-reason', valueCode: 'masked' }],
    };
    const facts = { _status: reason, code: { text: 'Weight' } };
    const partial = readResource(Observation, facts, FROM);
    expect(partial).toStrictEqual({ resourceType: 'Observation', ...facts });
    expect(Value.Check(Observation, partial)).toBe(false);
  });

  it('writes a shorter shape whole', () => {
    const observation = readResource(
      Observation,
      {
        status: 'final',
        subject,
        code: { system: 'http://loinc.org', code: '2345-7' },
        category: 'laboratory',
        value: { value: 90, unit: 'mg/dL' },
        effective: '2026-12-01T10:00:00Z',
        performer: 'Laboratorio Central',
        note: 'Taken fasting',
        identifier: [{ value: 118 }],
      },
      FROM,
    );
    expect(observation).toStrictEqual({
      resourceType: 'Observation',
      status: 'final',
      subject,
      code: { coding: [{ system: 'http://loinc.org', code: '2345-7' }] },
      category: [{ text: 'laboratory' }],
      valueQuantity: { value: 90, unit: 'mg/dL' },
      effectiveDateTime: '2026-12-01T10:00:00Z',
      performer: [{ display: 'Laboratorio Central' }],
      note: [{ text: 'Taken fasting' }],
      identifier: [{ value: '118' }],
    });
    expect(Value.Check(Observation, observation)).toBe(true);
  });

  it.each([
    ['Positive', { valueString: 'Positive' }],
    ['2026-12-01', { valueDateTime: '2026-12-01' }],
    [7.5, { valueQuantity: { value: 7.5 } }],
    [true, { valueBoolean: true }],
    [
      { code: 'POS', display: 'Positive' },
      { valueCodeableConcept: { coding: [{ code: 'POS', display: 'Positive' }] } },
    ],
    [{ start: '2026-12-01' }, { valuePeriod: { start: '2026-12-01' } }],
  ])('finds the field of a choice by its value: %o', (measured, expected) => {
    const facts = { status: 'final', code: 'Glucose', value: measured };
    expect(readResource(Observation, facts, FROM)).toMatchObject(expected);
  });

  it('keeps what FHIR has no field for, under the name the source gave it', () => {
    const { extension } = readResource(
      ServiceRequest,
      {
        status: 'Activo',
        intent: 'order',
        subject,
        'sede de atención': 'Norte',
        pending: 3,
        weight: 1.5,
        urgent: false,
        slots: ['a', 'b'],
        contract: { name: 'EVENTO', year: 2026 },
        area: { code: '04', display: 'Imaging' },
      },
      FROM,
    );
    expect(extension).toStrictEqual([
      { url: 'https://acme.example/fhir/status', valueString: 'Activo' },
      { url: 'https://acme.example/fhir/sede%20de%20atenci%C3%B3n', valueString: 'Norte' },
      { url: 'https://acme.example/fhir/pending', valueInteger: 3 },
      { url: 'https://acme.example/fhir/weight', valueDecimal: 1.5 },
      { url: 'https://acme.example/fhir/urgent', valueBoolean: false },
      { url: 'https://acme.example/fhir/slots', valueString: 'a' },
      { url: 'https://acme.example/fhir/slots', valueString: 'b' },
      {
        url: 'https://acme.example/fhir/contract',
        extension: [
          { url: 'name', valueString: 'EVENTO' },
          { url: 'year', valueInteger: 2026 },
        ],
      },
      { url: 'https://acme.example/fhir/area', valueCoding: { code: '04', display: 'Imaging' } },
    ]);
  });

  it('gives a field, and a choice, to the first of two facts', () => {
    const observation = readResource(
      Observation,
      { status: 'final', code: 'Glucose', valueQuantity: { value: 90 }, valueString: '90', value: 'high' },
      FROM,
    );
    expect(observation).toStrictEqual({
      resourceType: 'Observation',
      status: 'final',
      code: { text: 'Glucose' },
      valueQuantity: { value: 90 },
      extension: [
        { url: 'https://acme.example/fhir/valueString', valueString: '90' },
        { url: 'https://acme.example/fhir/value', valueString: 'high' },
      ],
    });
    expect(Value.Check(Observation, observation)).toBe(true);
  });

  it('takes a list item by item', () => {
    const request = readResource(
      ServiceRequest,
      {
        status: 'active',
        intent: 'order',
        subject,
        requester: [{ reference: 'Practitioner/1' }, { reference: 'Practitioner/2' }],
        note: ['Fasting', { author: 'Dr. Ruiz' }],
      },
      FROM,
    );
    expect(request).toMatchObject({
      requester: { reference: 'Practitioner/1' },
      note: [{ text: 'Fasting' }, { authorString: 'Dr. Ruiz', _text: ABSENT }],
      extension: [
        { url: 'https://acme.example/fhir/requester', valueReference: { reference: 'Practitioner/2' } },
      ],
    });
    expect(readResource(Patient, { telecom: ['3001234567', { system: 'phone' }] }, FROM)).toStrictEqual({
      resourceType: 'Patient',
      telecom: [{ system: 'phone' }],
      extension: [{ url: 'https://acme.example/fhir/telecom', valueString: '3001234567' }],
    });
  });

  it('says in its place what FHIR requires and the source did not say', () => {
    const coverage = readResource(Coverage, { status: 'Activo', beneficiary: subject, payor: [] }, FROM);
    expect(coverage).toStrictEqual({
      resourceType: 'Coverage',
      beneficiary: subject,
      extension: [{ url: 'https://acme.example/fhir/status', valueString: 'Activo' }],
      _status: ABSENT,
      payor: [ABSENT],
    });
    expect(Value.Check(Coverage, { ...coverage, status: 'active' })).toBe(true);
  });

  it('says it in a part of the resource too, and keeps a part that says nothing FHIR knows', () => {
    const appointment = readResource(
      Appointment,
      { status: 'booked', participant: [{ actor: subject }, { actor: 'Dr. Ruiz', status: 'accepted' }] },
      FROM,
    );
    expect(appointment).toStrictEqual<unknown>({
      resourceType: 'Appointment',
      status: 'booked',
      participant: [
        { actor: subject, _status: ABSENT },
        { actor: { display: 'Dr. Ruiz' }, status: 'accepted' },
      ],
    });
    expect(readResource(Appointment, { status: 'booked', participant: [{ room: 3 }] }, FROM)).toMatchObject({
      extension: [
        {
          url: 'https://acme.example/fhir/participant',
          extension: [{ url: 'room', valueInteger: 3 }],
        },
      ],
      participant: [ABSENT],
    });
  });

  it('writes no blank, at any depth, and adds to the extensions that came', () => {
    const encounter = readResource(
      Encounter,
      {
        status: 'finished',
        class: { code: 'AMB', display: '' },
        period: { start: '2026-12-01T10:00:00Z', end: null },
        participant: [{ type: 'surgeon', shift: 'night' }, {}],
        reasonCode: [],
        extension: [{ url: 'https://acme.example/fhir/ward', valueString: '3' }],
        room: '12',
      },
      FROM,
    );
    expect(encounter).toStrictEqual({
      resourceType: 'Encounter',
      status: 'finished',
      class: { code: 'AMB' },
      period: { start: '2026-12-01T10:00:00Z' },
      participant: [
        {
          type: [{ text: 'surgeon' }],
          extension: [{ url: 'https://acme.example/fhir/shift', valueString: 'night' }],
        },
      ],
      extension: [
        { url: 'https://acme.example/fhir/ward', valueString: '3' },
        { url: 'https://acme.example/fhir/room', valueString: '12' },
      ],
    });
    expect(Value.Check(Encounter, encounter)).toBe(true);
  });

  it('is of the type asked for, whatever the source calls it', () => {
    expect(readResource(Patient, { resourceType: 'Persona', id: 'ana' }, FROM)).toMatchObject({
      resourceType: 'Patient',
      id: 'ana',
    });
  });
});
