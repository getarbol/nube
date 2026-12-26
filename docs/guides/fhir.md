# Publish health data

`@arbol-ai/nube/fhir` holds the values that services with health data publish alike: a coded value, and a diagnosis in ICD-10
(CIE-10), in ICD-11 (CIE-11) or in both. Each has the shape [HL7 FHIR R4](https://hl7.org/fhir/R4/datatypes.html) gives it, so a
diagnosis goes into the `code` of a FHIR `Condition` as it is, and comes out of one the same way.

```ts
// routes/v1/patients/$patientId/conditions.post.ts
import { defineHandler } from '@arbol-ai/nube';
import { Diagnosis } from '@arbol-ai/nube/fhir';

import { Scope } from '#auth';
import { addCondition, Condition, PatientId } from '#lib/conditions';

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

A caller sends either classification, or both, to `POST /api/v1/patients/{patientId}/conditions`:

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
classification answer it too, at `/diagnosis/coding`.

## What it exports

Each schema is also a type of the same name. The entry needs no Worker runtime, so a page imports it too.

| Export                                | Holds                                                                        |
| ------------------------------------- | ---------------------------------------------------------------------------- |
| `Diagnosis`                           | A code of ICD-10, of ICD-11 or one of each, and `text`, what a person wrote  |
| `Icd10Coding`, `Icd11Coding`          | A code of one classification, with its `system`, `version` and `display`     |
| `Icd10Code`, `Icd11Code`              | The code alone, for a column, a search or a path                             |
| `Coding`                              | A code of any system, such as a procedure or a medicine, as FHIR `Coding`    |
| `CodeableConcept`                     | One meaning in several systems and in words, as FHIR `CodeableConcept`       |
| `ICD_10`, `ICD_11`, `ICD_11_COLOMBIA` | The URI of each system, [two of them for ICD-11](#choose-the-name-of-icd-11) |

`Coding` requires its `system` and its `code`, which FHIR lets out: a code says nothing without the system it belongs to. Write
what has no code in the `text` of a `CodeableConcept`.

## How a code is written

| Classification | Admits                                                                                  | Refuses                                                                                        |
| -------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| ICD-10         | `A09.0`, with the point that FHIR asks for, and `A090` or `I10X`, as Colombia writes it | National editions with a system of their own, such as the ICD-10-CM of the United States       |
| ICD-11         | `1A03.0`; `DA63.Z/ME24.90`, two codes for one condition; `1C41&XN6P4`, an extension     | The letters `O` and `I`, which WHO leaves out, and an extension alone, which says no condition |

Nube never rewrites a code. `A09.0` and `A090` are the same diagnosis in two texts, so store one of them, and turn the other into it
where it arrives.

The rule says that a code is well written, not that it exists. Look it up in the catalog of your database, which each country
publishes on its own dates, and refuse there the one that is not in force.

## Choose the name of ICD-11

FHIR names a code system by its URI, and ICD-11 goes by two:

| Constant          | URI                                    | Who names it so                                                                                                                                  |
| ----------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ICD_11`          | `http://id.who.int/icd/release/11/mms` | WHO, and [HL7's registry](https://terminology.hl7.org/NamingSystem-ICD11MMS.html)                                                                |
| `ICD_11_COLOMBIA` | `http://hl7.org/fhir/sid/icd-11`       | [Colombia's guide](https://vulcano.ihcecol.gov.co/StructureDefinition-ConditionRDA.html) for the RDA, the summary sent to the Ministry of Health |

`Diagnosis` admits either, and answers the one it was given. Write one of them alone in your database. A service whose documents go
to Colombia's Ministry of Health writes `ICD_11_COLOMBIA`; that guide, in its version 1.0.3, requires the ICD-10 code of every diagnosis and takes
the ICD-11 one beside it.

## What stays in your service

- **The lists of codes.** Nube carries none. WHO publishes ICD-11 under [CC BY-ND 3.0 IGO](https://icd.who.int/docs/icd-api/license):
  a product may show its codes and titles unchanged, citing WHO, and a translation or a table that turns ICD-10 into ICD-11 needs WHO's
  agreement. Read the terms of the edition you load.
- **Whole resources.** To read or write a `Patient` or a `Bundle`, take FHIR's own types from
  [`@types/fhir`](https://www.npmjs.com/package/@types/fhir), and check what arrives with a schema of the fields you use.
- **People and their documents.** A patient, an insurer and an identity document are records of the service that owns them.
