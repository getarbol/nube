# Exchange records with other systems

Keep one record, in [FHIR](fhir.md), and `write` it as each country asks for it:

```ts
import { AmbulatoryRDA, PatientRDA } from '@arbol-ai/nube/fhir/colombia';
import { SummaryIPS } from '@arbol-ai/nube/fhir/international';
import { UsCorePatient } from '@arbol-ai/nube/fhir/united-states';

PatientRDA.write(patient); //    one resource, for Colombia
UsCorePatient.write(patient); // the same one, for the United States
AmbulatoryRDA.write(visit); //   a whole document, for Colombia's Ministry of Health
SummaryIPS.write(visit); //      the same visit, for any other country
```

| Who asks                          | Import from                         | Documents                                                                       |
| --------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------- |
| Colombia, the [RDA][rda]          | `@arbol-ai/nube/fhir/colombia`      | `AmbulatoryRDA`, `EmergencyRDA`, `HospitalizationRDA` and `PatientStatementRDA` |
| The United States, [US Core][us]  | `@arbol-ai/nube/fhir/united-states` | None: a system reads one resource at a time                                     |
| Any other country, the [IPS][ips] | `@arbol-ai/nube/fhir/international` | `SummaryIPS`                                                                    |

[rda]: https://vulcano.ihcecol.gov.co/
[us]: https://hl7.org/fhir/us/core/
[ips]: https://hl7.org/fhir/uv/ips/

`write` leaves your record as it was and answers three things:

| Field      | What it has                                                    | An example              |
| ---------- | -------------------------------------------------------------- | ----------------------- |
| `resource` | What you send, with the guide's address in `meta.profile`      |                         |
| `missing`  | What the guide asks for and nobody said. Ask the clinic for it | `['Patient.birthDate']` |
| `leftOut`  | What the guide has no place for. You still have it             | `['Patient.telecom']`   |

It fills in what the guide fixes, such as an address or a title. It never makes up what the clinic did not say.

## A document

Give it everything you have of the visit. Each resource goes in its section:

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
      empty: { sectionAllergies: 'nilknown' },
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
export default defineErrors({
  RECORD_INCOMPLETE: {
    status: 409,
    message: 'The record lacks data that this document asks for. Fill it in and try again.',
    dataSchema: { missing: t.Array(t.String(), { maxItems: 1000 }) },
  },
});
```

- **An empty section says why**, in `empty`: `nilknown` when they asked and there is none, `notasked` when nobody asked. Colombia takes `nilknown` alone.
- **A resource that fits several sections** goes in none, and is in `leftOut`: name its section in `composition.section`.

## What only one country asks for

It is an extension of the guide, with the same verb, and it goes in the record you keep:

```ts
export const ana: Patient = {
  resourceType: 'Patient',
  extension: [ExtensionPatientNationality.write('170', 'Colombia'), ExtensionPatientDisability.write('08')],
};
```

## What it does not do

- It sends nothing: call the other system with [`createFetch`](calling-services.md).
- It does not check the rules a guide writes in FHIRPath, nor its lists of more than 40 codes. Use the guide's own validator before your first document.

The versions are RDA 1.0.3, US Core 9.0.0 and IPS 2.0.1, all of FHIR R4. A Worker carries only the guides it uses.

## Add a country

A guide is data. Add its package to `GUIDES` in `scripts/generate-guides.ts` and run `bun scripts/generate-guides.ts`. For rules of your own, use
`defineProfile`, `defineDocument` and `defineExtension`.
