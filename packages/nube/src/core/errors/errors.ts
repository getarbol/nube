/**
 * `@arbol-ai/nube/errors`: error catalogs. `defineErrors` joins the standard errors and an
 * application's own into one catalog whose factories build each failure and whose schema validates every
 * failure an operation returns. `STANDARD_ERRORS` is the framework's own as plain data.
 */
import { Type } from 'typebox';
import type { Static, TLiteral, TSchema, TObject, TProperties, TUnion } from 'typebox';

import { isRecord, refuse, refuseMistake, refuseUnknownFields } from '../internal/checks';
import type { BuiltWorker, Mistake, OnlyFieldsOf } from '../internal/checks';
import { refuseMisplaced, schemaOf } from '../schemas/contract';
import type { SchemaOf } from '../schemas/contract';
import { refuseWrongFields } from '../schemas/declaration';
import { refuseMismatch } from '../schemas/issues';
import type { SchemaKeywords, StaticDecode } from '../schemas/json-schema';
import { named } from '../schemas/named';
import { refuseWrongRules } from '../schemas/rules';
import { holdsSecrets } from '../schemas/secrets';
import { inJson, Value } from '../schemas/typebox';
import { STANDARD_ERRORS } from './standard';
import type { StandardCode } from './standard';

/** The statuses of a failure: those of 4xx and 5xx in use (iana.org/assignments/http-status-codes, read 2026-12-25). */
const ERROR_STATUSES = [
  400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 421, 422, 423,
  424, 425, 426, 428, 429, 431, 451, 500, 501, 502, 503, 504, 505, 506, 507, 508, 511,
] as const;
/** One of `ERROR_STATUSES`, by a name: through `Extract` the compiler says `ErrorStatus`, and not its 38 numbers. */
type ErrorStatus = Extract<(typeof ERROR_STATUSES)[number], number>;
/** The `data` of a failure whose code declares none: an empty object. */
export interface FailureData {}
/**
 * A failure as every transport carries it: a stable code, a message for people that never contains input
 * values, whether repeating the request may succeed, and the data its code declares.
 */
export type Failure<Data = FailureData> = Omit<Static<typeof Failure>, 'data'> & {
  /** The details the code declares, such as `issues` for `INVALID_INPUT`. */
  data: Data;
};
/**
 * One failure of a catalog: its code, HTTP status, message, retryability, Retry-After seconds and,
 * optionally, the strict schema of its data.
 */
export interface ErrorDefinition {
  /** The stable code clients branch on, such as `RATE_LIMITED`; unique within the catalog. */
  code: string;
  /** The HTTP status that answers the failure: one of 4xx or 5xx that HTTP registers. */
  status: number;
  /** A fixed message for people; it never carries request data. */
  message: string;
  /** The message in each language, by its code: `{ en, es }`. */
  messages?: Readonly<Record<string, string>>;
  /**
   * Whether the same request may succeed later.
   *
   * @default false
   */
  retryable?: boolean;
  /** The seconds a client waits before retrying, sent as `Retry-After`. */
  retryAfter?: number;
  /** What the failure's `data` holds, an object; without one, its data is the empty object. */
  dataSchema?: TObject<TProperties>;
}
/**
 * Every failure, whatever its code: the shape each catalog's failures narrow, which every service's errors
 * share. The OpenAPI document names each code's own error, `NoteNotFoundFailure`, which fixes its code.
 */
export const Failure = named(
  Type.Object(
    {
      code: Type.String({ description: 'The failure code, stable across releases.' }),
      message: Type.String({ description: 'What went wrong, for people; it never contains input values.' }),
      retryable: Type.Boolean({ description: 'Whether repeating the same request may succeed.' }),
      data: Type.Object({}, { description: 'What the code says of this one; empty for most codes.' }),
    },
    { $id: 'Failure', additionalProperties: false, description: 'Why a call did not do what it was asked.' }
  )
);
/** The most fields one failure corrects. */
export const MAX_FIELD_ISSUES = 100;
/**
 * What to correct, field by field: the `issues` of `INVALID_INPUT`, and of an error of the project whose `dataSchema` takes
 * them. HTTP answers them as `errors`. They say where and what was expected, never a value.
 */
export const FieldIssues = Type.Array(
  Type.Object(
    {
      path: Type.String({
        maxLength: 256,
        description: 'RFC 6901 JSON Pointer to the refused field; empty for the whole input.',
      }),
      message: Type.String({ maxLength: 256, description: 'What was expected, for people.' }),
      code: Type.Optional(
        Type.String({ pattern: '^[A-Z][A-Z0-9_]{0,80}$', description: 'The rule it breaks, for a program.' })
      ),
    },
    { $id: 'ValidationIssue', additionalProperties: false }
  ),
  { $id: 'FieldIssues', maxItems: MAX_FIELD_ISSUES }
);
/** Whether an error says which fields to correct, as `FieldIssues` holds them. */
export const correctsFields = ({ dataSchema }: ErrorDefinition): boolean =>
  (dataSchema?.properties.issues as SchemaKeywords | undefined)?.$id === 'FieldIssues';
/** The data of an `INVALID_INPUT`. */
const InputIssues = Type.Object({ issues: Type.Optional(FieldIssues) }, { additionalProperties: false });
/** The features an organization lacks, which `FEATURE_NOT_ENABLED` names: slugs, never input values. */
const MissingFeatures = Type.Object(
  {
    features: Type.Array(Type.String({ maxLength: 64 }), {
      minItems: 1,
      maxItems: 64,
      description: 'The slugs of the required features the organization has not enabled.',
    }),
  },
  { additionalProperties: false }
);
/**
 * What a caller receives as an error's `data`: all that its `dataSchema` declares. The fields to correct and the missing
 * features have a place of their own in the answer.
 */
export const answeredData = ({ dataSchema }: ErrorDefinition): TObject | undefined => {
  const { issues, ...others } = dataSchema?.properties ?? {};
  const fields =
    (issues as SchemaKeywords | undefined)?.$id === 'FieldIssues' ? others : dataSchema?.properties;
  return dataSchema === MissingFeatures || !fields || Object.keys(fields).length === 0
    ? undefined
    : Type.Object(fields, { additionalProperties: false });
};
/** A failure code: uppercase words joined by underscores, as clients branch on it and observations carry it. */
const ERROR_CODE = /^[A-Z][A-Z0-9_]{0,80}$/;
/** The standard errors as a catalog defines them. */
const STANDARD = {
  ...STANDARD_ERRORS,
  invalidInput: { ...STANDARD_ERRORS.invalidInput, dataSchema: InputIssues },
  featureNotEnabled: { ...STANDARD_ERRORS.featureNotEnabled, dataSchema: MissingFeatures },
} as const satisfies Record<string, ErrorDefinition>;
/** The definitions every catalog holds beside an application's own, by name. */
export type StandardDefinitions = typeof STANDARD;
/** The schema of a definition's data: the one it declares, or the empty object. */
type DefinitionDataSchema<D extends ErrorDefinition> = D extends {
  dataSchema: infer S extends TObject<TProperties>;
}
  ? S
  : TObject<Record<never, never>>;
/** What a failure's `create()` takes: the data its definition declares, optional when every field is. */
export type CreateArguments<D extends ErrorDefinition> = D extends { dataSchema: TObject<TProperties> }
  ? Record<never, never> extends StaticDecode<DefinitionDataSchema<D>>
    ? [data?: StaticDecode<DefinitionDataSchema<D>>]
    : [data: StaticDecode<DefinitionDataSchema<D>>]
  : [];
/** The strict schema of one catalog failure: its fixed code and message, its retryability and its data. */
type FailureSchemaOf<D extends ErrorDefinition> = TObject<{
  code: TLiteral<D['code']>;
  message: TLiteral<D['message']>;
  retryable: TLiteral<boolean>;
  data: DefinitionDataSchema<D>;
}>;
/** One failure of a catalog, as `catalog.<name>` holds it. */
export interface ErrorFactory<D extends ErrorDefinition> {
  /** The failure's strict schema: its fixed code and message, its retryability and its data. */
  schema: FailureSchemaOf<D>;
  /** The failure, with the data its definition declares: required unless every field is optional. */
  create: (
    ...args: CreateArguments<D>
  ) => Failure<Static<DefinitionDataSchema<D>>> & Pick<D, 'code' | 'message'>;
  /** Whether a value is exactly this failure. */
  is: (value: unknown) => value is Static<FailureSchemaOf<D>>;
}
/** One failure's schema, its `create()` and its `is()`, from its definition. */
const factory = <const D extends ErrorDefinition>(definition: D): ErrorFactory<D> => {
  const dataSchema = (definition.dataSchema ??
    Type.Object({}, { additionalProperties: false })) as DefinitionDataSchema<D>;
  const schema = Type.Object(
    {
      code: Type.Literal<D['code']>(definition.code),
      message: Type.Literal<D['message']>(definition.message),
      retryable: Type.Literal(definition.retryable ?? false),
      data: dataSchema,
    },
    { additionalProperties: false }
  );
  return {
    schema,
    create(...args) {
      const details = inJson(dataSchema, args.at(0) ?? {}) as Static<DefinitionDataSchema<D>>;
      refuseMismatch(
        `${definition.code} was given data its dataSchema does not declare`,
        dataSchema,
        details
      );
      return {
        code: definition.code,
        message: definition.message,
        retryable: definition.retryable ?? false,
        data: details,
      };
    },
    is(value: unknown): value is Static<typeof schema> {
      return Value.Check(schema, value);
    },
  };
};
/** A catalog's factories, one per definition name. */
type Factories<D extends Record<string, ErrorDefinition>> = {
  [K in keyof D]: ErrorFactory<D[K]>;
};
/** What every catalog provides besides each failure's factory. */
export interface ErrorCatalog {
  /** The union of the catalog's failure schemas, one strict schema per definition. */
  schema: TSchema;
  /** Every definition of the catalog, standard and domain, by name. */
  definitions: Readonly<Record<string, ErrorDefinition>>;
  /** The HTTP status of a code; 500 for a code the catalog does not define. */
  status: (code: string) => number;
  /** The Retry-After seconds a code declares, if any. */
  retryAfter: (code: string) => number | undefined;
  /** The value as one of the catalog's failures; throws a TypeError when it is none of them. */
  validate: (error: unknown) => Failure;
}
/** The union schema of a set of definitions: one strict failure schema per definition. */
type TCatalog<Definitions extends Record<string, ErrorDefinition>> = TUnion<
  [{ [K in keyof Definitions]: FailureSchemaOf<Definitions[K]> }[keyof Definitions]]
>;
/** A catalog over a set of definitions: a factory per name, and the members of `ErrorCatalog`. */
type Catalog<Definitions extends Record<string, ErrorDefinition>> = Factories<Definitions> &
  Pick<ErrorCatalog, 'status' | 'retryAfter'> & {
    /** One schema that takes any failure of the catalog, for an answer another service passes on. */
    schema: TCatalog<Definitions>;
    /** What `errors.ts` says of each error, with the standard ones, by name. */
    definitions: Definitions;
    /** The value as one of the catalog's failures; throws a TypeError when it is none of them. */
    validate: (error: unknown) => Static<TCatalog<Definitions>>;
  };
/** What `defineErrors` returns for an application's own definitions `D`. */
export type DefinedErrors<D extends Record<string, ErrorDefinition>> = Catalog<typeof STANDARD & D>;
/**
 * The names a domain error cannot take: the standard errors' (every catalog has them) and the
 * catalog's own members (they would hide the failure's factory).
 */
type ReservedName = keyof typeof STANDARD | keyof ErrorCatalog;
/** The domain definitions as given, or, when they use a reserved name, a type that refuses each one. */
export type WithoutReservedNames<D, Reserved = ReservedName> = [Extract<keyof D, Reserved>] extends [never]
  ? D
  : Readonly<
      Record<
        Extract<keyof D, Reserved>,
        Mistake<'A standard error or the catalog itself has this name: use another, such as NOTE_FORBIDDEN'>
      >
    >;
/** The catalog's own members, which no failure may be named after. */
const CATALOG_MEMBERS = {
  schema: true,
  definitions: true,
  status: true,
  retryAfter: true,
  validate: true,
} as const satisfies Record<keyof ErrorCatalog, true>;
/**
 * The languages every message of a project's catalog must translate besides English, which a project declares
 * once: `declare module '@arbol-ai/nube' { interface ErrorLanguages { 'en-GB': true } }`.
 */
export interface ErrorLanguages {}
/** A message in English and each language `ErrorLanguages` declares, and any other the project adds. */
type Translated = {
  /** The English one, which is what a call answers. The others are for the messages of `#nube/errors`. */
  readonly en: string;
} & { readonly [L in keyof ErrorLanguages]: string } & Readonly<Record<string, string>>;
/** One error as `defineErrors` takes it. */
interface Localized extends Omit<ErrorDefinition, 'code' | 'status' | 'message' | 'messages' | 'dataSchema'> {
  /** The HTTP status that answers it: one of 4xx or 5xx that HTTP registers, such as 404 or 409. */
  status: ErrorStatus;
  /** The message for people: English, or English and its translations. It never carries request data. */
  message: ([keyof ErrorLanguages] extends [never] ? string : never) | Translated;
  /** What the failure's `data` holds, as a route says what it answers: its fields, or a `t.Object`. */
  dataSchema?: TObject<TProperties> | TProperties;
}
/** A localized message's English text, and its translations. */
type English<M> = M extends string ? M : M extends { en: infer T extends string } ? T : string;
/** A message by language, with one that is only English under `en`. */
type Translations<M> = M extends string ? { readonly en: M } : M;
/** The object a definition says its data is, whether it gives its fields or the object. */
type DataOf<E> = E extends { dataSchema: infer S } ? { dataSchema: SchemaOf<S> } : unknown;
/** The definitions a catalog holds: each entry with its key as its `code`. */
type Named<D extends Record<string, Localized>> = {
  [K in keyof D]: Omit<D[K], 'message' | 'dataSchema'> &
    DataOf<D[K]> & {
      code: K & string;
      message: English<D[K]['message']>;
      messages: Translations<D[K]['message']>;
    } extends infer Def extends ErrorDefinition
    ? Def
    : never;
};

/**
 * What each field of a definition takes. The one with no words is what `defineErrors` makes of its message. It is a
 * function so that a deployed Worker, which checks nothing, never builds it.
 */
const definitionFields = () =>
  ({
    code: Type.String({
      pattern: ERROR_CODE.source,
      description: 'capitals joined by underscores, such as NOTE_NOT_FOUND',
    }),
    status: Type.Enum([...ERROR_STATUSES], {
      description: 'the HTTP status of a failure, such as 404 or 409',
    }),
    message: Type.String({ pattern: '\\S', description: 'a sentence for people' }),
    messages: Type.Unknown(),
    retryable: Type.Optional(
      Type.Boolean({ description: 'true when the same request may succeed later, or false' })
    ),
    retryAfter: Type.Optional(
      Type.Number({ minimum: 0, description: 'the seconds a client waits before it tries again' })
    ),
    dataSchema: Type.Optional(
      Type.Unknown({ description: 'the fields of its data, such as { minutes: t.Integer() }' })
    ),
  }) satisfies Record<keyof ErrorDefinition, TSchema>;

/** What a message says in each language: a text alone is English. */
const translated = (message: unknown): Readonly<Record<string, unknown>> =>
  isRecord(message) ? message : { en: message };

/** Whether a message says something. */
const isSentence = (message: unknown): boolean => typeof message === 'string' && message.trim() !== '';

/** Refuses a field a project does not state of an error, and a message that says nothing in one of its languages. */
const checkStated = (dictionary: Readonly<Record<string, Localized>>): void => {
  // Its code is its name, and its translations are part of its message.
  const fields = Object.keys(definitionFields()).filter((field) => field !== 'code' && field !== 'messages');
  for (const [code, stated] of Object.entries(dictionary)) {
    refuseUnknownFields(code, stated, fields);
    const messages = translated(stated.message);
    refuse(
      !Object.hasOwn(messages, 'en') || !Object.values(messages).every(isSentence),
      `${code}: message takes a sentence for people, or { en, … } with the same one in each language.`
    );
  }
};

/**
 * A catalog of the application's own errors besides the standard ones, by code.
 *
 * @see [docs/reference/standard-errors.md](https://github.com/getarbol/nube/blob/main/docs/reference/standard-errors.md)
 * @example
 * // errors.ts
 * export default defineErrors({
 *   NOTE_NOT_FOUND: { status: 404, message: 'This note is unavailable. Return to the list and select another note.' },
 * });
 */
export const defineErrors = <const D extends Record<string, Localized>>(
  dictionary: D &
    // A name is a code here, so those of the standard errors are taken too.
    WithoutReservedNames<D, ReservedName | StandardCode> & {
      readonly [K in keyof D]: Localized & OnlyFieldsOf<Localized, D[K]>;
    }
): DefinedErrors<Named<D>> => {
  if ((globalThis as BuiltWorker).NUBE_APPLICATION_CHECKED !== true) {
    checkStated(dictionary);
  }
  const entries = Object.entries<Localized>(dictionary).map(([code, { message, ...options }]) => {
    const messages = translated(message);
    return [code, { ...options, code, message: messages.en, messages }] as const;
  });
  return catalog(Object.fromEntries(entries) as unknown as WithoutReservedNames<Named<D>>);
};

/** Refuses a definition no caller could be answered with. */
const checkDefinition = (definition: ErrorDefinition): void => {
  const { code, dataSchema } = definition;
  refuseWrongFields(code, definition, definitionFields());
  if (!dataSchema) {
    return;
  }
  refuseMisplaced(code, { dataSchema });
  refuseWrongRules(code, { dataSchema });
  const { type, additionalProperties } = dataSchema as SchemaKeywords;
  refuse(
    type !== 'object' || additionalProperties !== false,
    `${code}: dataSchema is an object that admits the fields it declares alone, such as { minutes: t.Integer() }.`
  );
  refuse(
    holdsSecrets(dataSchema),
    `${code}: whoever calls receives its data, so leave out what is secret: true.`
  );
};

/** Refuses a name that is taken, a definition no caller could be answered with and a code another error has. */
const checkCatalog = (names: readonly string[], definitions: readonly ErrorDefinition[]): void => {
  // The type refuses these names already; a caller without types, or one that casts, is refused here.
  const reserved = names.find(
    (name) => Object.hasOwn(STANDARD, name) || Object.hasOwn(CATALOG_MEMBERS, name)
  );
  refuse(reserved, `${reserved} is a name of the standard errors or of the catalog itself. Use another.`);
  const codes = new Set<string>();
  for (const definition of definitions) {
    const { code } = definition;
    checkDefinition(definition);
    refuse(
      codes.has(code),
      `${code}: another error has this code, a standard one or yours. Give it one of its own, such as NOTE_${code}.`
    );
    codes.add(code);
  }
};

/** A definition whose data admits what it declares and nothing else, as every object of a contract does. */
const closedData = (definition: ErrorDefinition): ErrorDefinition =>
  definition.dataSchema
    ? { ...definition, dataSchema: schemaOf(definition.dataSchema) as TObject<TProperties> }
    : definition;

/**
 * An error catalog from complete definitions, each with its own code and one English message, beside the
 * standard errors; `defineErrors` builds one from localized messages. It throws a TypeError for a name the
 * standard errors or the catalog's members use, a code another error has, and a field that holds something else.
 */
export const catalog = <const D extends Record<string, ErrorDefinition>>(
  domain: WithoutReservedNames<D>,
  standard: StandardDefinitions = STANDARD
): DefinedErrors<D> => {
  const own = Object.entries(domain as D).map(([name, definition]) => [name, closedData(definition)]);
  const definitions = { ...standard, ...(Object.fromEntries(own) as D) };
  const listed = Object.values<ErrorDefinition>(definitions);
  if ((globalThis as BuiltWorker).NUBE_APPLICATION_CHECKED !== true) {
    checkCatalog(Object.keys(domain), listed);
  }
  const byCode = new Map(listed.map((definition) => [definition.code, definition]));
  const factories = Object.fromEntries(
    Object.entries(definitions).map(([name, value]) => [name, factory(value)])
  ) as unknown as Factories<typeof STANDARD & D>;
  // Exactly the factories' schemas, which the catalog's type names failure by failure.
  const schema = Type.Union(
    Object.values<{ schema: TSchema }>(factories).map((errorFactory) => errorFactory.schema)
  ) as TCatalog<typeof STANDARD & D>;
  const failureCatalog = Object.assign(factories, {
    schema,
    definitions,
    status: (code: string) => byCode.get(code)?.status ?? 500,
    retryAfter: (code: string) => byCode.get(code)?.retryAfter,
    validate(error: unknown) {
      const code = isRecord(error) && ERROR_CODE.test(String(error.code)) ? String(error.code) : undefined;
      const declared = schema.anyOf.find((member) => member.properties.code.const === code);
      refuseMistake(
        !declared,
        `errors.ts defines no ${code ?? 'failure without a code'}, which a call answered.`
      );
      refuseMismatch(`${code} is not as errors.ts defines it`, declared ?? schema, error);
      return error as Static<typeof schema>;
    },
  });
  return failureCatalog;
};
/**
 * The catalog of the framework's own errors (`INVALID_INPUT`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, …).
 */
export const standardErrors = catalog({});

/** Whether a value is a request id, a UUID or a Cloudflare ray id. */
export { isRequestId } from '../internal/identifiers';
export { STANDARD_ERRORS } from './standard';
export type { StandardCode, StandardError } from './standard';
