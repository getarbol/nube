# Ask a payer

Whether a payer covers a person, and what it authorized: one plain object, with the same fields for every payer.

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
    "fullName": "Ana Maria Rojas Diaz",
    "phone": "+573001234567"
  },
  "details": { "contributedWeeks": 412 },
  "blankFields": ["details.specialAgreement"],
  "timeZone": "America/Bogota",
  "checkedAt": "2026-12-26T15:00:00Z"
}
```

| The question              | `output`              | Permission            | When there is none    |
| ------------------------- | --------------------- | --------------------- | --------------------- |
| Does it cover the person? | `Affiliation`         | `affiliations:read`   | `status: 'not_found'` |
| What did it authorize?    | `List(Authorization)` | `authorizations:read` | An empty list         |

- **A word is a code, with the word beside it**: `status` and `payerStatus`, `regime` and `payerRegime`. A `documentType` and a `sex` say it all, so theirs is there only for `custom`.
- **A day is `2026-12-26`, and an instant is in UTC**, `2026-12-26T15:00:00Z`. `timeZone` is where the payer is, to say its hour there.
- **Names and codes are in English.** The payer's words, its services and its plans stay as it writes them.
- **Nothing is `null`.** What the payer does not show is not there, and what it leaves blank is in `blankFields`.
- **Nothing is lost.** What only this payer says is in `details`, and what nobody has mapped is in `customFields`.

## Map a payer

One table says where the portal shows each field:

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

Titles match whatever their capitals and accents, and several are read as one: `title: ['Primer nombre', 'Segundo nombre']`. Then `schema` is the `output` and `read` makes the answer:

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
    const own = {
      payerCode: 'EPS017',
      payerName: 'EPS Famisanar',
      timeZone: 'America/Bogota',
      checkedAt: Temporal.Now.instant(),
    };
    return sheet ? affiliation.read(sheet, own) : affiliation.read({}, { ...own, status: 'not_found' });
  },
});
```

### The documents a portal takes

`ColombianDocument` has the types of the Ministry of Health. A portal has some of them, and sometimes one of its own: name what it can look for, and each
is described and its number checked.

```ts
// lib/document.ts
import { PayerDocument } from '@arbol-ai/nube';

export const Document = PayerDocument(['CC', 'TI', 'RC', 'CE', 'PA', 'PPT', 'NU']);
```

Never type the list by hand. The build refuses `t.Enum(['CC', 'TI'])`, even when each code is right: nothing would say what each one is, or check its number. A code that Nube does
not have goes beside its list, `t.Union([Document.properties.documentType, t.Enum(['NT'])])`. To compare two documents, read both with
[`readDocument`](schemas-and-validation.md#identity-documents).

These are in no list of the Ministry, so a `Patient` of FHIR, an RDA and RIPS have none:

| Type | Document                                                                                                              |
| ---- | --------------------------------------------------------------------------------------------------------------------- |
| `NU` | Número único de identificación (NUIP), of a payer that does not say whether the document is an `RC`, a `TI` or a `CC` |
| `PD` | Pasaporte diplomático. A `CD` is the carné                                                                            |
| `TE` | Tarjeta de extranjería, which foreign minors had before the `CE` was also theirs                                      |
| `RM` | Registro médico, of a doctor                                                                                          |

### What it answers

| The portal                     | The answer                                                            |
| ------------------------------ | --------------------------------------------------------------------- |
| Says `COTIZANTE`               | `affiliateType: 'contributor'`, and `payerAffiliateType: 'COTIZANTE'` |
| Says `REACTIVADO`, new to Nube | `status: 'custom'`, and `payerStatus: 'REACTIVADO'`                   |
| Says `NACIDO VIVO`             | `documentType: 'CN'`                                                  |
| Says a document `ME`           | `documentType: 'custom'`, and `payerDocumentType: 'ME'`               |
| Leaves a field blank           | Its name in `blankFields`                                             |
| Shows a field not in the table | `customFields`, under its title                                       |
| Writes `N/A` where a day goes  | `customFields`, and no day made up                                    |

`custom` and `customFields` are for the day a portal changes. Add the word to `words` and the field to `details`:

```ts
status: { title: 'Estado', words: { 'NO AFILIADO': 'not_found' } },
```

Each service of an authorization has a table of its own. Give it as `services`, so the contract says what its `details` are, and read each row
with it:

```ts
// lib/authorization.ts
export const service = payerMapping(AuthorizedService, {
  serviceName: 'Servicio',
  details: { site: { title: 'Sede', description: 'Where the person receives the service.' } },
});
export const authorization = payerMapping(Authorization, {
  id: 'Número',
  status: 'Estado',
  services: service,
});

authorization.read(sheet, { ...own, services: rows.map((row) => service.read(row, {})) });
```

A list of authorizations with `details` of the payer has a name of its own: `List(authorization.schema, { $id: 'FamisanarAuthorizationList' })`.

[`examples/payer`](../../examples/payer) has it all: a status of each kind, a newborn, a word that nobody has mapped, and its tests. To start one of your own,
run `bun create nube acme-insurer --payer`, as [Build a provider integration](provider-integrations.md#start) shows.

A portal that does not answer is an error, `UPSTREAM_UNAVAILABLE`, never a `status`.

## Statuses

Two words that say different things have two codes.

| `status` of an `Authorization` | A payer says             | What it means                                                   |
| ------------------------------ | ------------------------ | --------------------------------------------------------------- |
| `requested`                    | Solicitada               | Asked for                                                       |
| `filed`                        | Radicada                 | Received by the payer, with a number of its own                 |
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

Two-letter codes are those of [BDUA](https://normograma.supersalud.gov.co/compilacion/docs/resolucion_adres_0762_2023.htm), Colombia's register.

## Codes of the payer

`8902011` may look like `890201` and be another service, so each has its field:

| The payer shows                    | The answer                                                                        |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| The code of the country            | `serviceCode: '890201'`, `serviceCodeSystem: 'cups'`                              |
| Its own, and nobody knows which    | `payerServiceCode: 'CE-01'`                                                       |
| Its own, once somebody confirms it | `serviceCode: '890201'`, `serviceCodeSystem: 'cups'`, `payerServiceCode: 'CE-01'` |

Read it with `Cups.read(shown)`, which answers `undefined` for what is not written as a CUPS. Never cut or complete a payer's code.

## Days and phone numbers

| The portal writes       | Read it with                                    | It answers             |
| ----------------------- | ----------------------------------------------- | ---------------------- |
| `21/03/1985`            | `readDay('DD/MM/YYYY')`                         | `1985-03-21`           |
| `03/21/1985`            | `readDay('MM/DD/YYYY')`                         | `1985-03-21`           |
| `21/03/2026 3:05 p. m.` | `readTimestamp('DD/MM/YYYY', 'America/Bogota')` | `2026-03-21T20:05:00Z` |
| `300 123 4567`          | `readPhone('CO')`                               | `+573001234567`        |
| `(212) 555-0123`        | `readPhone('US')`                               | `+12125550123`         |

`readPhone` is in `@arbol-ai/nube/phone` and needs `libphonenumber-js`.

## Names

A portal that shouts `ANA DE LA CRUZ` answers `Ana de la Cruz`: the names of a `PatientSummary` and the city and state of its address are read so by themselves.
For a name in `details`, say it:

```ts
referrerName: { title: 'Remitente', description: 'Who asked for it.', read: readName },
```

No accent is added, and a name that already has small letters stays as it is. The names of a clinic, a plan or a service stay as the payer writes them, since `IPS`, `ESE` and `TAC` are no names.
