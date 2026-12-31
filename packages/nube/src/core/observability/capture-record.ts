/**
 * The capture record: what one operation call, or one refusal, becomes for the sink that keeps it. The fields
 * an analytics event has keep its names, so live counters and a store of records agree.
 */
import { Type } from 'typebox';
import type { Static, TSchema } from 'typebox';

import { OrganizationId, Uuid } from '../schemas/fields';

/** A field a record leaves null when the call never reached what fills it. */
const nullable = <S extends TSchema>(schema: S, description: string) =>
  Type.Union([schema, Type.Null()], { description });

/**
 * One complete record of a call: who called which operation over which transport, when and for how long, what
 * it answered, and, under `payloads: 'all'`, its input and output without what their schemas mark `secret:
 * true`.
 */
export const CaptureRecord = Type.Object(
  {
    // This record and no other: a UUIDv7, so ids sort by time, which a sink that retries keeps. A request id
    // cannot do this: an MCP batch shares one.
    id: Uuid,
    service: Type.String({ description: "The application's name." }),
    operation: nullable(Type.String(), 'The operation, or null when the refusal names none.'),
    organizationId: nullable(
      OrganizationId,
      "The verified caller's organization, never one a request names; null before verification.",
    ),
    actorId: nullable(Type.String(), 'The verified caller; null before verification.'),
    actorKind: nullable(
      Type.Union([Type.Literal('user'), Type.Literal('service')]),
      "The verified caller's kind; null before verification.",
    ),
    // The request's id, which the response's `x-request-id` echoes.
    requestId: Uuid,
    traceId: nullable(
      Type.String({ pattern: '^[0-9a-f]{32}$' }),
      'The trace id of the span Workers traces for the call; never generated, never read from a header.',
    ),
    surface: Type.Union([Type.Literal('http'), Type.Literal('mcp')], {
      description: 'The transport that admitted the call.',
    }),
    occurredAt: Type.Integer({ minimum: 0, description: 'When the call finished, in Unix milliseconds.' }),
    durationMicros: Type.Integer({
      minimum: 0,
      description: 'How long execution took, or admission for a refusal, in whole microseconds.',
    }),
    outcome: Type.Union([Type.Literal('success'), Type.Literal('failure')], {
      description: '`success` when the caller received the output, `failure` when it received a failure.',
    }),
    errorCode: nullable(Type.String(), 'The code of the failure the caller received; null on success.'),
    stage: Type.Union([Type.Literal('execution'), Type.Literal('admission')], {
      description: '`admission` for a refusal before the shared execution path, `execution` from there on.',
    }),
    version: Type.String({ description: "The application's version." }),
    effect: nullable(
      Type.Union([Type.Literal('read'), Type.Literal('write'), Type.Literal('delete')]),
      "The operation's declared effect.",
    ),
    scopes: Type.Array(Type.String(), { description: 'The scopes the operation declares.' }),
    httpMethod: nullable(Type.String(), "The route's method, on HTTP."),
    httpPath: nullable(Type.String(), "The route's path template, never the requested path, on HTTP."),
    mcpTool: nullable(Type.String(), "The operation's tool name, on MCP."),
    clientId: nullable(Type.String(), 'The OAuth client the verified token was issued to.'),
    grantedScopes: nullable(Type.Array(Type.String()), 'The scopes the verified token grants.'),
    userAgent: nullable(
      Type.String({ maxLength: 200 }),
      "On HTTP and MCP, the request's `user-agent`, cut to 200 characters. What the caller claims.",
    ),
    tokenSha256: nullable(
      Type.String({ pattern: '^[0-9a-f]{64}$' }),
      'The hex SHA-256 of the verified token: it joins the calls of one session, and the token never travels.',
    ),
    dimensions: Type.Record(Type.String(), Type.String(), {
      description: 'What the `dimensions` callback named for this call.',
    }),
    usage: Type.Array(
      Type.Object(
        {
          id: Uuid,
          feature: Type.String({ description: 'The feature, by the name the billing provider gives it.' }),
          value: Type.Number({ description: "How many of the feature's units the call used." }),
          properties: nullable(Type.Record(Type.String(), Type.String()), "The event's labels, or null."),
        },
        { additionalProperties: false },
      ),
      {
        description:
          "The usage events the call is, as the meter sends them: its operation's declared `meter` and what its handler tracked. Empty without a meter.",
      },
    ),
    startedAt: Type.Integer({
      minimum: 0,
      description: 'When the transport began admitting the call, in Unix milliseconds.',
    }),
    admissionMicros: Type.Integer({
      minimum: 0,
      description: 'How long admission took, in whole microseconds.',
    }),
    input: Type.Unknown({
      description:
        'Under `payloads: all`, the decoded input without its secrets; null for a refused input or `payloads: none`. An input whose schema has both codecs and secrets is the value its schema checked, before the codecs ran.',
    }),
    output: Type.Unknown({
      description:
        'Under `payloads: all`, the checked output without its secrets, as the caller received it; for an attachment, its `contentType`, `filename` and `byteLength`, never its bytes. Null otherwise.',
    }),
    failureData: Type.Unknown({
      description:
        "Under `payloads: all`, the failure's data without its secrets: `issues` for `INVALID_INPUT`, never the refused values. Null otherwise.",
    }),
  },
  { additionalProperties: false },
);
/** One capture record. */
export type CaptureRecord = Static<typeof CaptureRecord>;
