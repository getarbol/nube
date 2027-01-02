/**
 * What every service says alike has one name and one shape: what the build refuses of a contract that writes
 * again what Nube already has. Every person here is invented.
 */
import { describe, expect, it } from 'bun:test';

import type { TProperties, TSchema } from 'typebox';

import { Affiliation, defineHandler, nube, PatientSummary, payerMapping, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { defineErrors } from '../../src/core/errors/errors';

const ORIGIN = 'https://clinic.example.test';

/** Builds a service with a route for each of these outputs, by the name of its operation. */
const build = (outputs: Readonly<Record<string, TSchema>>, openapi = false) => {
  const service = nube({
    name: 'clinic',
    namespace: 'clinic',
    title: 'Clinic',
    version: '1',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
    errors: defineErrors({}),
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

  it.failing('gives no other shape to a name that every service shares', () => {
    const visit = own({ patient: OwnPatientSummary, reason: text('Why they came.') });
    expect(() => build({ getVisit: visit, getReason: own({ reason: text('Why.') }) }, openapi)).toThrow(
      /PatientSummary/v,
    );
  });

  it.failing('gives no other shape to it beside a route that answers the shared one', () => {
    expect(() =>
      build({ getPatient: OwnPatientSummary, getAffiliation: affiliation.schema }, openapi),
    ).toThrow(/PatientSummary/v);
  });

  it.failing('gives no other shape to it when no other route has it', () => {
    expect(() => build({ getPatient: OwnPatientSummary }, openapi)).toThrow(/PatientSummary/v);
  });

  it.failing('has no copy of a shared schema under another name', () => {
    expect(() => build({ getPatient: own(PatientSummary.properties, 'PatientCard') }, openapi)).toThrow(
      /PatientSummary/v,
    );
    expect(() => build({ getAddress: own(typedAddress, 'HomeAddress') }, openapi)).toThrow(/PostalAddress/v);
  });
});
