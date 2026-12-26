/**
 * `@arbol-ai/nube/schema-org`: the vocabulary of schema.org as schemas, for what is not health data: a `Place`, a `Hospital`, an
 * `Organization`, a `Person`, an `Event`, an `Offer` and the rest, each a schema and a TypeScript type of the same name, which
 * a web page can publish as it is. Health data has its own standard, HL7 FHIR, in `/fhir`. Like `/schemas`, it needs no Worker
 * runtime.
 *
 * @see [docs/guides/schema-org.md](https://github.com/getarbol/nube/blob/main/docs/guides/schema-org.md)
 */
export * from './vocabulary/index';
export type { AnyThing, EntitySchema, MemberOf, MemberSchema, OneOrMany, Typed } from './entity';
