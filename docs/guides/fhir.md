# Health data

`@arbol-ai/nube/fhir` is [HL7 FHIR R4](https://hl7.org/fhir/R4/): every resource and datatype, each a schema and a TypeScript type of the same name.
Take it in, store it and answer it in the same shape.

R4 is the release of FHIR that health systems speak: Colombia's summary of care (RDA), US Core and the International Patient Summary are all written on it. The types are
those of [`@types/fhir`](https://www.npmjs.com/package/@types/fhir), so a resource goes to and from any other library that uses them.

```ts
// routes/v1/patients/$patientId/conditions.post.ts
import { defineHandler } from '@arbol-ai/nube';
import { Condition, Diagnosis } from '@arbol-ai/nube/fhir';

import { Scope } from '#auth';
import { addCondition, PatientId } from '#lib/conditions';

export default defineHandler({
  description: 'Add a condition to a patient’s chart.',
  permissions: [Scope.CONDITIONS_WRITE],
  input: { patientId: PatientId.schema, diagnosis: Diagnosis },
  output: Condition,
  http: { successStatus: 201 },
  handler: ({ input, auth }) => addCondition(auth.organizationId, input),
});
```

Three verbs do everything:

| Verb      | What it does                          | An example                                          |
| --------- | ------------------------------------- | --------------------------------------------------- |
| `read…`   | Takes what a source wrote its own way | `readObservedValue('<0.5', { unit: 'mg/dL' })`      |
| `write`   | Says it as whoever receives it asks   | [`AmbulatoryRDA.write(visit)`](interoperability.md) |
| `define…` | Declares one of your own              | `defineCodeSystem({ $id: 'LabTest', … })`           |

What a source wrote and Nube does not understand is `undefined`, or stays in its own words. It is never guessed.

## Take only what you use

A service that asks a payer whether somebody is covered needs no clinical record. Import the piece it uses, and the Worker carries that piece alone:

| Your service                                   | Import                                              | It adds to the Worker |
| ---------------------------------------------- | --------------------------------------------------- | --------------------: |
| Receives a person's document                   | `ColombianDocument`, or `IdentityDocument` for both |            1 KB, 3 KB |
| Names a service or a diagnosis                 | `Cups`, `Diagnosis`                                 |                  2 KB |
| Answers a payer's coverage and authorizations  | `Affiliation`, `Authorization`, `payerMapping`      |                 17 KB |
| Keeps patients                                 | `Patient`                                           |                 17 KB |
| Keeps patients, conditions, visits and results | The four resources                                  |                 32 KB |
| Sends Colombia's summary of care               | `AmbulatoryRDA`                                     |                 68 KB |

The whole of FHIR is 590 KB, which no Worker carries unless it uses all of it.

**A few fields of a resource** keep their names, types and descriptions:

```ts
import { Type } from 'typebox';

const PatientName = Type.Pick(Patient, ['id', 'name', 'birthDate']); // an object with those three
const { birthDate, gender } = Patient.properties; //                    one field, to place in a schema of yours
```

**An integration that answers something FHIR has no resource for**, such as a payer's coverage, answers a plain object: [ask a payer](payers.md). It does not have to
speak FHIR.

## One, a list, a payer's answer

| You answer                    | `output`                   | A reader tells it by      |
| ----------------------------- | -------------------------- | ------------------------- |
| One resource                  | `Patient`                  | `resourceType: 'Patient'` |
| A list                        | `List(Patient)`            | `object: 'list'`          |
| What a payer said of a person | [`Affiliation`](payers.md) | `object: 'affiliation'`   |
| A document for a FHIR system  | `Bundle`                   | `resourceType: 'Bundle'`  |
| Resources of several types    | `Resource`                 | Its `resourceType`        |

Filter a list by the resource's own fields, and by day:

```ts
input: ListQuery(EncounterId, {
  status: t.Optional(Encounter.properties.status),
  startedAt: t.Optional(Bounds(Moment)),
}),
output: List(Encounter),
```

`GET /v1/encounters?status=finished&startedAt[gte]=2026-12-01&startedAt[lte]=2026-12-31`. Then [`instantBounds`](schemas-and-validation.md#ranges) turns those days into
the instants of the clinic's time zone, for `isInBounds` or for the query of your database.

## Amounts and units

```ts
quantity(95, 'mg/dL'); // { value: 95, unit: 'mg/dL', system: 'http://unitsofmeasure.org', code: 'mg/dL' }
quantity(36.5, '°C'); //  { value: 36.5, unit: '°C', system: 'http://unitsofmeasure.org', code: 'Cel' }
quantity(2, 'tablets'); // { value: 2, unit: 'tablets' }
```

A unit of [UCUM](https://ucum.org), the standard, takes its `code`, in Spanish or in English: `MG/DL`, `mcg/mL`, `UI/L`, `mm Hg`, `x10^3/uL`, `lbs`. Any other is your own
unit: it keeps its words and has no `code`. `readUnit('MG/DL')` answers the code alone.

`readObservedValue` puts a result in the field of its kind:

| The source wrote                 | The field of the `Observation`                                  |
| -------------------------------- | --------------------------------------------------------------- |
| `95`, `'95'`, `'95 mg/dL'`       | `valueQuantity`                                                 |
| `'<0.5'`                         | `valueQuantity`, with `comparator: '<'`                         |
| `'3-5'`                          | `valueRange`                                                    |
| `'1:80'`                         | `valueRatio`                                                    |
| `true`                           | `valueBoolean`                                                  |
| `'Negative'`, `'120/80'`, `'1+'` | `valueString`                                                   |
| `'0,5'` or `'1,234'`             | `valueString`, until you state `decimal: ','` or `decimal: '.'` |

```ts
const glucose: Observation = {
  resourceType: 'Observation',
  status: 'final',
  code: { coding: [Loinc.coding('2345-7', 'Glucose')] },
  ...readObservedValue(row.result, { unit: row.unit, decimal: ',' }),
};
```

## Codes

Every code system has the same members:

```ts
Cups.read(890201); //                 '890201', or undefined when it is not written as one
Cups.coding('890201', 'Consultation'); // { system, code, display }
Cups.Code; //                         the schema of a code, for an input or a column
Cups.Coding; //                       the schema of a code with its system
```

|                     | Colombia         | The United States          | Everywhere       |
| ------------------- | ---------------- | -------------------------- | ---------------- |
| Diagnoses           | `Icd10` (CIE-10) | `Icd10Cm`                  | `Icd11` (CIE-11) |
| Services            | `Cups`           | `Cpt`, `Hcpcs`, `Icd10Pcs` | `SnomedCt`       |
| Medicines, vaccines | `Cum`            | `RxNorm`, `Ndc`, `Cvx`     |                  |
| Tests               |                  |                            | `Loinc`          |

- **A code is always text.** As a number, `08` loses its zero and one of SNOMED CT its last digits: `read` answers `undefined` for them.
- **It says that a code is well written, not that it exists.** The lists are in your database, and each has its own license.
- **Your own codes** are a code system too, with `defineCodeSystem`.

`Diagnosis` is the `code` of a `Condition`, with one code of each classification at most:

```json
{
  "coding": [
    { "system": "http://hl7.org/fhir/sid/icd-10", "code": "K26.0" },
    { "system": "http://id.who.int/icd/release/11/mms", "code": "DA63.Z/ME24.90" }
  ],
  "text": "Acute bleeding duodenal ulcer"
}
```

`Icd11.system` is WHO's address, which [HL7's registry](https://terminology.hl7.org/7.5.0/en/NamingSystem-ICD11MMS.html) gives as the authoritative one. Colombia's guide
writes `http://hl7.org/fhir/sid/icd-11`: `AmbulatoryRDA.write` changes it on the way out.

## People

```ts
export const ana: Patient = {
  resourceType: 'Patient',
  identifier: [documentIdentifier({ documentType: 'CC', documentNumber: '1020304050' })],
  name: [personName({ given: ['Ana', 'María'], family: ['Rojas', 'Díaz'] })],
  birthDate: '1985-03-21',
};
```

The type of the document says the country, so each function serves both:

| You want                     | Write                                                             |
| ---------------------------- | ----------------------------------------------------------------- |
| A document as an input       | `IdentityDocument`, or `ColombianDocument` or `UsDocument` alone  |
| It as an `Identifier`        | `documentIdentifier({ documentType: 'CC', documentNumber: '…' })` |
| The documents of a `Patient` | `readDocuments(patient.identifier)`                               |
| An insurer                   | `payerReference({ country: 'CO', code: 'EPS010', name })`         |
| A provider                   | `providerReference({ country: 'US', code: '1234567893', name })`  |

| Colombia | What it is                                   | Its number                                    |
| -------- | -------------------------------------------- | --------------------------------------------- |
| `CC`     | Cédula de ciudadanía, of an adult citizen    | 3 to 10 digits                                |
| `TI`     | Tarjeta de identidad, of a child from seven  | 3 to 14 digits, or 8 to 10 letters and digits |
| `RC`     | Registro civil, of a younger child           | The same: one of 2000 to 2003 has letters     |
| `CN`     | Certificado de nacido vivo, of a newborn     | 3 to 20 letters and digits                    |
| `CE`     | Cédula de extranjería, of a foreign resident | 3 to 20 letters and digits                    |
| `PPT`    | Permiso por protección temporal              | 3 to 20 letters and digits                    |
| `PT`     | Permiso temporal de permanencia              | 3 to 20 letters and digits                    |
| `PE`     | Permiso especial de permanencia              | 3 to 20 letters and digits                    |
| `PC`     | PEP-TUTOR                                    | 3 to 20 letters and digits                    |
| `SC`     | Salvoconducto de permanencia                 | 3 to 20 letters and digits                    |
| `PA`     | Pasaporte                                    | 3 to 20 letters and digits                    |
| `CD`     | Carné diplomático                            | 3 to 20 letters and digits                    |
| `DE`     | Documento extranjero                         | 3 to 20 letters and digits                    |
| `RUT`    | Registro único tributario, the NIT           | 3 to 11 digits                                |
| `AS`     | Adulto sin identificar                       | 3 to 20 letters and digits                    |
| `MS`     | Menor sin identificar                        | 3 to 20 letters and digits                    |
| `SI`     | Sin identificación                           | 10 digits, which the clinic gives             |

| The United States | What it is               | Its number                                        | `issuedBy`         |
| ----------------- | ------------------------ | ------------------------------------------------- | ------------------ |
| `SS`              | Social Security number   | 9 digits                                          |                    |
| `MC`              | Medicare number (MBI)    | 11 letters and digits, never S, L, O, I, B nor Z  |                    |
| `MA`              | Medicaid number          | Up to 20 letters and digits: each state has a way | The state, `CA`    |
| `DL`              | Driver's license         | Up to 20 letters and digits                       | The state, `CA`    |
| `PRC`             | Permanent resident card  | 5 to 20 letters and digits                        |                    |
| `PPN`             | Passport, of any country | 5 to 20 letters and digits                        | The country, `USA` |

From the [Ministry's guide](https://vulcano.ihcecol.gov.co/CodeSystem-ColombianPersonIdentifier.html) and [HL7's list](https://hl7.org/fhir/R4/v2/0203/index.html).
A number has no points, spaces nor dashes, and its letters are capitals. Nube refuses one that its type cannot have, before anybody asks a payer: `A CC has 3 to 10 digits.` What a payer answers
is never refused for it.

### A person with no document

| Who                                          | Colombia                                                                                                          |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| A newborn                                    | `CN`, which the doctor gives at birth, until there is an `RC`. The Ministry leaves none without one               |
| A child whom nobody can identify             | `MS`, with the number that the health authority gives                                                             |
| An adult whom nobody can identify            | `AS`, the same way                                                                                                |
| A Colombian or a migrant who has no document | `SI`: the first 5 characters of the clinic's REPS code, and 5 digits that the clinic counts, such as `0500100017` |
| Somebody who is not born yet                 | No document. A payer that has a code for it answers `custom`                                                      |

By [the Ministry's rules for RIPS](https://www.minsalud.gov.co/sites/rid/Lists/BibliotecaDigital/RIDE/DE/OT/doc-tec1-tecnicas-datos-validacion-rips-fev-salud.pdf). In the United States a newborn may have no
number for weeks: leave the document out, and give the `Patient` the clinic's own number, an `Identifier` of type `MR`.

## Read what a source says

`readResource` puts each fact in its field, whatever shape the source has:

```ts
readResource(
  Observation,
  {
    status: 'final',
    code: { system: Loinc.system, code: '2345-7' },
    value: quantity(90, 'mg/dL'),
    analyzer: 'Cobas 6000',
  },
  { extensionUrl: 'https://acme.example/fhir/' },
);
```

```json
{
  "resourceType": "Observation",
  "status": "final",
  "code": { "coding": [{ "system": "http://loinc.org", "code": "2345-7" }] },
  "valueQuantity": { "value": 90, "unit": "mg/dL", "system": "http://unitsofmeasure.org", "code": "mg/dL" },
  "extension": [{ "url": "https://acme.example/fhir/analyzer", "valueString": "Cobas 6000" }]
}
```

- What FHIR has no field for is an extension of its name. Nothing is lost.
- A repeated primitive keeps its extensions in the same positions. For example, `_given: [null, detail]` describes the second given name.
- A required primitive keeps the reason the source supplied in its companion field, such as `_status`. A required field the source omitted altogether gets HL7's [`data-absent-reason`](https://hl7.org/fhir/R4/extension-data-absent-reason.html).
- Empty text and empty lists are left out. A `null` in either array holds a position when the other side has information. An array of only placeholders is left out.

The result may be partial. Use `checkSchema(Observation, record)` before sending an observation. A reason in `_status` records what the source withheld. A required status code can still be missing.

## Store it

Keep the resource whole in a JSON column, beside the few columns you search by:

```ts
import type { Patient } from '@arbol-ai/nube/fhir';
import { index, jsonb, primaryKey, snakeCase, varchar } from 'drizzle-orm/pg-core';

export const patients = snakeCase.table(
  'patients',
  {
    organizationId: varchar({ length: 255 }).notNull(),
    id: varchar({ length: 64 }).notNull(),
    documentType: varchar({ length: 3 }).notNull(),
    documentNumber: varchar({ length: 20 }).notNull(),
    resource: jsonb().$type<Patient>().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.organizationId, table.id] }),
    index('patients_document_type_document_number_idx').on(
      table.organizationId,
      table.documentType,
      table.documentNumber,
    ),
  ],
);
```

The id of the row is the `id` of the resource, [`PatientId.create()`](ids.md#a-fhir-resource). Check what an older version wrote with `readSchema(Patient, row.resource)`.

A date inside a resource is text. FHIR allows a year or a month alone (`1985`, `1985-03`). A complete day must exist in the calendar, including in a `dateTime` or an `instant`. Everywhere else it is [`Temporal`](schemas-and-validation.md#dates).

## Give one to an agent

`Patient` whole takes about 10,000 tokens. Take the fields the agent fills:

```ts
input: Type.Pick(Patient, ['name', 'birthDate', 'gender', 'telecom'], { additionalProperties: false }),
```

## What it does not check

HL7's rules in FHIRPath, whether a reference exists, a resource inside another beyond its `resourceType`, and lists of more than 300 codes. What a country asks beyond
FHIR is in [its guide](interoperability.md).
