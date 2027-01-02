# Examples

Two services of a clinic, in files short enough to read whole:

| Example            | What it is                                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`payer`](payer)   | **An integration.** It asks a payer's portal who is covered and what is authorized. The smallest service there is: it stores nothing.                                     |
| [`clinic`](clinic) | **A health record** in [FHIR](../docs/guides/fhir.md). It keeps patients and their tests, answers an encounter as Colombia's RDA, and uses each piece of Cloudflare once. |

They run on your machine with no account, and everything in them is invented:

```sh
bun install
bun run build
bun run examples   # builds both, writes their local keys to .dev.vars, and follows one lab request

cd examples/payer && bun run dev    # in one terminal
cd examples/clinic && bun run dev   # in another
```

`vp dev` prints one line for everything that runs, and serves Cloudflare's Local Explorer, with traces, logs, crons, Workflows and
stored data, at the address it shows.

## Follow one lab request

1. An agent, or a person's system, creates a patient and asks for a test: `create_patient`, then `request_lab_test`.
2. The clinic starts a Workflow, which asks the payer's API whether the person is covered.
3. The laboratory sends the result in a signed webhook, and the Workflow goes on.
4. The result is kept as an `Observation`, the report goes to R2, and a queue tells the team.
5. The use of the service is counted: `GET /api/v1/usage` says how much.

CI does this on every pull request. A branch also gets a [Preview](../docs/guides/staging.md) of each on Cloudflare, as
[CONTRIBUTING.md](../CONTRIBUTING.md#check-your-change) says.

## How each one is divided

The clinic has a folder of `lib/` for each resource, and a file of `routes/` for each operation:

| File                               | What it holds                                                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `lib/patients/schemas.ts`          | The contract: `ClinicPatient`, `ClinicPatients`, `CreatePatient` and `ListPatients`. Each is a schema and a type |
| `lib/patients/patients.ts`         | A function for each operation: `listPatients`, `getPatient` and `createPatient`                                  |
| `routes/v1/patients/index.post.ts` | What the operation takes, answers and refuses, and who may call it. Its handler calls that function              |

One name goes all the way: `POST /v1/patients` is `patients.create` in the OpenAPI document, it takes `CreatePatient`, and
`createPatient` does it. A function takes Nube's `Context` and throws its own errors, and a route that does not declare
them does not compile. `nube gen route` divides a new resource the same way.

## Read an encounter as Colombia asks for it

Two invented encounters are in [`lib/encounters/invented-encounters.ts`](clinic/lib/encounters/invented-encounters.ts). With the clinic running, ask for
each from its folder, with the key that `bun run examples` left in `.dev.vars`:

```sh
source .dev.vars
curl -H "authorization: Bearer $CLINIC_API_KEY" localhost:5173/api/v1/encounters/encounter-01jgfjjz00e008000000000001/summary
```

- Ana's, which ends in `1`, is the whole document, a `Bundle`.
- Luis's, which ends in `2`, lacks his day of birth: 409 `RECORD_INCOMPLETE`, at `/patient/birthDate`. `…/summary/issues`
  says the same before anything goes out, and so does the tool `check_encounter_summary` to an agent.

## An integration

`bun create nube acme-insurer --payer` makes one like it, out of these same files, with its portal left to write.

| I want to see                                   | In                                                                                                                               |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| A lookup that is also an MCP tool               | [`affiliations/lookup.get.ts`](payer/routes/v1/affiliations/lookup.get.ts)                                                       |
| A list of what a payer authorized               | [`authorizations/index.get.ts`](payer/routes/v1/authorizations/index.get.ts)                                                     |
| A payer's words in the names every payer shares | [`lib/answers.ts`](payer/lib/answers.ts), with [`payerMapping`](../docs/guides/payers.md#map-a-payer)                            |
| How it enters a website that has no API         | [`lib/portal.ts`](payer/lib/portal.ts), with [`portalSession`](../docs/guides/provider-integrations.md#a-website-without-an-api) |
| The cases that every integration answers alike  | [`tests/examples.ts`](payer/tests/examples.ts)                                                                                   |
| An API key, on the API and on MCP               | [`auth.ts`](payer/auth.ts)                                                                                                       |
| A Preview that takes everything as production   | [`nube.config.ts`](payer/nube.config.ts)                                                                                         |

## A health record

| I want to see                                           | In                                                                                                                                                                  | Made with                                                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Route that is also an MCP tool                          | [`patients/index.post.ts`](clinic/routes/v1/patients/index.post.ts)                                                                                                 | `nube gen route POST /v1/patients --mcp`                                                         |
| List with pages                                         | [`patients/index.get.ts`](clinic/routes/v1/patients/index.get.ts)                                                                                                   | `nube gen route GET /v1/patients`                                                                |
| List by a range of days                                 | [`service-requests/index.get.ts`](clinic/routes/v1/service-requests/index.get.ts)                                                                                   |                                                                                                  |
| Search by conditions, with a total when asked for       | [`service-requests/search.get.ts`](clinic/routes/v1/service-requests/search.get.ts), with [`lib/service-requests/search.ts`](clinic/lib/service-requests/search.ts) |                                                                                                  |
| Only some fields of a FHIR resource                     | [`lib/patients/schemas.ts`](clinic/lib/patients/schemas.ts)                                                                                                         |                                                                                                  |
| An encounter as Colombia's RDA                          | [`summary/index.get.ts`](clinic/routes/v1/encounters/$encounterId/summary/index.get.ts), with [`lib/encounters/encounters.ts`](clinic/lib/encounters/encounters.ts) |                                                                                                  |
| What it lacks, told to anybody and to an agent          | [`summary/issues.get.ts`](clinic/routes/v1/encounters/$encounterId/summary/issues.get.ts)                                                                           | `nube gen route GET '/v1/encounters/$encounterId/summary/issues' --tool check_encounter_summary` |
| Ids with their kind                                     | [`lib/patients/schemas.ts`](clinic/lib/patients/schemas.ts), with [`defineResourceId`](../docs/guides/ids.md#a-fhir-resource)                                       |                                                                                                  |
| Error of my own                                         | [`errors.ts`](clinic/errors.ts), thrown in [`lib/patients/patients.ts`](clinic/lib/patients/patients.ts)                                                            |                                                                                                  |
| Workflow: wait for an event, retry, never repeat a step | [`workflows/process-lab-request.ts`](clinic/workflows/process-lab-request.ts)                                                                                       | `nube gen workflow process-lab-request`                                                          |
| Call to another service, by its HTTP API                | [`lib/payer.ts`](clinic/lib/payer.ts)                                                                                                                               |                                                                                                  |
| Signed webhook                                          | [`routes/hooks/lab-results.post.ts`](clinic/routes/hooks/lab-results.post.ts)                                                                                       |                                                                                                  |
| Durable Object with SQLite                              | [`durable-objects/health-records.ts`](clinic/durable-objects/health-records.ts)                                                                                     | `nube gen durable-object health-records`                                                         |
| Queue: send and consume                                 | The Workflow sends, [`queues/notifications.ts`](clinic/queues/notifications.ts) consumes                                                                            | `nube gen queue notifications`                                                                   |
| Cron                                                    | [`crons/nightly-summary.ts`](clinic/crons/nightly-summary.ts)                                                                                                       | `nube gen cron nightly-summary '0 7 * * *'`                                                      |
| Usage, counted and checked                              | [`meter.ts`](clinic/meter.ts), read in [`usage/index.get.ts`](clinic/routes/v1/usage/index.get.ts)                                                                  |                                                                                                  |
| Email received                                          | [`email/records@example.com.ts`](clinic/email/records@example.com.ts)                                                                                               | `nube gen email records@example.com`                                                             |
| Email sent                                              | [`queues/notifications.ts`](clinic/queues/notifications.ts)                                                                                                         |                                                                                                  |
| Tool only agents call, with Workers AI                  | [`mcp/tools/explain-lab-request.ts`](clinic/mcp/tools/explain-lab-request.ts)                                                                                       | `nube gen tool explain-lab-request`                                                              |
| Skill for agents, in the code and in R2                 | [`mcp/skills/request-lab-test.md`](clinic/mcp/skills/request-lab-test.md), and `mcp.skillsBucket` in [`nube.config.ts`](clinic/nube.config.ts)                      |                                                                                                  |
| File from R2                                            | [`$serviceRequestId/report.get.ts`](clinic/routes/v1/service-requests/$serviceRequestId/report.get.ts)                                                              |                                                                                                  |
| KV                                                      | [`routes/v1/summary/index.get.ts`](clinic/routes/v1/summary/index.get.ts)                                                                                           |                                                                                                  |
| Analytics Engine                                        | [`service-requests/index.post.ts`](clinic/routes/v1/service-requests/index.post.ts)                                                                                 |                                                                                                  |
| Test                                                    | [`tests/clinic.test.ts`](clinic/tests/clinic.test.ts)                                                                                                               |                                                                                                  |

The Durable Object, the Workflow, the queue, the schedule and the address are declared nowhere else: the file is the
declaration. For a database, see [Postgres with Hyperdrive](../docs/guides/database.md); for a web app, run
`bun create nube my-app`.
