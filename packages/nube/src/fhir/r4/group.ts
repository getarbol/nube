// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf, string, unsignedInt } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Quantity, Range, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Include / Exclude group members by Trait. */
export interface GroupCharacteristic extends BackboneElement {
  /** Kind of characteristic. */
  code: CodeableConcept;
  /** Value held by characteristic. */
  valueCodeableConcept?: CodeableConcept;
  /** Value held by characteristic. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Value held by characteristic. */
  valueQuantity?: Quantity;
  /** Value held by characteristic. */
  valueRange?: Range;
  /** Value held by characteristic. */
  valueReference?: Reference;
  /** Group includes or excludes. */
  exclude: boolean;
  /** The id and the extensions of exclude. */
  _exclude?: Element;
  /** Period over which characteristic is tested. */
  period?: Period;
}
/** Include / Exclude group members by Trait. */
export const GroupCharacteristic: FhirSchema<GroupCharacteristic> = backbone(
  'GroupCharacteristic',
  'Include / Exclude group members by Trait.',
  () => ({
    code: one(CodeableConcept, 'Kind of characteristic.'),
    valueCodeableConcept: one(CodeableConcept, 'Value held by characteristic.'),
    valueBoolean: one(boolean, 'Value held by characteristic.'),
    valueQuantity: one(Quantity, 'Value held by characteristic.'),
    valueRange: one(Range, 'Value held by characteristic.'),
    valueReference: one(Reference, 'Value held by characteristic.'),
    exclude: one(boolean, 'Group includes or excludes.'),
    period: one(Period, 'Period over which characteristic is tested.'),
  }),
  {
    required: ['code', 'exclude'],
    requiredChoices: {
      'value[x]': ['valueCodeableConcept', 'valueBoolean', 'valueQuantity', 'valueRange', 'valueReference'],
    },
  }
);

/** Who or what is in group. */
export interface GroupMember extends BackboneElement {
  /** Reference to the group member. Refers to: Patient, Practitioner, PractitionerRole, Device, Medication, Substance, Group. */
  entity: Reference;
  /** Period member belonged to the group. */
  period?: Period;
  /** If member is no longer in group. */
  inactive?: boolean;
  /** The id and the extensions of inactive. */
  _inactive?: Element;
}
/** Who or what is in group. */
export const GroupMember: FhirSchema<GroupMember> = backbone(
  'GroupMember',
  'Who or what is in group.',
  () => ({
    entity: one(
      Reference,
      'Reference to the group member. Refers to: Patient, Practitioner, PractitionerRole, Device, Medication, Substance, Group.'
    ),
    period: one(Period, 'Period member belonged to the group.'),
    inactive: one(boolean, 'If member is no longer in group.'),
  }),
  { required: ['entity'] }
);

/** Represents a defined collection of entities that may be discussed or acted upon collectively but which are not expected to act collectively, and are not formally or legally recognized; i.e. a collection of entities that isn't an Organization. */
export interface Group extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Group';
  /** Unique id. */
  identifier?: Identifier[];
  /** Whether this group's record is in active use. */
  active?: boolean;
  /** The id and the extensions of active. */
  _active?: Element;
  /** Identifies the broad classification of the kind of resources the group includes. */
  type: 'person' | 'animal' | 'practitioner' | 'device' | 'medication' | 'substance';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Descriptive or actual. */
  actual: boolean;
  /** The id and the extensions of actual. */
  _actual?: Element;
  /** Kind of Group members. */
  code?: CodeableConcept;
  /** Label for Group. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Number of members. */
  quantity?: number;
  /** The id and the extensions of quantity. */
  _quantity?: Element;
  /** Entity that is the custodian of the Group's definition. Refers to: Organization, RelatedPerson, Practitioner, PractitionerRole. */
  managingEntity?: Reference;
  /** Include / Exclude group members by Trait. */
  characteristic?: GroupCharacteristic[];
  /** Who or what is in group. */
  member?: GroupMember[];
}
/** Represents a defined collection of entities that may be discussed or acted upon collectively but which are not expected to act collectively, and are not formally or legally recognized; i.e. a collection of entities that isn't an Organization. */
export const Group: FhirSchema<Group> = domainResource(
  'Group',
  "Represents a defined collection of entities that may be discussed or acted upon collectively but which are not expected to act collectively, and are not formally or legally recognized; i.e. a collection of entities that isn't an Organization.",
  () => ({
    identifier: many(Identifier, 'Unique id.'),
    active: one(boolean, "Whether this group's record is in active use."),
    type: one(
      oneOf('person', 'animal', 'practitioner', 'device', 'medication', 'substance'),
      'Identifies the broad classification of the kind of resources the group includes.'
    ),
    actual: one(boolean, 'Descriptive or actual.'),
    code: one(CodeableConcept, 'Kind of Group members.'),
    name: one(string, 'Label for Group.'),
    quantity: one(unsignedInt, 'Number of members.'),
    managingEntity: one(
      Reference,
      "Entity that is the custodian of the Group's definition. Refers to: Organization, RelatedPerson, Practitioner, PractitionerRole."
    ),
    characteristic: many(GroupCharacteristic, 'Include / Exclude group members by Trait.'),
    member: many(GroupMember, 'Who or what is in group.'),
  }),
  { required: ['type', 'actual'] }
);
