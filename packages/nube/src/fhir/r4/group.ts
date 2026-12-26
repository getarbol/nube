// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf, string, unsignedInt } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Quantity, Range, Reference } from './datatypes';

/** Include / Exclude group members by Trait. */
export type GroupCharacteristic = R4.GroupCharacteristic;
export const GroupCharacteristic: FhirSchema<GroupCharacteristic> = backbone("GroupCharacteristic", "Include / Exclude group members by Trait.", () => ({
  code: one(CodeableConcept, "Kind of characteristic."),
  valueCodeableConcept: one(CodeableConcept, "Value held by characteristic."),
  valueBoolean: one(boolean, "Value held by characteristic."),
  valueQuantity: one(Quantity, "Value held by characteristic."),
  valueRange: one(Range, "Value held by characteristic."),
  valueReference: one(Reference, "Value held by characteristic."),
  exclude: one(boolean, "Group includes or excludes."),
  period: one(Period, "Period over which characteristic is tested."),
}), { required: ["code", "exclude"], requiredChoices: { "value[x]": ["valueCodeableConcept", "valueBoolean", "valueQuantity", "valueRange", "valueReference"] } });

/** Who or what is in group. */
export type GroupMember = R4.GroupMember;
export const GroupMember: FhirSchema<GroupMember> = backbone("GroupMember", "Who or what is in group.", () => ({
  entity: one(Reference, "Reference to the group member. Refers to: Patient, Practitioner, PractitionerRole, Device, Medication, Substance, Group."),
  period: one(Period, "Period member belonged to the group."),
  inactive: one(boolean, "If member is no longer in group."),
}), { required: ["entity"] });

/** Represents a defined collection of entities that may be discussed or acted upon collectively but which are not expected to act collectively, and are not formally or legally recognized; i.e. a collection of entities that isn't an Organization. */
export type Group = R4.Group;
export const Group: FhirSchema<Group> = domainResource("Group", "Represents a defined collection of entities that may be discussed or acted upon collectively but which are not expected to act collectively, and are not formally or legally recognized; i.e. a collection of entities that isn't an Organization.", () => ({
  identifier: many(Identifier, "Unique id."),
  active: one(boolean, "Whether this group's record is in active use."),
  type: one(oneOf("person", "animal", "practitioner", "device", "medication", "substance"), "Identifies the broad classification of the kind of resources the group includes."),
  actual: one(boolean, "Descriptive or actual."),
  code: one(CodeableConcept, "Kind of Group members."),
  name: one(string, "Label for Group."),
  quantity: one(unsignedInt, "Number of members."),
  managingEntity: one(Reference, "Entity that is the custodian of the Group's definition. Refers to: Organization, RelatedPerson, Practitioner, PractitionerRole."),
  characteristic: many(GroupCharacteristic, "Include / Exclude group members by Trait."),
  member: many(GroupMember, "Who or what is in group."),
}), { required: ["type", "actual"] });

