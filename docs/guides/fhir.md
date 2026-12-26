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

| What you answer                                             | Its `output`                         | How a reader tells it apart                                                            |
| ----------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------- |
| One resource                                                | `Patient`                            | `resourceType: 'Patient'`, which every FHIR resource has                               |
| A list                                                      | `List(Patient)`                      | `object: 'list'`, with `data` and `hasMore`: [Nube's lists](database.md), of resources |
| What a payer said of a person                               | `Affiliation`, `List(Authorization)` | `object: 'affiliation'`, one plain object and no FHIR: [see below](#ask-a-payer)       |
| Records for a system that speaks FHIR, such as a ministry's | `Bundle`                             | `resourceType: 'Bundle'`, with each resource in `entry`                                |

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

What the portal of a payer says of a person is no record of their care: answer it as [one plain object](#ask-a-payer).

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
summary sent to the Ministry of Health, writes `http://hl7.org/fhir/sid/icd-11` in its version 1.0.3, a name HL7 has not registered.
[`AmbulatoryRDA.write`](interoperability.md) puts that one in the document you send there; turn it into `ICD_11` in what you receive. The same guide
requires the ICD-10 code of every diagnosis, and takes the ICD-11 one beside it.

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
apart, in HL7's own extensions, so nobody has to guess where one ends.

What each country asks of a record it receives, such as Colombia's RDA, is a guide: `PatientRDA.write` and `AmbulatoryRDA.write` say it from the
same resources. See [Exchange records with other systems](interoperability.md).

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
`t.Union([ColombianDocument, UsDocument])`. A member number of a payer is no document: it is the `contractNumber` of an `Affiliation`.

## Ask a payer

Not every answer is a FHIR resource. A record of someone's care is one: it is stored, joined to others and sent to other systems. What a payer's
portal says when you ask it, whether it covers a person and what it authorized, is read once by whoever asked. Answer it as one plain object, with
the same fields for every payer:

```json
{
  "object": "affiliation",
  "status": "active",
  "payerStatus": "ACTIVO",
  "payerCode": "EPS017",
  "payerName": "EPS Famisanar",
  "regime": "contributory",
  "payerRegime": "CONTRIBUTIVO",
  "affiliateType": "contributor",
  "payerAffiliateType": "COTIZANTE",
  "category": "A",
  "primaryProviderName": "IPS Norte",
  "validFrom": "2020-01-01",
  "patient": {
    "documentType": "CC",
    "documentNumber": "1020304050",
    "fullName": "ANA MARIA ROJAS DIAZ",
    "phone": "+573001234567"
  },
  "details": { "contributedWeeks": 412 },
  "blankFields": ["details.specialAgreement"],
  "checkedAt": "2026-12-26T15:00:00Z"
}
```

| The question                          | Its `output`          | Its permission                    | When there is none                                                     |
| ------------------------------------- | --------------------- | --------------------------------- | ---------------------------------------------------------------------- |
| Does this payer cover the person?     | `Affiliation`         | `<namespace>:affiliations:read`   | `status: 'not_found'`, which says nothing of another payer             |
| What did it authorize for the person? | `List(Authorization)` | `<namespace>:authorizations:read` | An empty list, as [every other list](database.md)                      |
| Anything else a portal answers        | An object of your own | The plural of its `object`        | Its own `status`, with `object`, `checkedAt` and the rest as these two |

The permission is the plural of `object` and the verb, so whoever reads one answer knows which permission gives it, whatever the payer.

- **A word is a code, with the word beside it.** `status` is the one to compare, and `payerStatus` is what the portal says. So are `regime` and
  `affiliateType`.
- **Nothing is `null`.** A field the payer does not show is not there. One it shows and leaves blank is named in `blankFields`.
- **Nothing is made up, and nothing is lost.** What only one payer says has a name in `details`. What nobody has named yet is in `customFields`.
- A person with several contracts has the one in force in the fields, and the others in `details`.

### Map a payer

One table says where the portal shows each field. It is the only place that knows the portal's titles and words:

```ts
// lib/affiliation.ts
import { Affiliation, PatientSummary, payerMapping, readDay, t } from '@arbol-ai/nube';
import { readPhone } from '@arbol-ai/nube/phone';

export const affiliation = payerMapping(Affiliation, {
  status: 'Estado',
  regime: 'Régimen',
  affiliateType: 'Tipo de afiliado',
  category: 'Categoría',
  primaryProviderName: 'IPS primaria',
  validFrom: { title: 'Fecha de afiliación', read: readDay('DD/MM/YYYY') },
  patient: payerMapping(PatientSummary, {
    documentType: 'Tipo de documento',
    documentNumber: 'Número de documento',
    fullName: 'Nombre',
    phone: { title: 'Teléfono', read: readPhone('CO') },
  }),
  details: {
    contributedWeeks: {
      title: 'Semanas cotizadas',
      description: 'Weeks the person has paid for.',
      schema: t.Integer({ minimum: 0 }),
      read: Number,
    },
    specialAgreement: { title: 'Convenio especial', description: 'The agreement the person is in.' },
  },
});
```

A title is found whatever its capitals, accents and colons, so `Categoría` also finds `CATEGORIA:`. Several titles are read as one text, in order:
`givenName: { title: ['Primer nombre', 'Segundo nombre'] }`. A detail that the service works out, such as the person's other contracts, has no `title`,
and `read` takes it beside what the portal shows, in `details`.

`affiliation.schema` is the `output` of the operation, with each detail by its name and its type. `affiliation.read` takes what the portal shows, by its
titles, and what the service knows on its own:

```ts
// routes/v1/affiliations/lookup.get.ts
import { defineHandler } from '@arbol-ai/nube';
import { ColombianDocument } from '@arbol-ai/nube/fhir';

import { Scope } from '#auth';
import { affiliation } from '#lib/affiliation';
import { readSheet } from '#lib/portal';

export default defineHandler({
  description: 'Say whether the payer covers a person.',
  permissions: [Scope.AFFILIATIONS_READ],
  mcp: 'affiliations_lookup',
  openapi: true,
  input: ColombianDocument,
  output: affiliation.schema,
  handler: async ({ input }) => {
    const sheet = await readSheet(input);
    const own = { payerCode: 'EPS017', payerName: 'EPS Famisanar', checkedAt: new Date().toISOString() };
    return sheet ? affiliation.read(sheet, own) : affiliation.read({}, { ...own, status: 'not_found' });
  },
});
```

| The portal                                    | The answer                                                            |
| --------------------------------------------- | --------------------------------------------------------------------- |
| Says a word that Nube knows, `COTIZANTE`      | `affiliateType: 'contributor'`, and `payerAffiliateType: 'COTIZANTE'` |
| Says one that nobody has mapped, `REACTIVADO` | `status: 'custom'`, and `payerStatus: 'REACTIVADO'`                   |
| Leaves a field blank, or writes only `-`      | Its name in `blankFields`                                             |
| Shows a field that is not in the table        | `customFields`, as text, under the title it has there                 |
| Writes `N/A` where a number or a day goes     | `customFields`, with that text, and no number made up                 |

`customFields` and `custom` are for the day a portal changes, not for a field you know. Log their titles, never their values, and add each to the
table: a word in `words`, and a field in `details`. It moves to a field of its own when three payers give it, so the common part stays small.

An authorization has a table for itself and one for each row of its services: `services: rows.map((row) => service.read(row, {}))`. An answer that is
not about the person is an error, never a `status`: `UPSTREAM_UNAVAILABLE` for a portal that did not answer, and an error of your own for one that
asks for more, such as which site to look in.

### Say what each status means

Two words that say different things have two codes. Nube has the words that payers share, in Spanish and in English, whatever their capitals and
accents, and `ANULADA` is `ANULADO`:

| `status` of an `Authorization` | A payer says             | What it means                                                   |
| ------------------------------ | ------------------------ | --------------------------------------------------------------- |
| `requested`                    | Solicitada, radicada     | Asked for, and not looked at yet                                |
| `in_review`                    | En proceso de auditoría  | Under review, and not approved                                  |
| `approved`                     | Aprobada, autorizado     | Approved as asked for                                           |
| `partially_approved`           | Aprobada parcialmente    | Approved for less                                               |
| `modified`                     | Modificada               | Approved for something else                                     |
| `denied`                       | Negada                   | The payer said no                                               |
| `not_required`                 | No requiere autorización | The service needs none                                          |
| `by_agreement`                 | Por convenio             | Under the agreement of the payer with the clinic                |
| `issued`                       | Generada                 | Issued for the person, and not delivered yet                    |
| `directed`                     | Direccionada             | Sent to the clinic that will give the care                      |
| `processed`                    | Tramitado                | The payer finished with it. It does not say that it approved it |
| `delivered`                    | Entregada                | Delivered. It does not say that the care was given              |
| `valid`                        | Vigente                  | Within its dates                                                |
| `available`                    | Disponible               | Not used yet                                                    |
| `used`                         | Atendido                 | The care was given                                              |
| `paid`                         | Pagada                   | Paid. It does not say how much the person paid                  |
| `expired`                      | Vencida                  | Its time is over                                                |
| `voided`                       | Anulada                  | Annulled, often because another took its place                  |
| `cancelled`                    | Cancelada                | Cancelled before it was used                                    |
| `custom`                       | Any other word           | Read `payerStatus`                                              |
| `not_reported`                 | Nothing                  | The payer shows no status                                       |

| `status` of an `Affiliation` | A payer says                             | Covers the person today |
| ---------------------------- | ---------------------------------------- | ----------------------- |
| `active`                     | Activo, vigente, habilitado, `AC`        | Yes                     |
| `job_protected`              | Protección laboral, `PL`                 | Yes, for a time         |
| `suspended`                  | Suspendido                               | No                      |
| `suspended_for_payment`      | Suspensión por mora, `SM`                | No                      |
| `suspended_for_documents`    | Suspensión por falta de documentos, `SD` | No                      |
| `inactive`                   | Inactivo, no vigente, inhabilitado       | No                      |
| `withdrawn`                  | Retirado, `RE`                           | No                      |
| `disenrolled`                | Desafiliado                              | No                      |
| `transferred`                | Trasladado                               | No, another payer does  |
| `multi_enrolled`             | Multiafiliado                            | Not settled             |
| `cancelled`                  | Cancelado                                | No                      |
| `deceased`                   | Fallecido, `AF`                          | No                      |
| `not_found`                  | Nobody with that document                | Not by this payer       |
| `custom`                     | Any other word                           | Read `payerStatus`      |
| `not_reported`               | Nothing                                  | The payer does not say  |

The codes with two letters are those of [Colombia's register](https://normograma.supersalud.gov.co/compilacion/docs/resolucion_adres_0762_2023.htm), BDUA, and so
are those of `affiliateType`: `contributor` (cotizante, `C`), `head_of_household` (cabeza de familia, `F`), `subscriber` (titular), `beneficiary` (`B`) and
`additional` (`A`). No rule of Colombia lists the statuses of an authorization, so theirs are the words that portals show, with the
decisions of [Da Vinci PAS](https://hl7.org/fhir/us/davinci-pas/) for the United States.

A payer that uses a word in its own way says so in its table, and what it means there reaches whoever reads the API:

```ts
status: {
  title: 'Estado',
  words: { 'NO AFILIADO': 'not_found' },
  description: 'VIGENTE covers the person until the end of the month.',
},
```

### Keep the payer's own codes apart

A payer may have a code of its own for a service, and it may look like one of the country: `8902011` is not `890201`. So each has its field:

| The payer shows                      | The service in the answer                                                         |
| ------------------------------------ | --------------------------------------------------------------------------------- |
| The code of the country alone        | `serviceCode: '890201'`, `serviceCodeSystem: 'cups'`                              |
| Its own code, and nobody knows which | `payerServiceCode: 'CE-01'`, and no `serviceCode`                                 |
| Its own code, once somebody confirms | `serviceCode: '890201'`, `serviceCodeSystem: 'cups'`, `payerServiceCode: 'CE-01'` |

Compare `serviceCode` alone. Never make one by cutting or completing the payer's: whoever books with it would book another service. Keep the pairs that
somebody confirmed in a table of your service.

### Days and phone numbers

A day is `YYYY-MM-DD` and a phone number is E.164, `+573001234567`, whatever the portal writes:

| The portal writes | Read it with              | It answers      |
| ----------------- | ------------------------- | --------------- |
| `21/03/1985`      | `readDay('DD/MM/YYYY')`   | `1985-03-21`    |
| `03/21/1985`      | `readDay('MM/DD/YYYY')`   | `1985-03-21`    |
| `300 123 4567`    | `readPhone('CO')`         | `+573001234567` |
| `(212) 555-0123`  | `readPhone('US')`         | `+12125550123`  |
| `1.020.304.050`   | Nothing: `documentNumber` | `1020304050`    |

`readPhone` is of `@arbol-ai/nube/phone` and needs `libphonenumber-js`, which has the rules of every country. A text that is no day or no phone number, such as an old
number of seven digits or one with asterisks, goes to `customFields` as it came. `documentType` has the
[codes of each country](#the-documents-of-each-country), and Nube reads `Cédula de ciudadanía` as `CC`.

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
- **A national guide**, such as Colombia's for the RDA, which asks for more than FHIR does. [Write it as that guide](interoperability.md) and `missing` says what it lacks.

## What stays in your service

- **The lists of codes.** Nube carries none. WHO publishes ICD-11 under [CC BY-ND 3.0 IGO](https://icd.who.int/docs/icd-api/license):
  a product may show its codes and titles unchanged, citing WHO, and a translation or a table that turns ICD-10 into ICD-11 needs WHO's
  agreement. Read the terms of the edition you load.
- **What is not health data.** Declare it with `t.Object`, and take the names of its fields from the
  [conventions](../../.agents/skills/nube/references/conventions.md#one-name-for-each-thing).
