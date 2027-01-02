/**
 * What every service says alike has one name and one shape: what the build refuses of a contract that writes
 * again what Nube already has. Every person here is invented.
 */
import { describe, expect, it } from 'bun:test';

import type { TProperties, TSchema } from 'typebox';

import * as root from '../../src';
import {
  Affiliation,
  Authorization,
  defineHandler,
  List,
  nube,
  PatientSummary,
  payerMapping,
  t,
} from '../../src';
import { bindRoute } from '../../src/bind';
import { defineErrors } from '../../src/core/errors/errors';
import { sharedSchemas } from '../../src/core/schemas/data-standard';
import * as fhir from '../../src/fhir';
import * as schemas from '../../src/schemas';

const ORIGIN = 'https://clinic.example.test';

/** Builds a service with a route for each of these outputs, by the name of its operation. */
const build = (
  outputs: Readonly<Record<string, TSchema>>,
  openapi = false,
  errors: Readonly<Record<string, object>> = {},
) => {
  const service = nube({
    name: 'clinic',
    namespace: 'clinic',
    title: 'Clinic',
    version: '1',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
    errors: defineErrors(errors as never),
  });
  const routes = Object.entries(outputs).map(([name, output]) => {
    const contract = { description: 'Answer what the clinic has.', permissions: false, openapi, output };
    const route = defineHandler({ ...contract, handler: () => ({}) } as never);
    return bindRoute(service, route as never, { method: 'GET', path: `/v1/${name.toLowerCase()}`, name });
  });
  return service.mount(...(routes as Parameters<typeof service.mount>)).build();
};

const text = (description: string) => t.String({ description });
/** An object of the project, with its own name or none. */
const own = (properties: TProperties, $id?: string) =>
  t.Object(properties, {
    additionalProperties: false,
    description: 'What the clinic says.',
    ...($id === undefined ? {} : { $id }),
  });

/** A patient of the project, under the name of Nube's and with fields of its own. */
const OwnPatientSummary = own(
  { fullName: text('The whole name.'), age: t.Integer({ description: 'In years.' }) },
  'PatientSummary',
);
/** The affiliation as one payer answers it, whose patient is Nube's with one field more in `details`. */
const affiliation = payerMapping(Affiliation, {
  status: 'Estado',
  patient: payerMapping(PatientSummary, {
    documentNumber: 'Documento',
    details: { age: { title: 'Edad', description: 'In years.' } },
  }),
});
/** Nube's `PostalAddress`, typed again with other words and in another order. */
const typedAddress = {
  state: t.Optional(t.String({ maxLength: 120, description: 'El departamento.' })),
  city: t.Optional(t.String({ maxLength: 120, description: 'La ciudad.' })),
  line: t.Optional(t.Array(t.String({ maxLength: 200 }), { maxItems: 4, description: 'La dirección.' })),
  postalCode: t.Optional(t.String({ maxLength: 20, description: 'El código postal.' })),
  countryCode: t.Optional(t.String({ pattern: '^[A-Z]{2}$', description: 'El país.' })),
  use: t.Optional(t.Enum(['work', 'home'], { description: 'De la casa o del trabajo.' })),
};

/** The refusal of what a service writes again, with a line for each thing. */
const refusal = (...lines: string[]) =>
  [
    'Every service says these alike, with the schemas of Nube, and this one writes its own:',
    ...lines.map((line) => `- ${line}`),
    'The guide of schemas covers this under "One schema in every service".',
  ].join('\n');

describe.each([
  ['private', false],
  ['published in OpenAPI', true],
] as const)('a contract %s', (_, openapi) => {
  it.failing('has no list of document types of its own', () => {
    const document = own({
      documentType: t.Enum(['CC', 'TI', 'CE'], { description: 'The type of the document.' }),
      documentNumber: text('Its number.'),
    });
    expect(() => build({ getDocument: document }, openapi)).toThrow(/PayerDocument/v);
  });

  it('gives no other shape to a name that every service shares', () => {
    const visit = own({ patient: OwnPatientSummary, reason: text('Why they came.') });
    expect(() => build({ getVisit: visit, getReason: own({ reason: text('Why.') }) }, openapi)).toThrow(
      refusal(
        `getVisit.output.patient: "PatientSummary" is a schema of Nube, the same in every service, and this is another. Write PatientSummary, of @arbol-ai/nube, and what only this service says in its details: payerMapping(PatientSummary, { details: { … } }). What is not one takes a name of its own, such as { $id: 'ClinicPatientSummary' }.`,
      ),
    );
  });

  it('gives no other shape to it beside a route that answers the shared one', () => {
    const outputs = { getPatient: OwnPatientSummary, getAffiliation: affiliation.schema };
    expect(() => build(outputs, openapi)).toThrow(/^- getPatient\.output: "PatientSummary" is/mv);
    expect(() => build({ ...outputs, getOther: PatientSummary }, openapi)).toThrow(
      /^- getPatient\.output: "PatientSummary" is/mv,
    );
  });

  it('gives no other shape to it when no other route has it', () => {
    expect(() => build({ getPatient: OwnPatientSummary }, openapi)).toThrow(
      /^- getPatient\.output: "PatientSummary" is/mv,
    );
  });

  it('has no copy of a shared schema under another name', () => {
    expect(() => build({ getPatient: own(PatientSummary.properties, 'PatientCard') }, openapi)).toThrow(
      refusal(
        'getPatient.output: This is PatientSummary, a schema of Nube, written again under the name "PatientCard". Write PatientSummary, of @arbol-ai/nube.',
      ),
    );
    expect(() => build({ getAddress: own(typedAddress, 'HomeAddress') }, openapi)).toThrow(
      refusal(
        'getAddress.output: This is PostalAddress, a schema of Nube, written again under the name "HomeAddress". Write PostalAddress, of @arbol-ai/nube.',
      ),
    );
  });

  it('has no copy of a shared schema without a name', () => {
    const visit = own({ address: own(typedAddress), reason: text('Why they came.') });
    expect(() => build({ getVisit: visit, getPatient: own(PatientSummary.properties) }, openapi)).toThrow(
      refusal(
        'getVisit.output.address: This is PostalAddress, a schema of Nube, written again with no name. Write PostalAddress, of @arbol-ai/nube.',
        'getPatient.output: This is PatientSummary, a schema of Nube, written again with no name. Write PatientSummary, of @arbol-ai/nube.',
      ),
    );
  });
});

describe('the schemas that every service shares', () => {
  const namesIn = (...entries: object[]) =>
    new Set(
      entries
        .flatMap((entry) => Object.values(entry) as { $id?: unknown }[])
        .flatMap(({ $id }) => (typeof $id === 'string' ? [$id] : [])),
    );

  it('are those that Nube exports with a name, and none of FHIR', () => {
    const names = new Set(sharedSchemas().map(({ name }) => name));
    expect(names).toStrictEqual(namesIn(root, schemas));
    expect([...names.intersection(namesIn(fhir))].toSorted()).toStrictEqual([
      'ColombianDocument',
      'ColombianDocumentType',
      'IdentityDocument',
      'UsDocument',
      'UsDocumentType',
    ]);
  });

  it('say each place of each one at once, in what a call takes, answers and fails with', () => {
    const errors = { SLOT_TAKEN: { status: 409, dataSchema: t.Object({ patient: OwnPatientSummary }) } };
    const OwnMessage = own({ body: text('What it says.') }, 'Message');
    const visits = own({ patients: t.Array(OwnPatientSummary), messages: t.Array(OwnMessage) });
    const outputs = {
      listVisits: visits,
      getPatient: OwnPatientSummary,
      getCompanion: own({ who: OwnPatientSummary }),
    };
    expect(() => build(outputs, false, errors)).toThrow(
      refusal(
        `listVisits.output.patients[], getPatient.output, getCompanion.output.who and 1 more: "PatientSummary" is a schema of Nube, the same in every service, and this is another. Write PatientSummary, of @arbol-ai/nube, and what only this service says in its details: payerMapping(PatientSummary, { details: { … } }). What is not one takes a name of its own, such as { $id: 'ClinicPatientSummary' }.`,
        `listVisits.output.messages[]: "Message" is a schema of Nube, the same in every service, and this is another. Write Message, of @arbol-ai/nube. What is not one takes a name of its own, such as { $id: 'ClinicMessage' }.`,
      ),
    );
  });

  it('keep their name with other words, in another order or with a field marked as a secret', () => {
    const { documentNumber, ...others } = PatientSummary.properties;
    const Patient = own(
      { ...others, documentNumber: t.With(documentNumber, { secret: true, description: 'The cédula.' }) },
      'PatientSummary',
    );
    expect(() => build({ getPatient: Patient })).not.toThrow();
    expect(() =>
      build({ getPatient: own({ patient: t.With(PatientSummary, { description: 'Who came.' }) }) }),
    ).not.toThrow();
  });

  it('leave the names of FHIR to whoever needs them', () => {
    const Appointment = own(
      { id: text('Its id.'), startsAt: text('When.'), site: text('Where.'), reason: text('Why.') },
      'Appointment',
    );
    expect(() => build({ getAppointment: Appointment }, true)).not.toThrow();
    const { resourceType, id, name, gender } = fhir.Patient.properties;
    const Patient = own({ resourceType, id, name, gender }, 'Patient');
    expect(() => build({ getPatient: Patient }, true)).not.toThrow();
  });
});

describe('an object of the project', () => {
  it('is its own when it looks like no shared one, or differs from it in one field', () => {
    const visit = { id: text('Its id.'), site: text('Where.'), reason: text('Why.'), doctor: text('Who.') };
    expect(() => build({ getVisit: own(visit, 'Visit') })).not.toThrow();
    const { use: _use, ...withoutUse } = typedAddress;
    expect(() => build({ getSite: own({ address: own(withoutUse) }) })).not.toThrow();
    expect(() =>
      build({ getSite: own({ ...typedAddress, city: text('La ciudad.') }, 'Site') }),
    ).not.toThrow();
    expect(() => build({ getSite: own({ ...typedAddress, floor: text('The floor.') }) })).not.toThrow();
  });

  it('is what payerMapping makes of a shared one, also when it only describes its fields', () => {
    const described = payerMapping(PatientSummary, {
      documentNumber: { title: 'Documento', description: 'As the card has it.' },
    });
    expect(() => build({ getPatient: described.schema })).not.toThrow();
    expect(() => build({ getPatient: t.With(described.schema, { $id: 'MappedPatient' }) })).toThrow(
      /^- getPatient\.output: This is PatientSummary, .* under the name "MappedPatient"/mv,
    );
    expect(() => build({ getAffiliation: affiliation.schema })).not.toThrow();
  });

  it('is made from Nube’s when it says it is an affiliation or an authorization', () => {
    const typed = own({
      object: t.Literal('affiliation', { description: 'Always "affiliation".' }),
      status: text('The status.'),
      payerName: Affiliation.properties.payerName,
      patient: own({ documentNumber: text('Its number.'), age: t.Integer({ description: 'In years.' }) }),
      copay: t.Integer({ description: 'What they pay.' }),
    });
    expect(() => build({ getAffiliation: typed })).toThrow(
      refusal(
        "getAffiliation.output: An object that says object: 'affiliation' is Affiliation, a schema of Nube. This one differs in timeZone, checkedAt, status, patient.documentNumber, patient.age, copay. Write payerMapping(Affiliation, { … }).schema, of @arbol-ai/nube, with what only this service says in its details.",
      ),
    );
    const costly = own({ ...Authorization.properties, copay: t.Integer({ description: 'What they pay.' }) });
    const list = List(costly, { $id: 'CostlyAuthorizationList' });
    expect(() => build({ listAuthorizations: list })).toThrow(
      /^- listAuthorizations\.output\.data\[\]: .* is Authorization, a schema of Nube\. This one differs in copay\./mv,
    );
    const { object, status, payerName, timeZone, checkedAt } = Affiliation.properties;
    const unknown = own({ object, status, payerName, timeZone, checkedAt });
    expect(() => build({ getAffiliation: t.Object({ found: affiliation.schema, unknown }) })).not.toThrow();
  });
});
