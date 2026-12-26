# Publish health data

`@arbol-ai/nube/fhir` is [HL7 FHIR R4](https://hl7.org/fhir/R4/), the standard of health data, as schemas: each of its resources, such as
`Patient`, `Condition`, `Encounter` or `Coverage`, and each of its datatypes, such as `HumanName`. Each is a schema and a TypeScript type of the
same name. Take one in, answer it and store it in the same shape, so no service invents its own patient.

```ts
// routes/v1/patients/$patientId/conditions.post.ts
import { defineHandler } from '@arbol-ai/nube';
import { Condition, Diagnosis } from '@arbol-ai/nube/fhir';

import { Scope } from '#auth';
import { addCondition, PatientId } from '#lib/conditions';

export default defineHandler({
  description: 'Add a condition to a patient’s chart.',
  permissions: [Scope.CONDITIONS_WRITE],
  mcp: 'add_condition',
  openapi: true,
  input: { patientId: PatientId.schema, diagnosis: Diagnosis },
  output: Condition,
  http: { successStatus: 201 },
  handler: ({ input, auth }) => addCondition(auth.organizationId, input),
});
```

The entry needs no Worker runtime, so a page imports it too. A Worker carries only the types it uses: one with `Patient` has about 20 kB
more, and none of the other resources.

## Answer one, a list, and say which it is

| What you answer                                             | Its `output`            | How a reader tells it apart                                                            |
| ----------------------------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------- |
| One resource                                                | `Patient`               | `resourceType: 'Patient'`, which every FHIR resource has                               |
| A list                                                      | `List(Patient)`         | `object: 'list'`, with `data` and `hasMore`: [Nube's lists](database.md), of resources |
| What an insurer answered                                    | `Lookup(Authorization)` | `object: 'lookup'`, with `result` and `data`: [see below](#ask-an-insurer)             |
| Records for a system that speaks FHIR, such as a ministry's | `Bundle`                | `resourceType: 'Bundle'`, with each resource in `entry`                                |

FHIR's own list is `Bundle`. Use it to exchange records with a system that asks for one, and `List` everywhere else: it pages the same way as
every other list of your API.

An operation that answers resources of several types, or whose document already has a `Patient` or a `Coding` of its own, answers `Resource`: it
names the type in `resourceType` and leaves the fields to FHIR. Give it a name with `t.With(Resource, { $id: 'PatientResource' })`.

Where one field says which resource something is, such as an entry of a timeline, it is `resourceType` and holds a `ResourceType`, the list of all of them.
`referenceTo('Patient', id)` names one resource inside another.

The codes that FHIR closes are in the schema of the field, so take them from there and never write the list again:
`Encounter.properties.status` is the status of an encounter, for a filter or a column.

A resource's `id` in FHIR admits letters, digits, `-` and `.`, up to 64, and no `_`. An id such as `patient_01kd…` is refused there: write
`PatientId.toUuid(id)`, which keeps the order of time, and read it back with `PatientId.fromUuid`.

## Store it

Keep a resource whole in a JSON column, beside the few columns you search by:

```ts
import type { Patient } from '@arbol-ai/nube/fhir';
import { index, jsonb, primaryKey, snakeCase, uuid, varchar } from 'drizzle-orm/pg-core';

export const patients = snakeCase.table(
  'patients',
  {
    organizationId: varchar({ length: 255 }).notNull(),
    id: uuid().notNull(),
    documentType: varchar({ length: 3 }).notNull(),
    documentNumber: varchar({ length: 20 }).notNull(),
    resource: jsonb().$type<Patient>().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.organizationId, table.id] }),
    index('patients_document_type_document_number_idx').on(
      table.organizationId,
      table.documentType,
      table.documentNumber
    ),
  ]
);
```

A request's `input` is already checked. Check with `readSchema(Patient, row.resource)` what an older version of your service or another system wrote.

FHIR has no `null` and no empty text or list: leave the field out. What FHIR has no field for goes in `extension`, with a URL that says what it
is; a field it does not have is refused.

## From the words of a source

A clinical system, a laboratory or a file from the state seldom writes FHIR as FHIR is: a coding where a concept goes, one value where
a list goes, a field of its own. `resourceFrom` puts each fact where it belongs and answers the resource:

```ts
import { Observation, resourceFrom } from '@arbol-ai/nube/fhir';

resourceFrom(
  Observation,
  {
    status: 'final',
    code: { system: 'http://loinc.org', code: '2345-7' },
    value: { value: 90, unit: 'mg/dL' },
    analyzer: 'Cobas 6000',
  },
  { extensionUrl: 'https://acme.example/fhir/' }
);
```

```json
{
  "resourceType": "Observation",
  "status": "final",
  "code": { "coding": [{ "system": "http://loinc.org", "code": "2345-7" }] },
  "valueQuantity": { "value": 90, "unit": "mg/dL" },
  "extension": [{ "url": "https://acme.example/fhir/analyzer", "valueString": "Cobas 6000" }]
}
```

- Name the facts as FHIR does where it has a name. That is the one thing the function cannot know: which column is the `subject`.
- A field FHIR does not have, or with a value it does not take, such as the `status` `"Activo"`, is an extension of that name. Nothing is lost.
- A field FHIR requires and the source did not say has HL7's
  [`data-absent-reason`](https://hl7.org/fhir/R4/extension-data-absent-reason.html) in its place. Nube never makes up a value.

For what the page of an insurer shows, use [`Lookup`](#ask-an-insurer), which keeps the words of its labels.

## Diagnoses, in ICD-10 and ICD-11

`Diagnosis` is the `code` of a `Condition` with a rule of its own: a code of ICD-10 (CIE-10), of ICD-10-CM, the edition of the United States, of
ICD-11 (CIE-11), or one of each.

```json
{
  "diagnosis": {
    "coding": [
      { "system": "http://hl7.org/fhir/sid/icd-10", "code": "K26.0" },
      { "system": "http://id.who.int/icd/release/11/mms", "code": "DA63.Z/ME24.90" }
    ],
    "text": "Acute bleeding duodenal ulcer"
  }
}
```

A code that is written wrong answers `INVALID_INPUT`, whose pointer names it: `/diagnosis/coding/0/code`. Two codes of one
classification answer it too, at `/diagnosis/coding`. `Icd10Coding`, `Icd10CmCoding` and `Icd11Coding` hold a code of one classification, and
`Icd10Code`, `Icd10CmCode` and `Icd11Code` the code alone, for a column, a search or a path.

| Classification | `system`    | Admits                                                                                  | Refuses                                                                                        |
| -------------- | ----------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| ICD-10         | `ICD_10`    | `A09.0`, with the point that FHIR asks for, and `A090` or `I10X`, as Colombia writes it | A code of ICD-10-CM that WHO's edition does not write, such as `S52.501A`                      |
| ICD-10-CM      | `ICD_10_CM` | `E11.9`, `S52.501A`, with the point after the third character                           | `E119`, as a claim (X12) writes it: put the point where it arrives                             |
| ICD-11         | `ICD_11`    | `1A03.0`; `DA63.Z/ME24.90`, two codes for one condition; `1C41&XN6P4`, an extension     | The letters `O` and `I`, which WHO leaves out, and an extension alone, which says no condition |

Nube never rewrites a code. `A09.0` and `A090` are the same diagnosis in two texts, so store one of them, and turn the other into it
where it arrives. The rule says that a code is well written, not that it exists: look it up in the catalog of your database, which each
country publishes on its own dates, and refuse there the one that is not in force.

A problem list in the United States may use SNOMED CT too: a `Condition` takes it in `code`, with the `system` `SNOMED_CT`.

### Name ICD-11 as WHO does

FHIR names a code system by its URI, which is an identifier and not a page. For ICD-11 it is `ICD_11`,
`http://id.who.int/icd/release/11/mms`: WHO's own, which [HL7's registry](https://terminology.hl7.org/7.5.0/en/NamingSystem-ICD11MMS.html)
marks as authoritative. It stands for the part of ICD-11 with the codes of diagnoses, Mortality and Morbidity Statistics (MMS).

`Diagnosis` takes no other. [Colombia's guide](https://vulcano.ihcecol.gov.co/StructureDefinition-ConditionRDA.html) for the RDA, the
summary sent to the Ministry of Health, writes `http://hl7.org/fhir/sid/icd-11` in its version 1.0.3, a name HL7 has not registered. Write
that one in the document you send there, and turn it into `ICD_11` in what you receive. The same guide requires the ICD-10 code of every
diagnosis, and takes the ICD-11 one beside it.

## Colombia and the United States

A patient is the same resource in both countries. What changes is who gives the identifiers and the codes:

|                         | Colombia                                                              | The United States                             |
| ----------------------- | --------------------------------------------------------------------- | --------------------------------------------- |
| The guide it follows    | The [RDA](https://vulcano.ihcecol.gov.co/), of the Ministry of Health | [US Core](https://hl7.org/fhir/us/core/)      |
| A document, as an input | `ColombianDocument`                                                   | `UsDocument`                                  |
| As an `Identifier`      | `colombianIdentifier(document)`                                       | `usIdentifier(document)`                      |
| Read back               | `colombianDocumentOf(patient.identifier)`                             | `usDocumentOf(patient.identifier)`            |
| An insurer              | `colombianInsurer({ code, name })`, by its EAPB code                  | `usInsurer({ code, name })`, by its NAIC code |
| A provider              | `colombianProvider({ code, name })`, by its code in REPS              | `usProvider({ code, name })`, by its NPI      |
| Diagnoses               | `ICD_10` and `ICD_11`                                                 | `ICD_10_CM`                                   |
| Procedures              | `CUPS`                                                                | `CPT`, and `ICD_10_PCS` in a hospital stay    |
| Medicines, vaccines     | `CUMS`                                                                | `RXNORM` and `NDC`, and `CVX` for vaccines    |

`LOINC`, for tests, `UCUM`, for the units of a `Quantity`, and `SNOMED_CT` are the same everywhere.

```ts
import { colombianIdentifier, personName, usIdentifier } from '@arbol-ai/nube/fhir';
import type { Patient } from '@arbol-ai/nube/fhir';

export const ana: Patient = {
  resourceType: 'Patient',
  identifier: [colombianIdentifier({ documentType: 'CC', documentNumber: '1020304050' })],
  name: [personName({ given: ['Ana', 'María'], family: ['Rojas', 'Díaz'] })],
  gender: 'female',
  birthDate: '1985-03-21',
};
export const mary: Patient = {
  resourceType: 'Patient',
  identifier: [usIdentifier({ documentType: 'DL', documentNumber: 'D1234567', issuedBy: 'CA' })],
  name: [personName({ given: ['Mary'], family: ['Smith'] })],
  gender: 'female',
  birthDate: '1985-03-21',
};
```

In FHIR `given` is the list of first names, in order, and `family` is one text. `personName` also keeps the father's and the mother's family name
apart, in HL7's own extensions, so nobody has to guess where one ends. The document sent to Colombia's Ministry names those two
extensions its own way, `ExtensionFathersFamilyName` and `ExtensionMothersFamilyName`: write them there, where that document is made.

### The documents of each country

| Colombia | What it is                                   | The United States | What it is                                                |
| -------- | -------------------------------------------- | ----------------- | --------------------------------------------------------- |
| `CC`     | Cédula de ciudadanía, of an adult citizen    | `SS`              | Social Security number, nine digits                       |
| `TI`     | Tarjeta de identidad, of a child from seven  | `MC`              | Medicare number (MBI), eleven characters                  |
| `RC`     | Registro civil, of a younger child           | `DL`              | Driver's license; `issuedBy` is the state, `CA`           |
| `CN`     | Certificado de nacido vivo, of a newborn     | `PPN`             | Passport of any country; `issuedBy` is the country, `USA` |
| `CE`     | Cédula de extranjería, of a foreign resident |                   |                                                           |
| `PPT`    | Permiso por protección temporal              |                   |                                                           |
| `PT`     | Permiso temporal de permanencia              |                   |                                                           |
| `PE`     | Permiso especial de permanencia              |                   |                                                           |
| `PC`     | PEP-TUTOR                                    |                   |                                                           |
| `SC`     | Salvoconducto de permanencia                 |                   |                                                           |
| `PA`     | Pasaporte                                    |                   |                                                           |
| `CD`     | Carné diplomático                            |                   |                                                           |
| `DE`     | Documento extranjero                         |                   |                                                           |
| `RUT`    | Registro único tributario                    |                   |                                                           |
| `AS`     | Adulto sin identificar                       |                   |                                                           |
| `MS`     | Menor sin identificar                        |                   |                                                           |
| `SI`     | Sin identificación                           |                   |                                                           |

Colombia's are the codes of the [Ministry's guide](https://vulcano.ihcecol.gov.co/CodeSystem-ColombianPersonIdentifier.html), and those of the United
States the ones of [HL7's list](https://terminology.hl7.org/CodeSystem-v2-0203.html). An operation for both countries takes either in its body:
`t.Union([ColombianDocument, UsDocument])`. A member number of an insurer is no document: it is `subscriberId` in an `Affiliation`.

## Ask an insurer

Each insurer's portal says the same two things in its own words: whether a person is affiliated, and what it authorized. Answer both in one
shape, so whoever asks need not know which insurer it is:

- `Affiliation` is a FHIR `Coverage`: `status` says whether it is in force, `payor` who the insurer is, and `contained` holds the `Patient`.
- `Authorization` is a FHIR `ClaimResponse`: `preAuthRef` is its number, `preAuthPeriod` when it can be used, `addItem` its services, and
  `disposition` its status in the insurer's own words.
- `Lookup(…)` is the answer around them: whether it was found, and everything the portal showed.

```ts
// routes/v1/authorizations/lookup.get.ts
import { defineHandler, Lookup } from '@arbol-ai/nube';
import {
  Authorization,
  authorization,
  ColombianDocument,
  colombianIdentifier,
  colombianInsurer,
  CUPS,
} from '@arbol-ai/nube/fhir';

import { Scope } from '#auth';
import { readAuthorizations } from '#lib/portal';

const insurer = colombianInsurer({ code: 'EPS010', name: 'EPS SURA' });

export default defineHandler({
  description: 'Look up what the insurer has authorized for a person.',
  permissions: [Scope.AUTHORIZATIONS_READ],
  mcp: 'authorizations_lookup',
  openapi: true,
  input: ColombianDocument,
  output: Lookup(Authorization),
  async handler({ input }) {
    const page = await readAuthorizations(input);
    const patient = { identifier: [colombianIdentifier(input)], name: [{ text: page.fullName }] };
    return {
      object: 'lookup' as const,
      result: page.rows.length ? ('found' as const) : ('not_found' as const),
      data: page.rows.map((row) =>
        authorization({
          preAuthRef: row.number,
          decision: row.status === 'GENERADA' ? 'approved' : undefined,
          status: row.status === 'ANULADA' ? 'cancelled' : 'active',
          disposition: row.status,
          patient,
          insurer,
          created: row.issuedOn,
          preAuthPeriod: { end: row.expiresOn },
          services: [{ system: CUPS, code: row.cups, name: row.service, quantity: row.quantity }],
        })
      ),
      hasMore: false,
      checkedAt: page.readAt,
      notices: page.notices,
      reportedFields: page.fields,
      reportedTables: page.tables,
    };
  },
});
```

`authorization()` and `affiliation()` take plain values by the names FHIR gives them and write the rest, and `decisionOf(authorization)` reads back whether it was `approved`,
`denied`, `partial` or `pending`. Leave `decision` out when the insurer's word does not say. A request that is not decided yet has no
`preAuthRef`: write its own number in `identifier`. When the portal leaves the date blank, leave `created` out: `_created` then says that it is unknown,
as FHIR does.

What `result` means is the same for every system:

| `result`    | The other system                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| `found`     | Has it, and `data` says what it is                                                                                       |
| `not_found` | Says it has none. That says nothing of another insurer, and some portals answer it for a document that was written wrong |
| `unclear`   | Answered something that does not settle it, such as several people for one document                                      |

A portal that did not answer is none of these: throw `UPSTREAM_UNAVAILABLE`.

### Keep every field the portal shows

Portals show more than any standard has room for. Put each in `reportedFields`, with the label the portal gives it, and each table in
`reportedTables`, also those that `data` holds: a `value` is `null` when the portal leaves it blank. So nothing is lost when a portal adds a
field, and whoever compares insurers reads `data`. A fact that must travel with one resource, to be stored with it, goes in its `extension`.

`Lookup` is for any system you ask, not for health alone: `Lookup(Vehicle)` is `VehicleLookup`.

## Give one to an agent

A whole resource as the input of a tool is long: `Patient` takes about 10,000 tokens of the model's context, and it has fields no one will
fill. Take the few you need:

```ts
input: Type.Pick(Patient, ['name', 'birthDate', 'gender', 'telecom'], { additionalProperties: false }),
```

`Type.Pick` and `Type.Omit` leave out the rule of a choice, such as one `deceased[x]` at most. `Diagnosis` is short and goes whole.

## What it checks, and what it does not

It checks each field's name and type, the ones a resource never lacks, the one value of a choice such as `onset[x]`, how a date or an id
is written, and the codes of the lists that FHIR closes, but for those of more than 300. It does not check:

- **HL7's invariants**, written in FHIRPath, such as an `Organization` with a name or an identifier.
- **What a reference points to.** The description of the field says which resources it takes.
- **A resource inside another**, in `contained` or in a `Bundle`, beyond its `resourceType`. Check it with its own schema.
- **The value of an extension** that is not a text, a number, a date or a code, beyond being an object.
- **A primitive that is missing for a reason**: a required field whose place an extension takes, or a `null` in a list of texts, is refused.
- **A national guide**, such as Colombia's for the RDA, which asks for more than FHIR does. Check what you send with the guide's own validator.

## What stays in your service

- **The lists of codes.** Nube carries none. WHO publishes ICD-11 under [CC BY-ND 3.0 IGO](https://icd.who.int/docs/icd-api/license):
  a product may show its codes and titles unchanged, citing WHO, and a translation or a table that turns ICD-10 into ICD-11 needs WHO's
  agreement. Read the terms of the edition you load.
- **What is not health data.** Declare it with `t.Object`, and take the names of its fields from the
  [conventions](../../.agents/skills/nube/references/conventions.md#one-name-for-each-thing).
