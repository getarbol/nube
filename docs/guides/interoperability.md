# Exchange records with other systems

Keep one record, in [HL7 FHIR](fhir.md), and write it as each country asks for it when you send it. FHIR says what a patient is. Each
country then publishes a **guide**, which says what its own systems ask of that patient: which codes, which fields, which sections. Each thing
a guide asks for is an object of Nube with its name, and all have the same verb: `PatientRDA.write(patient)`.

| Who asks                                 | Import from                         | A whole document                                                                | One resource                   |
| ---------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------- | ------------------------------ |
| Colombia, the [RDA][rda] of its Ministry | `@arbol-ai/nube/fhir/colombia`      | `AmbulatoryRDA`, `EmergencyRDA`, `HospitalizationRDA` and `PatientStatementRDA` | `PatientRDA`, `ConditionRDA`…  |
| The United States, [US Core][us-core]    | `@arbol-ai/nube/fhir/united-states` | None: a system reads one resource at a time                                     | `UsCorePatient`, `UsCoreGoal`… |
| Any other country, the [IPS][ips]        | `@arbol-ai/nube/fhir/international` | `SummaryIPS`, the International Patient Summary                                 | `PatientIPS`, `ConditionIPS`…  |

[rda]: https://vulcano.ihcecol.gov.co/
[us-core]: https://hl7.org/fhir/us/core/
[ips]: https://hl7.org/fhir/uv/ips/

1. **Take in** what each source says with [`readResource`](fhir.md#from-the-words-of-a-source), and nothing is lost.
2. **Keep** the FHIR resource whole, with the source's own code beside the standard one. Keep nothing of a country's document: write it again.
3. **Write** it as the other system asks for it: `UsCorePatient.write(patient)`, `AmbulatoryRDA.write(visit)`.
4. **Look at `missing`** before you send. It says what the guide asks for and nobody has said.

Two verbs are all there is: `read` takes what a source says, as [the table of a payer](fhir.md#map-a-payer) does, and `write` says it as whoever receives it asks. Neither
has the name of a country, a system or a format in it, so one more of them is one more object and no new function.

## Write one resource

```ts
import { PatientRDA } from '@arbol-ai/nube/fhir/colombia';
import { UsCorePatient } from '@arbol-ai/nube/fhir/united-states';

const forColombia = PatientRDA.write(patient);
const forTheUnitedStates = UsCorePatient.write(patient);
```

Both answer the same three things, and `patient` stays as it was:

| Field      | What it has                                                                                             | An example              |
| ---------- | ------------------------------------------------------------------------------------------------------- | ----------------------- |
| `resource` | The resource as the guide asks for it, with the guide's address in `meta.profile`                       |                         |
| `missing`  | What the guide asks for and the resource does not say. Ask the clinic for it                            | `['Patient.birthDate']` |
| `leftOut`  | What the resource says and the guide has no place for. You still have it, and the other system will not | `['Patient.telecom']`   |

Nube writes what the guide fixes: the address of a code system, the name of a code in a short list, a title. **It never makes up what the clinic
did not say**, and never writes the guide's value over another. A prescription that was stopped, for a guide that takes active ones alone, has
`MedicationRequest.status` in `missing`: it is not sent as active.

## Write a document

A document is a `Bundle`: a first page, the `Composition`, and each resource it names. Give `write` everything you have of the visit, and it puts
each resource in its section. The answer has the same three things, and its `resource` is the `Bundle`.

```ts
// routes/v1/encounters/$encounterId/summary.get.ts
import { defineHandler } from '@arbol-ai/nube';
import { Bundle } from '@arbol-ai/nube/fhir';
import { AmbulatoryRDA } from '@arbol-ai/nube/fhir/colombia';

import { Scope } from '#auth';
import { EncounterId, visitOf } from '#lib/visits';

export default defineHandler({
  description: 'Read the summary of a visit as Colombia’s Ministry of Health asks for it.',
  permissions: [Scope.ENCOUNTERS_READ],
  input: { encounterId: EncounterId.schema },
  output: Bundle,
  errors: ['RECORD_INCOMPLETE'],
  async handler({ input, auth, errors }) {
    const visit = await visitOf(auth.organizationId, input.encounterId);
    const { resource, missing } = AmbulatoryRDA.write({
      id: visit.documentId,
      url: 'https://api.acme.example/fhir',
      composition: { status: 'final', date: visit.signedAt, title: 'Consulta', author: [visit.author] },
      resources: visit.resources,
      empty: visit.emptySections,
    });
    if (missing.length > 0) {
      throw errors.RECORD_INCOMPLETE({ missing });
    }
    return resource;
  },
});
```

```ts
// errors.ts
import { defineErrors, t } from '@arbol-ai/nube';

export default defineErrors({
  RECORD_INCOMPLETE: {
    status: 409,
    message: 'The record lacks data that this document asks for. Fill it in and try again.',
    dataSchema: { missing: t.Array(t.String(), { maxItems: 1000 }) },
    publicData: true,
  },
});
```

`missing` and `leftOut` have the names of fields and the ids of resources, and nothing of what the patient said.

For the summary that another country reads, change `AmbulatoryRDA` for `SummaryIPS`. The rest is the same.

- **A section with nothing** needs the clinic to say why, in `empty`: `{ sectionAllergies: 'nilknown' }` when they asked and there are none, `notasked` when nobody
  asked. Until then it is in `missing`, as `Composition.section:sectionAllergies`: an empty list does not say that a patient has no allergies. Colombia takes
  `nilknown` alone.
- **Two profiles for one resource.** Colombia writes an order for a test and one for another technology in different ways. When nothing in the resource says which
  it is, its `meta.profile` is in `missing`: write there the address of the one it is, `ServiceRequestRDA.url`.
- **Your own section.** A resource that several sections could take goes in none, and `leftOut` names it. Say which with `composition.section`, by the `code` of the section.
- **What would mean another thing goes whole.** Colombia's list of problems takes active ones, so one that is over is in `leftOut` and not in the document.

## What only one country asks for

What FHIR has no field for is an extension of the guide, with its own codes. It has the same verb, with its code or its text, and it goes in the record you keep:

```ts
import { personName } from '@arbol-ai/nube/fhir';
import type { Patient } from '@arbol-ai/nube/fhir';
import { ExtensionPatientDisability, ExtensionPatientNationality } from '@arbol-ai/nube/fhir/colombia';

export const ana: Patient = {
  resourceType: 'Patient',
  extension: [ExtensionPatientNationality.write('170', 'Colombia'), ExtensionPatientDisability.write('08')],
  name: [personName({ given: ['Ana', 'María'], family: ['Rojas', 'Díaz'] })],
};
```

The name of a code comes from the guide when its list is short, and from you when it is long, such as the countries. Another country's guide leaves these
extensions out and says so in `leftOut`.

Some guides name what everybody else does in another way: Colombia's has its own address for ICD-11 and for the two family names. Keep them as HL7 and WHO
write them. The guide changes them on the way out.

## Payers

A payer is asked in its own way in each country, and answers in one: [`Affiliation` and `Authorization`](fhir.md#ask-a-payer). In Colombia each has its portal. In the United States the
guides are [Da Vinci's](https://hl7.org/fhir/us/davinci-pas/): Nube does not write their requests.

## What it checks, and what it does not

It checks what a guide says of each element: that it is there, how many times, its fixed values, its short lists of codes, and what a reference may point to. It does not check:

- **The rules a guide writes as formulas**, in FHIRPath: that a visit is not older than one year, for Colombia, or that an NPI has the right last digit, for US Core.
- **The long lists of codes**, of more than 40: municipalities, procedures, medicines. They are in your service's database.
- **The fields of FHIR itself.** `Bundle` and `Patient` do, as the `output` of the operation.

So check with the guide's own validator before the first document you send, and when a guide changes. **Nube sends nothing**: the address, the credentials and
the terms are between the clinic and who receives it. Call it with [`createFetch`](calling-services.md).

Each guide has a version, written at the top of its module: the RDA's is 1.0.3, US Core's 9.0.0 and the IPS's 2.0.1, all of FHIR R4.

## What it weighs

A Worker carries the guides it uses, and none of the others: 8 kB with `UsCorePatient`, 14 with `PatientRDA`, 29 with `SummaryIPS` and 72 with
`AmbulatoryRDA`, minified, and a fifth of that compressed. Some 12 of them are the same code for every guide, once.

## Add a country

A guide is data. Add it to `GUIDES` in `scripts/generate-guides.ts`, with the address of its package and the name of its documents, run
`bun scripts/generate-guides.ts`, and give the new module its entry. For a clinic or a payer with rules of its own, `defineProfile`, `defineDocument` and
`defineExtension` make the same objects out of yours.
