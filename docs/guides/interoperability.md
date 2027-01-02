# Exchange records with other systems

Keep one record, in [FHIR](fhir.md). What a country asks for is a schema: name it in the contract, and answer the record.

```ts
// routes/v1/encounters/$encounterId/summary/index.get.ts
import { defineHandler } from '@arbol-ai/nube';
import { AmbulatoryRDA } from '@arbol-ai/nube/fhir/colombia';

import { Scope } from '#auth';
import { getEncounterSummary } from '#lib/encounters/encounters';
import { EncounterId } from '#lib/encounters/schemas';

export default defineHandler({
  description: 'Read the summary of a visit as Colombia’s Ministry of Health asks for it.',
  permissions: [Scope.ENCOUNTERS_READ],
  openapi: true,
  input: { encounterId: EncounterId.schema },
  output: AmbulatoryRDA,
  handler: ({ input, ...context }) => getEncounterSummary(context, input.encounterId),
});
```

[`examples/clinic`](../../examples/README.md#read-an-encounter-as-colombia-asks-for-it) runs it, with a visit that has everything
and one that lacks something. Its `Context` is [what a function takes from its route](../../.agents/skills/nube/references/project.md#divide-by-resource).

It is a schema and a type of the same name, as `Timestamp` is: one thing in your code and its JSON outside.

| Name                          | In your code                          | In JSON                                                      |
| ----------------------------- | ------------------------------------- | ------------------------------------------------------------ |
| `Timestamp`                   | A `Temporal.Instant`                  | Its text                                                     |
| `PatientRDA`, `UsCorePatient` | A `Patient`                           | That `Patient`, with what the guide fixes                    |
| `AmbulatoryRDA`, `SummaryIPS` | The visit, each resource in its field | The `Bundle`: its first page, its sections and its resources |

| Who asks                          | Import from                         | Documents                                                                       |
| --------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------- |
| Colombia, the [RDA][rda]          | `@arbol-ai/nube/fhir/colombia`      | `AmbulatoryRDA`, `EmergencyRDA`, `HospitalizationRDA` and `PatientStatementRDA` |
| The United States, [US Core][us]  | `@arbol-ai/nube/fhir/united-states` | None: a system reads one resource at a time                                     |
| Any other country, the [IPS][ips] | `@arbol-ai/nube/fhir/international` | `SummaryIPS`                                                                    |

Each format has an address of whoever publishes it, such as `https://fhir.minsalud.gov.co/rda/StructureDefinition/PatientRDA`. It is a name and not a page, and whoever receives a
document knows the format by it. Nube writes it: you never do.

[rda]: https://vulcano.ihcecol.gov.co/
[us]: https://hl7.org/fhir/us/core/
[ips]: https://hl7.org/fhir/uv/ips/

## The visit

The fields are FHIR's own, those of [`Composition`](https://hl7.org/fhir/R4/composition.html), with each resource in place of its reference:

```ts
// lib/encounters/encounters.ts
import type { Context } from '@arbol-ai/nube';
import type { AmbulatoryRDA } from '@arbol-ai/nube/fhir/colombia';

export const getEncounterSummary = async ({ auth }: Context, encounterId: string): Promise<AmbulatoryRDA> => {
  // … read the encounter of auth.organizationId from your database
  return {
    id: documentId,
    status: 'final',
    date: signedAt,
    author: [practitioner],
    custodian: clinic,
    patient,
    encounter,
    payers: [insurer],
    problems: [gastroenteritis],
    allergies: [penicillin],
    medications: [], // nothing to report
    // … the other sections
    included: [office], // what those resources point to
  };
};
```

- **A section is a list**, empty when there is nothing to report. In the RDA an empty one goes out as the Ministry's manual fixes it: the code `nilknown`, and a text that says
  that there is none or that the patient declared nothing. The RDA has no other code for what nobody asked.
- **TypeScript asks for each section** that the guide asks for, so none goes out empty because somebody forgot it, and takes in each only the resources that go there.
- **`included`** holds what the others point to and has no section, such as the place. It never goes out if nothing points to it.
- **An id is one of yours**, such as those of [`defineId`](ids.md). In the RDA each resource goes out with the id that the Ministry's manual gives it, and each reference follows it:
  `CC-1020304050` for a person, `0500100000` and `0500100000-01` for a clinic and its site, `EPS000` for an insurer, and a number for the rest, as in `Condition-0`.

One visit serves every guide. The IPS asks for two things more: the address of your FHIR, and why a section is empty. HL7 takes `nilknown` only from who asked the patient, so
Nube does not say it for you:

```ts
const abroad: SummaryIPS = {
  ...visit,
  url: 'https://api.acme.example/fhir',
  medications: 'notasked', // or 'nilknown', when they asked and there is none
};
```

## When something is missing

The document does not go out. The route answers 409 `RECORD_INCOMPLETE`, which no `errors.ts` declares, with each field to correct where the visit has it:

```json
{
  "code": "RECORD_INCOMPLETE",
  "errors": [
    { "pointer": "/addendumDocuments", "code": "MISSING", "detail": "must have at least one" },
    { "pointer": "/patient/birthDate", "code": "MISSING", "detail": "must be present" },
    { "pointer": "/encounter/period/start", "code": "INVALID", "detail": "must not be before 2025-12-31" }
  ]
}
```

To ask before, on a screen or from an agent, `guideIssues` answers the same list and throws nothing. A route beside the summary gives it to both:

```ts
// routes/v1/encounters/$encounterId/summary/issues.get.ts
import { FieldIssues } from '@arbol-ai/nube';
import { guideIssues } from '@arbol-ai/nube/fhir';

output: { issues: FieldIssues },
mcp: 'check_encounter_summary',
async handler({ input, ...context }) {
  return { issues: guideIssues(AmbulatoryRDA, await getEncounterSummary(context, input.encounterId)) };
},
```

| `code`    | What it says                                                    |
| --------- | --------------------------------------------------------------- |
| `MISSING` | The guide asks for it and nobody said it. Ask the clinic for it |
| `INVALID` | FHIR or the guide does not take what was said                   |

With no issues the document can go out. Nube fills in what the guide fixes, such as an address, a title or the words of an empty section. It never makes up what the clinic did
not say.

The RDA takes a visit that is over and of the last year. One to come, one of more than a year ago, one that ends before it starts or one of today without its hour is `INVALID`,
at `/encounter/period/start` or `/end`. Nube counts from the `timestamp` of the document, which is now when you give none. Once you send a document, keep that moment and give it
as `timestamp`: it reads the same years later. To know if an old one can still be sent, ask with today's: `guideIssues(AmbulatoryRDA, { ...visit, timestamp:
Temporal.Now.instant() })`.

What the guide has no place for, such as a phone, stays with you and stops nothing. `guideOmissions(AmbulatoryRDA, visit)` says what it is: `['/patient/telecom']`.

## Where it goes

In any `output`. No answer needs another one around it:

```ts
output: AmbulatoryRDA, //                                         one document
output: { visit: AmbulatoryRDA, patient: PatientStatementRDA }, // two
output: List(PatientRDA), //                                      a page of patients
```

In a list, one patient that lacks something stops the whole page. To answer the rest, leave it out first: `patients.filter((one) => guideIssues(PatientRDA, one).length === 0)`.

A union or a map does not say which guide a value is of, and the build refuses it: give each a field or a route. It refuses a guide in an `input` too, since it only says how a
record goes out: take what another system sends as `Bundle`.

In the OpenAPI document it is FHIR's own `Bundle` or `Patient`, once, however many guides you use.

Outside a route, such as in the task that sends it, `Value.Encode` of TypeBox writes it and throws the same `RECORD_INCOMPLETE`:

```ts
import { Value } from '@arbol-ai/nube';

const bundle = Value.Encode(AmbulatoryRDA, visit);
```

## The codes of a guide

Each short list of codes of the RDA comes with it, typed, so no service keeps a copy. The name is the one the guide gives it:

```ts
import { EntornoAtencion } from '@arbol-ai/nube/fhir/colombia';

EntornoAtencion.coding('05'); //                 { system: 'https://…/EntornoAtencion', code: '05', display: 'Institucional' }
EntornoAtencion.names; //                        the name of each code, for a list that a person chooses from
input: { careSetting: EntornoAtencion.Code }, // an enum in the contract, with its names in the description
```

When your database has words of its own, one table takes them to the codes, and TypeScript refuses a code that is not in the list:

```ts
const careSettings = { home: '01', institution: '05' } as const;
const setting = { coding: [EntornoAtencion.coding(careSettings[visit.careSetting])] };
```

A list of more than 40 codes, such as the routes of a medicine or the municipalities, is not in Nube: keep it in a table, as you keep CUPS.

## What only one country asks for

It is an extension of the guide, in the record you keep. Its function has the name that the guide gives it, and writes the address and the system of the code:

```ts
import { extensionPatientDisability, extensionPatientNationality } from '@arbol-ai/nube/fhir/colombia';

export const ana: Patient = {
  resourceType: 'Patient',
  extension: [
    extensionPatientDisability('08'), //  TypeScript knows the codes of a short list
    extensionPatientNationality('170'), // of a long one, such as the countries, it takes any
  ],
};
```

The name of a code of a long list is yours to give, if you want it to go: `extensionPatientNationality('170', 'Colombia')`. Each starts with a small letter, as `referenceTo` does,
since it makes a value. `PatientRDA`, a schema, has a capital.

## What it does not do

- It sends nothing: call the other system with [`createFetch`](calling-services.md).
- Of the rules a guide writes in FHIRPath it checks those of dates. It checks no other, nor its lists of more than 40 codes. Use the guide's own validator before your first document.
- The [HL7 validator](https://github.com/hapifhir/org.hl7.fhir.core/releases) reports errors in every RDA, since version 1.0.3 of the guide contradicts itself. It asks for the extension of the
  biological sex in `gender` and forbids it there, forbids the `contentType` that FHIR asks for, and closes the list of resources without the `Encounter` that it asks for. The `#id` links of the
  manual are not those of a FHIR document either.

The versions are RDA 1.0.3, US Core 9.0.0 and IPS 2.0.1, all of FHIR R4. A Worker carries only the guides it uses.

## Add a country

A guide is data. Add its package to `GUIDES` in `scripts/generate-guides.ts` and run `bun scripts/generate-guides.ts`. For rules of your own, such as
those of a registry, write the profile in the project:

```ts
// lib/registry-patient.ts
import { ABSENT, defineProfile, fixed, Patient, REQUIRED } from '@arbol-ai/nube/fhir';

/** A patient as the registry asks for them. */
export const RegistryPatient = defineProfile(Patient, {
  name: 'RegistryPatient',
  url: 'https://registry.example.com/fhir/StructureDefinition/RegistryPatient',
  parts: {
    identifier: {
      list: true,
      min: 1,
      parts: { system: fixed('https://registry.example.com/patients'), value: REQUIRED },
    },
    birthDate: REQUIRED,
    photo: ABSENT,
  },
});
```

`RegistryPatient` is then a schema as `PatientRDA` is: it goes in an `output`, writes its address and the `system` by itself, and
`guideIssues` says that a patient has no day of birth. `defineDocument` and `defineExtension` do the same for a document and an extension.
