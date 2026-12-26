// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, many, markdown, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, ContactDetail, Period, UsageContext } from './datatypes';
import type { BackboneElement } from './extension';

/** Unique identifiers used for system. */
export interface NamingSystemUniqueId extends BackboneElement {
  /** Identifies the unique identifier scheme used for this particular identifier. */
  type: 'oid' | 'uuid' | 'uri' | 'other';
  /** The id and the extensions of type. */
  _type?: Element;
  /** The unique identifier. */
  value: string;
  /** The id and the extensions of value. */
  _value?: Element;
  /** Is this the id that should be used for this type. */
  preferred?: boolean;
  /** The id and the extensions of preferred. */
  _preferred?: Element;
  /** Notes about identifier usage. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
  /** When is identifier valid? */
  period?: Period;
}
/** Unique identifiers used for system. */
export const NamingSystemUniqueId: FhirSchema<NamingSystemUniqueId> = backbone(
  'NamingSystemUniqueId',
  'Unique identifiers used for system.',
  () => ({
    type: one(
      oneOf('oid', 'uuid', 'uri', 'other'),
      'Identifies the unique identifier scheme used for this particular identifier.'
    ),
    value: one(string, 'The unique identifier.'),
    preferred: one(boolean, 'Is this the id that should be used for this type.'),
    comment: one(string, 'Notes about identifier usage.'),
    period: one(Period, 'When is identifier valid?'),
  }),
  { required: ['type', 'value'] }
);

/** A curated namespace that issues unique symbols within that namespace for the identification of concepts, people, devices, etc. */
export interface NamingSystem extends DomainResource {
  /** Which resource it is. */
  resourceType: 'NamingSystem';
  /** Name for this naming system (computer friendly). */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** The status of this naming system. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Indicates the purpose for the naming system - what kinds of things does it make unique? */
  kind: 'codesystem' | 'identifier' | 'root';
  /** The id and the extensions of kind. */
  _kind?: Element;
  /** Date last changed. */
  date: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Name of the publisher (organization or individual). */
  publisher?: string;
  /** The id and the extensions of publisher. */
  _publisher?: Element;
  /** Contact details for the publisher. */
  contact?: ContactDetail[];
  /** Who maintains system namespace? */
  responsible?: string;
  /** The id and the extensions of responsible. */
  _responsible?: Element;
  /** e.g. driver, provider, patient, bank etc. */
  type?: CodeableConcept;
  /** Natural language description of the naming system. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for naming system (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** How/where is it used. */
  usage?: string;
  /** The id and the extensions of usage. */
  _usage?: Element;
  /** Unique identifiers used for system. */
  uniqueId: NamingSystemUniqueId[];
}
/** A curated namespace that issues unique symbols within that namespace for the identification of concepts, people, devices, etc. */
export const NamingSystem: FhirSchema<NamingSystem> = domainResource(
  'NamingSystem',
  'A curated namespace that issues unique symbols within that namespace for the identification of concepts, people, devices, etc.',
  () => ({
    name: one(string, 'Name for this naming system (computer friendly).'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this naming system.'),
    kind: one(
      oneOf('codesystem', 'identifier', 'root'),
      'Indicates the purpose for the naming system - what kinds of things does it make unique?'
    ),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    responsible: one(string, 'Who maintains system namespace?'),
    type: one(CodeableConcept, 'e.g. driver, provider, patient, bank etc.'),
    description: one(markdown, 'Natural language description of the naming system.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for naming system (if applicable).'),
    usage: one(string, 'How/where is it used.'),
    uniqueId: many(NamingSystemUniqueId, 'Unique identifiers used for system.'),
  }),
  { required: ['name', 'status', 'kind', 'date', 'uniqueId'] }
);
